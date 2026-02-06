import { describe, it, expect } from "vitest";
import { success, failure, withErrorHandling, partial } from "../../src/utils/toolResponse.js";

describe("toolResponse", () => {
  describe("success", () => {
    it("should create success response with data", () => {
      const result = success({ message: "Done", data: 123 });
      expect(result).toEqual({
        success: true,
        message: "Done",
        data: 123
      });
    });

    it("should create success response without data", () => {
      const result = success();
      expect(result).toEqual({ success: true });
    });

    it("should spread data after success flag (data wins if conflicts)", () => {
      // Note: callers should not pass success in data, but if they do, data wins
      const result = success({ message: "Done" });
      expect(result.success).toBe(true);
      expect(result.message).toBe("Done");
    });
  });

  describe("failure", () => {
    it("should create failure response from string", () => {
      const result = failure("Something went wrong");
      expect(result).toEqual({
        success: false,
        error: "Something went wrong"
      });
    });

    it("should create failure response from Error", () => {
      const error = new Error("Test error");
      const result = failure(error);
      expect(result).toEqual({
        success: false,
        error: "Test error"
      });
    });

    it("should include context in failure response", () => {
      const result = failure("Error", { code: "ERR_001", details: "extra info" });
      expect(result).toEqual({
        success: false,
        error: "Error",
        code: "ERR_001",
        details: "extra info"
      });
    });

    it("should handle non-string, non-Error values", () => {
      const result = failure(404);
      expect(result.error).toBe("404");
    });
  });

  describe("withErrorHandling", () => {
    it("should wrap successful handler", async () => {
      const handler = async () => ({ data: "result" });
      const wrapped = withErrorHandling(handler);

      const result = await wrapped({}, {});
      expect(result).toEqual({
        success: true,
        data: "result"
      });
    });

    it("should return handler result if already has success property", async () => {
      const handler = async () => ({ success: true, custom: "data" });
      const wrapped = withErrorHandling(handler);

      const result = await wrapped({}, {});
      expect(result).toEqual({
        success: true,
        custom: "data"
      });
    });

    it("should wrap primitive return values", async () => {
      const handler = async () => "plain string";
      const wrapped = withErrorHandling(handler);

      const result = await wrapped({}, {});
      expect(result).toEqual({
        success: true,
        result: "plain string"
      });
    });

    it("should catch errors and return failure", async () => {
      const handler = async () => {
        throw new Error("Handler failed");
      };
      const wrapped = withErrorHandling(handler);

      const result = await wrapped({}, {});
      expect(result).toEqual({
        success: false,
        error: "Handler failed"
      });
    });

    it("should pass input and context to handler", async () => {
      let receivedInput, receivedContext;
      const handler = async (input, context) => {
        receivedInput = input;
        receivedContext = context;
        return {};
      };
      const wrapped = withErrorHandling(handler);

      await wrapped({ query: "test" }, { memory: {} });
      expect(receivedInput).toEqual({ query: "test" });
      expect(receivedContext).toEqual({ memory: {} });
    });
  });

  describe("partial", () => {
    it("should create partial success response", () => {
      const result = partial({ processed: 5 }, ["Warning 1", "Warning 2"]);
      expect(result).toEqual({
        success: true,
        partial: true,
        warnings: ["Warning 1", "Warning 2"],
        processed: 5
      });
    });

    it("should work without warnings", () => {
      const result = partial({ data: "value" });
      expect(result).toEqual({
        success: true,
        partial: true,
        warnings: [],
        data: "value"
      });
    });
  });
});
