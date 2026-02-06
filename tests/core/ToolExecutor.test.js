import { describe, it, expect, beforeEach, vi } from "vitest";
import ToolExecutor, { ToolDeniedError } from "../../src/core/ToolExecutor.js";
import ToolRegistry from "../../src/core/ToolRegistry.js";
import WorkingMemory from "../../src/core/WorkingMemory.js";
import { sampleTools } from "../helpers/testFixtures.js";
import { EventTypes } from "../../src/events.js";

describe("ToolExecutor", () => {
  let executor;
  let registry;
  let memory;
  let emitter;
  let emittedEvents;

  beforeEach(() => {
    registry = new ToolRegistry();
    registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool, sampleTools.errorTool]);

    memory = new WorkingMemory();

    emittedEvents = [];
    emitter = (type, data) => emittedEvents.push({ type, data });

    executor = new ToolExecutor(registry, memory, emitter);
  });

  describe("constructor", () => {
    it("should initialize with required dependencies", () => {
      expect(executor.registry).toBe(registry);
      expect(executor.memory).toBe(memory);
    });

    it("should work without event emitter", () => {
      executor = new ToolExecutor(registry, memory);
      expect(executor.emitter).toBeNull();
    });

    it("should work without permission manager", () => {
      expect(executor.permissionManager).toBeNull();
    });
  });

  describe("emit", () => {
    it("should emit events when emitter is configured", () => {
      executor.emit("TEST_EVENT", { data: "test" });
      expect(emittedEvents).toHaveLength(1);
      expect(emittedEvents[0]).toEqual({
        type: "TEST_EVENT",
        data: { data: "test" }
      });
    });

    it("should not throw when emitter is not configured", () => {
      executor = new ToolExecutor(registry, memory);
      expect(() => executor.emit("TEST_EVENT", {})).not.toThrow();
    });
  });

  describe("execute", () => {
    it("should execute registered tool and return result", async () => {
      const result = await executor.execute("mock_tool", { input: "test" });
      expect(result).toEqual({ result: "processed: test" });
    });

    it("should emit TOOL_START event", async () => {
      await executor.execute("mock_tool", { input: "test" });

      const startEvent = emittedEvents.find((e) => e.type === EventTypes.TOOL_START);
      expect(startEvent).toBeDefined();
      expect(startEvent.data.tool).toBe("mock_tool");
      expect(startEvent.data.input).toEqual({ input: "test" });
    });

    it("should emit TOOL_RESULT event", async () => {
      await executor.execute("mock_tool", { input: "test" });

      const resultEvent = emittedEvents.find((e) => e.type === EventTypes.TOOL_RESULT);
      expect(resultEvent).toBeDefined();
      expect(resultEvent.data.tool).toBe("mock_tool");
      expect(resultEvent.data.result).toEqual({ result: "processed: test" });
    });

    it("should return error for unknown tool", async () => {
      const result = await executor.execute("nonexistent", {});
      expect(result).toEqual({ error: "Unknown tool: nonexistent" });
    });

    it("should handle tool execution errors", async () => {
      const result = await executor.execute("error_tool", {});
      expect(result).toEqual({ error: "Intentional test error" });
    });

    it("should pass memory in context to tool", async () => {
      let receivedContext;
      const contextTool = {
        name: "context_tool",
        schema: { name: "context_tool", description: "Test", input_schema: { type: "object", properties: {} } },
        execute: async (input, context) => {
          receivedContext = context;
          return { success: true };
        }
      };
      registry.register(contextTool);

      await executor.execute("context_tool", {});
      expect(receivedContext.memory).toBe(memory);
    });

    it("should pass emit function in context to tool", async () => {
      let receivedContext;
      const contextTool = {
        name: "context_tool",
        schema: { name: "context_tool", description: "Test", input_schema: { type: "object", properties: {} } },
        execute: async (input, context) => {
          receivedContext = context;
          return { success: true };
        }
      };
      registry.register(contextTool);

      await executor.execute("context_tool", {});
      expect(typeof receivedContext.emit).toBe("function");
    });

    it("should handle async tools", async () => {
      const result = await executor.execute("async_tool", { delay: 10 });
      expect(result).toEqual({ completed: true });
    });
  });

  describe("permission management", () => {
    let permissionManager;

    beforeEach(() => {
      permissionManager = {
        requestApproval: vi.fn()
      };
      executor = new ToolExecutor(registry, memory, emitter, permissionManager);
    });

    it("should request approval when permission manager is configured", async () => {
      permissionManager.requestApproval.mockResolvedValue({ approved: true });

      await executor.execute("mock_tool", { input: "test" });

      expect(permissionManager.requestApproval).toHaveBeenCalledWith("mock_tool", { input: "test" });
    });

    it("should execute tool when approved", async () => {
      permissionManager.requestApproval.mockResolvedValue({ approved: true });

      const result = await executor.execute("mock_tool", { input: "test" });
      expect(result).toEqual({ result: "processed: test" });
    });

    it("should throw ToolDeniedError when not approved", async () => {
      permissionManager.requestApproval.mockResolvedValue({ approved: false });

      await expect(executor.execute("mock_tool", { input: "test" })).rejects.toThrow(ToolDeniedError);
    });

    it("should include tool name in ToolDeniedError", async () => {
      permissionManager.requestApproval.mockResolvedValue({ approved: false });

      try {
        await executor.execute("mock_tool", { input: "test" });
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ToolDeniedError);
        expect(error.toolName).toBe("mock_tool");
        expect(error.message).toContain("mock_tool");
      }
    });

    it("should not emit TOOL_RESULT when denied", async () => {
      permissionManager.requestApproval.mockResolvedValue({ approved: false });

      try {
        await executor.execute("mock_tool", { input: "test" });
      } catch {
        // expected
      }

      const resultEvent = emittedEvents.find((e) => e.type === EventTypes.TOOL_RESULT);
      expect(resultEvent).toBeUndefined();
    });
  });

  describe("ToolDeniedError", () => {
    it("should have correct name", () => {
      const error = new ToolDeniedError("test_tool");
      expect(error.name).toBe("ToolDeniedError");
    });

    it("should include tool name in message", () => {
      const error = new ToolDeniedError("test_tool");
      expect(error.message).toContain("test_tool");
    });

    it("should store tool name as property", () => {
      const error = new ToolDeniedError("test_tool");
      expect(error.toolName).toBe("test_tool");
    });

    it("should be instanceof Error", () => {
      const error = new ToolDeniedError("test_tool");
      expect(error).toBeInstanceOf(Error);
    });
  });
});
