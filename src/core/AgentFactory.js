import ToolRegistry from "./ToolRegistry.js";
import PermissionManager from "./PermissionManager.js";
import { BROWSER_TOOL_NAMES, createBrowserTools } from "../tools/browser/index.js";
import { DEFAULT_MODELS } from "./providers/index.js";
import { stepPrompt, planningPrompt } from "../config/prompts.js";
import { EventTypes } from "../events.js";

// Base tool imports
import webSearch from "../tools/web_search.js";
import saveNote from "../tools/save_note.js";
import think from "../tools/think.js";
import storeResult from "../tools/store_result.js";
import completeTask from "../tools/complete_task.js";
import readFile from "../tools/read_file.js";
import writeFile from "../tools/write_file.js";
import listFiles from "../tools/list_files.js";
import deleteFile from "../tools/delete_file.js";

/**
 * Base tools available to all agents
 */
const BASE_TOOLS = [
  webSearch,
  saveNote,
  think,
  storeResult,
  completeTask,
  readFile,
  writeFile,
  listFiles,
  deleteFile
];

/**
 * Create agent configuration preset
 * @param {Object} options
 * @param {Object[]} [options.browserTools] - Browser tool implementations
 * @param {string} [options.provider] - LLM provider
 * @param {string} [options.model] - Model name
 * @returns {Object} Agent preset configuration
 */
function createAgentConfig({ browserTools = [], provider, model } = {}) {
  const allToolImplementations = [...BASE_TOOLS, ...browserTools];
  const allToolNames = allToolImplementations.map(t => t.name);

  return {
    provider,
    name: "agent",
    displayName: "General Purpose Agent",
    description: "A flexible agent that can handle any task by planning and executing steps",

    phases: ["understand", "work", "deliver"],

    tools: allToolNames,
    toolImplementations: allToolImplementations,

    initialState: {
      notes: [],
      thoughts: [],
      results: {},
      finalAnswer: null,
      completionSummary: null
    },

    stepPrompt,
    planningPrompt,

    contextBuilder: (memory) => ({
      notes: memory.get("notes") || [],
      thoughts: memory.get("thoughts") || [],
      results: memory.get("results") || {},
      finalAnswer: memory.get("finalAnswer"),
      completionSummary: memory.get("completionSummary")
    }),

    extractResult: (memory) => ({
      answer: memory.get("finalAnswer"),
      summary: memory.get("completionSummary"),
      notes: memory.get("notes") || [],
      thoughts: memory.get("thoughts") || [],
      results: memory.get("results") || {}
    }),

    extractStats: (memory) => ({
      completedSteps: memory.currentStepIndex,
      totalSteps: memory.plan?.steps?.length || 0,
      notesCount: (memory.get("notes") || []).length,
      thoughtsCount: (memory.get("thoughts") || []).length,
      resultsCount: Object.keys(memory.get("results") || {}).length
    }),

    events: {
      NOTE_SAVED: EventTypes.NOTE_SAVED,
      THOUGHT_RECORDED: EventTypes.THOUGHT_RECORDED,
      RESULT_STORED: EventTypes.RESULT_STORED,
      TASK_COMPLETED: EventTypes.TASK_COMPLETED
    },

    maxIterationsPerStep: 15,
    model,
    plannerMaxTokens: 4000,
    stepMaxTokens: 4000
  };
}

/**
 * Build an Agent with all dependencies configured
 *
 * @param {typeof import("./Agent.js").default} AgentClass - Agent class to instantiate
 * @param {Object} options - Configuration options
 * @param {string} [options.provider="anthropic"] - LLM provider
 * @param {string} [options.model] - Model name (defaults to provider's default)
 * @param {Object[]} [options.tools=[]] - Additional tools to register
 * @param {boolean} [options.includeBrowserTools=true] - Include browser tools
 * @param {Function} [options.approvalHandler=null] - Approval callback for permissions
 * @param {string} [options.workingDirectory=process.cwd()] - Directory for permissions file
 * @param {boolean} [options.verbose=false] - Enable verbose logging
 * @returns {Promise<{agent: Agent, permissionManager: PermissionManager}>}
 */
export async function buildAgent(AgentClass, options = {}) {
  const {
    provider = "anthropic",
    model,
    tools: additionalTools = [],
    includeBrowserTools = true,
    approvalHandler = null,
    workingDirectory = process.cwd(),
    verbose = false
  } = options;

  const resolvedModel = model || DEFAULT_MODELS[provider];

  const browserTools = includeBrowserTools ? createBrowserTools() : [];

  const agentConfig = createAgentConfig({
    browserTools,
    provider,
    model: resolvedModel
  });

  // Add any additional tools
  if (additionalTools.length > 0) {
    const additionalToolNames = additionalTools.map(t => t.name);
    agentConfig.tools = [...agentConfig.tools, ...additionalToolNames];
    agentConfig.toolImplementations = [...agentConfig.toolImplementations, ...additionalTools];
  }

  const registry = new ToolRegistry();
  registry.registerMany(agentConfig.toolImplementations);

  const permissionManager = new PermissionManager(workingDirectory);
  await permissionManager.loadPermissions();

  if (approvalHandler) {
    permissionManager.setApprovalHandler(approvalHandler);
  }

  const agent = new AgentClass(agentConfig, registry, {
    verbose,
    permissionManager
  });

  return { agent, permissionManager };
}
