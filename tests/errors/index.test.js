import { describe, it, expect } from "vitest";
import {
  AgentError,
  ToolExecutionError,
  PlanningError,
  BrowserError,
  ProviderError,
  ConfigurationError
} from "../../src/errors/index.js";

describe("Error Classes", () => {
  describe("AgentError", () => {
    it("should create error with message", () => {
      const error = new AgentError("Test error");
      expect(error.message).toBe("Test error");
      expect(error.name).toBe("AgentError");
    });

    it("should have default code", () => {
      const error = new AgentError("Test");
      expect(error.code).toBe("AGENT_ERROR");
    });

    it("should accept custom code", () => {
      const error = new AgentError("Test", { code: "CUSTOM_CODE" });
      expect(error.code).toBe("CUSTOM_CODE");
    });

    it("should accept cause", () => {
      const cause = new Error("Original");
      const error = new AgentError("Wrapped", { cause });
      expect(error.cause).toBe(cause);
    });

    it("should accept context", () => {
      const error = new AgentError("Test", { context: { key: "value" } });
      expect(error.context).toEqual({ key: "value" });
    });

    it("should be instanceof Error", () => {
      const error = new AgentError("Test");
      expect(error).toBeInstanceOf(Error);
    });

    it("should serialize to JSON", () => {
      const error = new AgentError("Test", { code: "TEST", context: { x: 1 } });
      const json = error.toJSON();
      expect(json).toEqual({
        name: "AgentError",
        message: "Test",
        code: "TEST",
        context: { x: 1 }
      });
    });
  });

  describe("ToolExecutionError", () => {
    it("should create with tool name and message", () => {
      const error = new ToolExecutionError("test_tool", "Execution failed");
      expect(error.toolName).toBe("test_tool");
      expect(error.message).toBe("Execution failed");
      expect(error.name).toBe("ToolExecutionError");
    });

    it("should have default code", () => {
      const error = new ToolExecutionError("tool", "msg");
      expect(error.code).toBe("TOOL_EXECUTION_ERROR");
    });

    it("should accept input", () => {
      const error = new ToolExecutionError("tool", "msg", { input: { x: 1 } });
      expect(error.input).toEqual({ x: 1 });
    });

    it("should be instanceof AgentError", () => {
      const error = new ToolExecutionError("tool", "msg");
      expect(error).toBeInstanceOf(AgentError);
    });

    it("should serialize to JSON with tool info", () => {
      const error = new ToolExecutionError("test_tool", "Failed", { input: { q: "test" } });
      const json = error.toJSON();
      expect(json.toolName).toBe("test_tool");
      expect(json.input).toEqual({ q: "test" });
    });
  });

  describe("PlanningError", () => {
    it("should create with message", () => {
      const error = new PlanningError("Planning failed");
      expect(error.message).toBe("Planning failed");
      expect(error.name).toBe("PlanningError");
    });

    it("should have default code", () => {
      const error = new PlanningError("msg");
      expect(error.code).toBe("PLANNING_ERROR");
    });

    it("should accept goal", () => {
      const error = new PlanningError("Failed", { goal: "Search the web" });
      expect(error.goal).toBe("Search the web");
    });

    it("should accept raw response", () => {
      const error = new PlanningError("Failed", { rawResponse: "invalid json" });
      expect(error.rawResponse).toBe("invalid json");
    });

    it("should serialize to JSON with goal", () => {
      const error = new PlanningError("Failed", { goal: "My goal" });
      const json = error.toJSON();
      expect(json.goal).toBe("My goal");
    });
  });

  describe("BrowserError", () => {
    it("should create with message", () => {
      const error = new BrowserError("Navigation failed");
      expect(error.message).toBe("Navigation failed");
      expect(error.name).toBe("BrowserError");
    });

    it("should have default code", () => {
      const error = new BrowserError("msg");
      expect(error.code).toBe("BROWSER_ERROR");
    });

    it("should accept url", () => {
      const error = new BrowserError("Failed", { url: "https://example.com" });
      expect(error.url).toBe("https://example.com");
    });

    it("should accept selector", () => {
      const error = new BrowserError("Failed", { selector: "#btn" });
      expect(error.selector).toBe("#btn");
    });

    it("should serialize to JSON with browser info", () => {
      const error = new BrowserError("Click failed", {
        url: "https://example.com",
        selector: "#submit"
      });
      const json = error.toJSON();
      expect(json.url).toBe("https://example.com");
      expect(json.selector).toBe("#submit");
    });
  });

  describe("ProviderError", () => {
    it("should create with message", () => {
      const error = new ProviderError("API error");
      expect(error.message).toBe("API error");
      expect(error.name).toBe("ProviderError");
    });

    it("should have default code", () => {
      const error = new ProviderError("msg");
      expect(error.code).toBe("PROVIDER_ERROR");
    });

    it("should accept provider", () => {
      const error = new ProviderError("Failed", { provider: "anthropic" });
      expect(error.provider).toBe("anthropic");
    });

    it("should accept statusCode", () => {
      const error = new ProviderError("Failed", { statusCode: 429 });
      expect(error.statusCode).toBe(429);
    });

    it("should serialize to JSON with provider info", () => {
      const error = new ProviderError("Rate limited", {
        provider: "openai",
        statusCode: 429
      });
      const json = error.toJSON();
      expect(json.provider).toBe("openai");
      expect(json.statusCode).toBe(429);
    });
  });

  describe("ConfigurationError", () => {
    it("should create with message", () => {
      const error = new ConfigurationError("Invalid config");
      expect(error.message).toBe("Invalid config");
      expect(error.name).toBe("ConfigurationError");
    });

    it("should have default code", () => {
      const error = new ConfigurationError("msg");
      expect(error.code).toBe("CONFIGURATION_ERROR");
    });

    it("should accept configKey", () => {
      const error = new ConfigurationError("Missing", { configKey: "API_KEY" });
      expect(error.configKey).toBe("API_KEY");
    });

    it("should serialize to JSON with config key", () => {
      const error = new ConfigurationError("Invalid", { configKey: "MODEL" });
      const json = error.toJSON();
      expect(json.configKey).toBe("MODEL");
    });
  });
});
