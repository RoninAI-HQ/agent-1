import { EventEmitter } from "events";
import { getLLMClient } from "./client.js";
import ContextManager from "./ContextManager.js";
import WorkingMemory from "./WorkingMemory.js";
import ToolExecutor from "./ToolExecutor.js";
import Planner from "./Planner.js";
import { EventTypes } from "../events.js";
import { AGENT_LIMITS } from "../config/constants.js";
import { createBrowserSession } from "../tools/browser/sessions/index.js";

/**
 * Agent - Generic agent with preset-based configuration
 *
 * Orchestrates planning and execution using a preset's
 * configuration for tools, prompts, and state management.
 */
class Agent extends EventEmitter {
  /**
   * Create an Agent with sensible defaults
   *
   * @param {Object} options - Configuration options
   * @param {string} [options.provider="anthropic"] - LLM provider
   * @param {string} [options.model] - Model name (defaults to provider's default)
   * @param {Object[]} [options.tools=[]] - Additional tools to register
   * @param {boolean} [options.includeBrowserTools=true] - Include browser tools
   * @param {Function} [options.approvalHandler=null] - Approval callback for permissions
   * @param {string} [options.workingDirectory=process.cwd()] - Directory for permissions file
   * @param {boolean} [options.verbose=false] - Enable verbose logging
   * @returns {Promise<Agent>}
   */
  static async create(options = {}) {
    const { buildAgent } = await import("./AgentFactory.js");
    const { agent } = await buildAgent(Agent, options);
    return agent;
  }

  /**
   * Create a new Agent
   * @param {Object} preset - Preset configuration
   * @param {ToolRegistry} registry - Tool registry with registered tools
   * @param {Object} options - Agent options
   * @param {PermissionManager} options.permissionManager - Permission manager for tool approval
   * @param {Object} options.llmClient - Optional LLM client (for testing/DI)
   */
  constructor(preset, registry, options = {}) {
    super();
    this.preset = preset;
    this.registry = registry;
    this.options = options;

    // Store LLM client (injected or will use default)
    this.llmClient = options.llmClient || null;

    // Browser session created lazily on first use
    this._browserSession = null;

    // Initialize components
    this.contextManager = new ContextManager({ ...options, model: preset.model });
    this.workingMemory = new WorkingMemory(preset.initialState || {});

    // Create bound emit function
    const emitFn = (type, data) => this.emit(type, data);

    // Pass permission manager and browser session getter to tool executor
    this.toolExecutor = new ToolExecutor(
      registry,
      this.workingMemory,
      emitFn,
      options.permissionManager || null,
      () => this.getBrowserSession()
    );

    // Pass LLM client to planner for DI
    this.planner = new Planner(preset, registry, emitFn, this.llmClient);

    this.verbose = options.verbose ?? false;
    this.aborted = false;
  }

  /**
   * Get or create the browser session (lazy initialization)
   * @returns {Object} Browser session
   */
  getBrowserSession() {
    if (!this._browserSession) {
      this._browserSession = createBrowserSession("lightpanda");
    }
    return this._browserSession;
  }

  /**
   * Close the agent and clean up resources
   */
  async close() {
    if (this._browserSession?.isActive()) {
      await this._browserSession.close();
    }
  }

  /**
   * Get the LLM client (injected or default)
   * @returns {Object} LLM client
   */
  getLLM() {
    return this.llmClient || getLLMClient();
  }

  /**
   * Abort the agent's execution
   */
  abort() {
    this.aborted = true;
  }

  /**
   * Run the agent with an input
   * @param {string} input - The goal/topic to work on
   * @returns {Promise<Object>} Result object
   */
  async run(input) {
    this.aborted = false;

    try {
      this.emit(EventTypes.AGENT_STARTED, { topic: input });

      // Set goal and create plan
      this.workingMemory.setGoal(input, this.preset.initialState || {});

      this.emit(EventTypes.PHASE_START, {
        phase: this.preset.phases?.[0] || "planning",
        message: "Creating plan..."
      });

      const plan = await this.planner.createPlan(input);
      this.workingMemory.setPlan(plan);

      // Execute the plan step by step
      for (const step of plan.steps) {
        if (this.aborted) {
          throw new Error("Agent aborted");
        }

        // Emit phase change
        const currentPhase = step.phase;
        this.emit(EventTypes.PHASE_START, { phase: currentPhase });

        this.emit(EventTypes.STEP_START, {
          stepId: step.id,
          totalSteps: plan.steps.length,
          action: step.action,
          phase: step.phase,
          tool: step.tool
        });

        await this.executeStep(step);

        this.workingMemory.completeStep(step);

        this.emit(EventTypes.STEP_COMPLETE, {
          stepId: step.id,
          totalSteps: plan.steps.length,
          action: step.action
        });

        // Small delay to avoid rate limits
        await this.delay(AGENT_LIMITS.RATE_LIMIT_DELAY_MS);
      }

      // Build result using preset's extractors
      const result = {
        success: true,
        ...(this.preset.extractResult
          ? this.preset.extractResult(this.workingMemory)
          : { state: this.workingMemory.state }),
        stats: this.preset.extractStats
          ? this.preset.extractStats(this.workingMemory)
          : {
              stepsCompleted: this.workingMemory.currentStepIndex,
              totalSteps: plan.steps.length
            }
      };

      this.emit(EventTypes.AGENT_COMPLETE, result);

      return result;
    } catch (error) {
      this.emit(EventTypes.AGENT_ERROR, {
        message: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  /**
   * Execute a single step
   * @param {Object} step - Step to execute
   */
  async executeStep(step) {
    const { systemPrompt, toolSchemas, messages } = this.buildStepContext(step);
    const maxIterations = this.preset.maxIterationsPerStep || AGENT_LIMITS.DEFAULT_MAX_ITERATIONS;

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      if (this.aborted) {
        throw new Error("Agent aborted");
      }

      const response = await this.callLLM(systemPrompt, toolSchemas, messages);

      if (response.stopReason === "tool_use") {
        await this.processToolUseResponse(response, messages);
      } else if (response.stopReason === "end_turn") {
        await this.processEndTurnResponse(response);
        break;
      }
    }
  }

  /**
   * Build context for step execution
   * @param {Object} step - Step to execute
   * @returns {Object} Context with systemPrompt, toolSchemas, and messages
   */
  buildStepContext(step) {
    const memoryContext = this.workingMemory.getContext();

    const systemPrompt = this.preset.stepPrompt
      ? this.preset.stepPrompt(step, memoryContext, this.workingMemory)
      : this.buildDefaultStepPrompt(step, memoryContext);

    const toolSchemas = this.registry.getSchemas(this.preset.tools);

    const messages = [
      ...this.contextManager.getMessages(),
      { role: "user", content: `Execute step ${step.id}: ${step.action}` }
    ];

    return { systemPrompt, toolSchemas, messages };
  }

  /**
   * Call the LLM with step context
   * @param {string} systemPrompt - System prompt
   * @param {Array} toolSchemas - Available tool schemas
   * @param {Array} messages - Conversation messages
   * @returns {Promise<Object>} LLM response
   */
  async callLLM(systemPrompt, toolSchemas, messages) {
    return this.getLLM().createMessage({
      model: this.preset.model,
      maxTokens: this.preset.stepMaxTokens || AGENT_LIMITS.STEP_MAX_TOKENS,
      system: systemPrompt,
      tools: toolSchemas,
      messages
    });
  }

  /**
   * Process a tool_use response from the LLM
   * @param {Object} response - LLM response
   * @param {Array} messages - Messages array to update
   */
  async processToolUseResponse(response, messages) {
    messages.push({ role: "assistant", content: response.content });

    const toolResults = [];
    for (const block of response.content) {
      if (block.type === "tool_use") {
        const result = await this.toolExecutor.execute(block.name, block.input);
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: JSON.stringify(result)
        });
      }
    }

    messages.push({ role: "user", content: toolResults });
  }

  /**
   * Process an end_turn response from the LLM
   * @param {Object} response - LLM response
   */
  async processEndTurnResponse(response) {
    const text = response.content
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("\n");

    if (text) {
      await this.contextManager.addMessage({ role: "assistant", content: text });
    }
  }

  /**
   * Build default step prompt
   * @private
   */
  buildDefaultStepPrompt(step, context) {
    return `You are an agent executing a specific step.

CURRENT GOAL: ${context.goal}

CURRENT STEP: ${step.action}
PHASE: ${step.phase}
TOOL TO USE: ${step.tool}
DETAILS: ${step.details}

PROGRESS: Step ${context.completedSteps + 1} of ${context.totalSteps}

Execute this step by using the ${step.tool} tool.`;
  }

  /**
   * Get current state
   * @returns {Object} Full state
   */
  getState() {
    return this.workingMemory.getFullState(this.preset.extractStats);
  }

  /**
   * Delay helper
   * @param {number} ms - Milliseconds to delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default Agent;
