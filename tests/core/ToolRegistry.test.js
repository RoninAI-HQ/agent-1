import { describe, it, expect, beforeEach } from "vitest";
import ToolRegistry from "../../src/core/ToolRegistry.js";
import { sampleTools, createSampleTool } from "../helpers/testFixtures.js";

describe("ToolRegistry", () => {
  let registry;

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  describe("register", () => {
    it("should register a valid tool", () => {
      registry.register(sampleTools.mockTool);
      expect(registry.has("mock_tool")).toBe(true);
    });

    it("should throw if tool has no name", () => {
      const invalidTool = { schema: {}, execute: () => {} };
      expect(() => registry.register(invalidTool)).toThrow("Tool must have a name");
    });

    it("should throw if tool has no schema", () => {
      const invalidTool = { name: "test", execute: () => {} };
      expect(() => registry.register(invalidTool)).toThrow('Tool "test" must have a schema');
    });

    it("should throw if tool has no execute function", () => {
      const invalidTool = { name: "test", schema: {} };
      expect(() => registry.register(invalidTool)).toThrow('Tool "test" must have an execute function');
    });

    it("should throw if execute is not a function", () => {
      const invalidTool = { name: "test", schema: {}, execute: "not a function" };
      expect(() => registry.register(invalidTool)).toThrow('Tool "test" must have an execute function');
    });
  });

  describe("registerMany", () => {
    it("should register multiple tools at once", () => {
      registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool]);
      expect(registry.has("mock_tool")).toBe(true);
      expect(registry.has("async_tool")).toBe(true);
    });

    it("should handle empty array", () => {
      registry.registerMany([]);
      expect(registry.list()).toHaveLength(0);
    });
  });

  describe("get", () => {
    it("should return registered tool", () => {
      registry.register(sampleTools.mockTool);
      const tool = registry.get("mock_tool");
      expect(tool).toEqual(sampleTools.mockTool);
    });

    it("should return undefined for unregistered tool", () => {
      expect(registry.get("nonexistent")).toBeUndefined();
    });
  });

  describe("has", () => {
    it("should return true for registered tool", () => {
      registry.register(sampleTools.mockTool);
      expect(registry.has("mock_tool")).toBe(true);
    });

    it("should return false for unregistered tool", () => {
      expect(registry.has("nonexistent")).toBe(false);
    });
  });

  describe("getSchemas", () => {
    beforeEach(() => {
      registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool]);
    });

    it("should return all schemas when no names specified", () => {
      const schemas = registry.getSchemas();
      expect(schemas).toHaveLength(2);
      expect(schemas[0]).toEqual(sampleTools.mockTool.schema);
    });

    it("should return specific schemas when names specified", () => {
      const schemas = registry.getSchemas(["mock_tool"]);
      expect(schemas).toHaveLength(1);
      expect(schemas[0]).toEqual(sampleTools.mockTool.schema);
    });

    it("should filter out nonexistent tools", () => {
      const schemas = registry.getSchemas(["mock_tool", "nonexistent"]);
      expect(schemas).toHaveLength(1);
    });

    it("should return empty array for all nonexistent tools", () => {
      const schemas = registry.getSchemas(["foo", "bar"]);
      expect(schemas).toHaveLength(0);
    });
  });

  describe("getExecutor", () => {
    it("should return execute function for registered tool", () => {
      registry.register(sampleTools.mockTool);
      const executor = registry.getExecutor("mock_tool");
      expect(typeof executor).toBe("function");
    });

    it("should return undefined for unregistered tool", () => {
      expect(registry.getExecutor("nonexistent")).toBeUndefined();
    });

    it("should return working executor", async () => {
      registry.register(sampleTools.mockTool);
      const executor = registry.getExecutor("mock_tool");
      const result = await executor({ input: "test" });
      expect(result).toEqual({ result: "processed: test" });
    });
  });

  describe("list", () => {
    it("should return empty array when no tools registered", () => {
      expect(registry.list()).toEqual([]);
    });

    it("should return all registered tool names", () => {
      registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool]);
      const names = registry.list();
      expect(names).toContain("mock_tool");
      expect(names).toContain("async_tool");
    });
  });

  describe("clear", () => {
    it("should remove all registered tools", () => {
      registry.registerMany([sampleTools.mockTool, sampleTools.asyncTool]);
      registry.clear();
      expect(registry.list()).toHaveLength(0);
    });
  });

  describe("tool overwriting", () => {
    it("should allow overwriting existing tool", () => {
      registry.register(sampleTools.mockTool);
      const newTool = createSampleTool("mock_tool", async () => ({ newResult: true }));
      registry.register(newTool);

      const executor = registry.getExecutor("mock_tool");
      expect(executor).toBe(newTool.execute);
    });
  });
});
