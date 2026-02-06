import { describe, it, expect, beforeEach, vi } from "vitest";
import Planner from "../../src/core/Planner.js";
import ToolRegistry from "../../src/core/ToolRegistry.js";
import { sampleTools, samplePreset, samplePlan } from "../helpers/testFixtures.js";
import { createMockLLMClient, mockPlanResponse } from "../helpers/mockLLMProvider.js";
import { EventTypes } from "../../src/events.js";

// Mock the client module (fallback for tests that don't use DI)
vi.mock("../../src/core/client.js", () => ({
  getLLMClient: vi.fn()
}));

import { getLLMClient } from "../../src/core/client.js";

describe("Planner", () => {
  let planner;
  let registry;
  let mockClient;
  let emitter;
  let emittedEvents;

  beforeEach(() => {
    registry = new ToolRegistry();
    registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool]);

    emittedEvents = [];
    emitter = (type, data) => emittedEvents.push({ type, data });

    mockClient = createMockLLMClient({
      responses: [mockPlanResponse(samplePlan)]
    });

    // Use dependency injection instead of mock
    planner = new Planner(samplePreset, registry, emitter, mockClient);

    // Also set up the mock for backward compatibility tests
    getLLMClient.mockReturnValue(mockClient);
  });

  describe("constructor", () => {
    it("should initialize with preset and registry", () => {
      expect(planner.preset).toBe(samplePreset);
      expect(planner.registry).toBe(registry);
    });

    it("should work without event emitter", () => {
      planner = new Planner(samplePreset, registry);
      expect(planner.emitter).toBeNull();
    });

    it("should accept injected LLM client", () => {
      const injectedClient = createMockLLMClient({ responses: [mockPlanResponse(samplePlan)] });
      planner = new Planner(samplePreset, registry, emitter, injectedClient);
      expect(planner.llmClient).toBe(injectedClient);
    });

    it("should use injected client when provided", async () => {
      const injectedClient = createMockLLMClient({ responses: [mockPlanResponse(samplePlan)] });
      planner = new Planner(samplePreset, registry, emitter, injectedClient);

      await planner.createPlan("Test goal");

      expect(injectedClient.getCallCount()).toBe(1);
    });
  });

  describe("emit", () => {
    it("should emit events when emitter is configured", () => {
      planner.emit("TEST_EVENT", { data: "test" });
      expect(emittedEvents).toHaveLength(1);
    });

    it("should not throw when emitter is not configured", () => {
      planner = new Planner(samplePreset, registry);
      expect(() => planner.emit("TEST_EVENT", {})).not.toThrow();
    });
  });

  describe("buildToolDescription", () => {
    it("should build tool descriptions from preset tools", () => {
      const description = planner.buildToolDescription();
      expect(description).toContain("mock_tool");
      expect(description).toContain("async_tool");
    });

    it("should include tool schema descriptions", () => {
      const description = planner.buildToolDescription();
      expect(description).toContain("A mock tool for testing");
    });

    it("should use all registry tools when preset has no tools list", () => {
      const presetWithoutTools = { ...samplePreset };
      delete presetWithoutTools.tools;
      planner = new Planner(presetWithoutTools, registry, emitter);

      const description = planner.buildToolDescription();
      expect(description).toContain("mock_tool");
    });

    it("should handle tools not in registry", () => {
      const presetWithMissing = { ...samplePreset, tools: ["mock_tool", "missing_tool"] };
      planner = new Planner(presetWithMissing, registry, emitter);

      const description = planner.buildToolDescription();
      expect(description).toContain("mock_tool");
      expect(description).toContain("missing_tool");
    });
  });

  describe("buildPhaseList", () => {
    it("should build phase list from preset", () => {
      const phases = planner.buildPhaseList();
      expect(phases).toBe("research|execute|verify");
    });

    it("should return 'execute' when preset has no phases", () => {
      const presetWithoutPhases = { ...samplePreset };
      delete presetWithoutPhases.phases;
      planner = new Planner(presetWithoutPhases, registry, emitter);

      const phases = planner.buildPhaseList();
      expect(phases).toBe("execute");
    });
  });

  describe("createPlan", () => {
    it("should create a plan from goal", async () => {
      const plan = await planner.createPlan("Test goal");
      expect(plan).toEqual(samplePlan);
    });

    it("should call LLM client with correct parameters", async () => {
      await planner.createPlan("Test goal");

      const calls = mockClient.getCalls();
      expect(calls).toHaveLength(1);
      expect(calls[0].model).toBe(samplePreset.model);
      expect(calls[0].maxTokens).toBe(samplePreset.plannerMaxTokens);
    });

    it("should use default maxTokens when not specified in preset", async () => {
      const presetWithoutMaxTokens = { ...samplePreset };
      delete presetWithoutMaxTokens.plannerMaxTokens;
      planner = new Planner(presetWithoutMaxTokens, registry, emitter);

      await planner.createPlan("Test goal");

      const calls = mockClient.getCalls();
      expect(calls[0].maxTokens).toBe(1500);
    });

    it("should emit PLAN_CREATED event", async () => {
      await planner.createPlan("Test goal");

      const planEvent = emittedEvents.find((e) => e.type === EventTypes.PLAN_CREATED);
      expect(planEvent).toBeDefined();
      expect(planEvent.data.plan).toEqual(samplePlan);
    });

    it("should use custom planning prompt when provided", async () => {
      const customPrompt = vi.fn().mockReturnValue("Custom prompt");
      const presetWithCustomPrompt = { ...samplePreset, planningPrompt: customPrompt };
      planner = new Planner(presetWithCustomPrompt, registry, emitter);

      await planner.createPlan("Test goal");

      expect(customPrompt).toHaveBeenCalled();
      const calls = mockClient.getCalls();
      expect(calls[0].messages[0].content).toBe("Custom prompt");
    });

    it("should pass goal to custom planning prompt", async () => {
      const customPrompt = vi.fn().mockReturnValue("Custom prompt");
      const presetWithCustomPrompt = { ...samplePreset, planningPrompt: customPrompt };
      planner = new Planner(presetWithCustomPrompt, registry, emitter);

      await planner.createPlan("My specific goal");

      expect(customPrompt).toHaveBeenCalledWith(
        "My specific goal",
        expect.any(String),
        expect.any(String)
      );
    });
  });

  describe("_extractJSON", () => {
    it("should extract JSON from text", () => {
      const text = 'Some text {"key": "value"} more text';
      const result = planner._extractJSON(text);
      expect(result).toBe('{"key": "value"}');
    });

    it("should handle nested objects", () => {
      const text = '{"outer": {"inner": "value"}}';
      const result = planner._extractJSON(text);
      expect(result).toBe('{"outer": {"inner": "value"}}');
    });

    it("should handle braces in strings", () => {
      const text = '{"key": "value with { braces }"}';
      const result = planner._extractJSON(text);
      expect(result).toBe('{"key": "value with { braces }"}');
    });

    it("should handle escaped quotes", () => {
      const text = '{"key": "value with \\"quotes\\""}';
      const result = planner._extractJSON(text);
      expect(result).toBe('{"key": "value with \\"quotes\\""}');
    });

    it("should return null when no JSON found", () => {
      const result = planner._extractJSON("No JSON here");
      expect(result).toBeNull();
    });

    it("should handle markdown code blocks", () => {
      const text = '```json\n{"key": "value"}\n```';
      const result = planner._extractJSON(text);
      expect(result).toBe('{"key": "value"}');
    });
  });

  describe("_parseJSON", () => {
    it("should parse valid JSON", () => {
      const text = '{"goal": "test", "steps": []}';
      const result = planner._parseJSON(text);
      expect(result).toEqual({ goal: "test", steps: [] });
    });

    it("should throw when no JSON object found", () => {
      expect(() => planner._parseJSON("No JSON")).toThrow("no JSON object found");
    });

    it("should handle control characters", () => {
      const text = '{"key": "value\nwith\nnewlines"}';
      const result = planner._parseJSON(text);
      expect(result.key).toContain("value");
    });

    it("should handle trailing commas", () => {
      const text = '{"key": "value",}';
      const result = planner._parseJSON(text);
      expect(result).toEqual({ key: "value" });
    });

    it("should throw for completely malformed JSON", () => {
      // Unbalanced braces means _extractJSON returns null
      const text = '{"key": unclosed';
      expect(() => planner._parseJSON(text)).toThrow("no JSON object found");
    });
  });

  describe("buildDefaultPrompt", () => {
    it("should include goal in prompt", () => {
      const prompt = planner.buildDefaultPrompt("Test goal", "tool descriptions", "phases");
      expect(prompt).toContain("Test goal");
    });

    it("should include tool descriptions", () => {
      const prompt = planner.buildDefaultPrompt("goal", "- tool1: desc\n- tool2: desc", "phases");
      expect(prompt).toContain("- tool1: desc");
    });

    it("should include phases", () => {
      const prompt = planner.buildDefaultPrompt("goal", "tools", "research|execute|verify");
      expect(prompt).toContain("research|execute|verify");
    });

    it("should request JSON output", () => {
      const prompt = planner.buildDefaultPrompt("goal", "tools", "phases");
      expect(prompt).toContain("JSON");
    });
  });
});
