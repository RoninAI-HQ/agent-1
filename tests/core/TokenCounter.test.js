import { describe, it, expect } from "vitest";
import TokenCounter from "../../src/core/TokenCounter.js";
import { sampleMessages } from "../helpers/testFixtures.js";

describe("TokenCounter", () => {
  describe("estimate", () => {
    it("should estimate tokens for string content", () => {
      const result = TokenCounter.estimate("Hello world");
      expect(result).toBeGreaterThan(0);
      expect(typeof result).toBe("number");
    });

    it("should return higher count for longer strings", () => {
      const short = TokenCounter.estimate("Hello");
      const long = TokenCounter.estimate("Hello world, this is a much longer string with more content");
      expect(long).toBeGreaterThan(short);
    });

    it("should handle empty string", () => {
      const result = TokenCounter.estimate("");
      expect(result).toBeGreaterThanOrEqual(0);
    });

    it("should stringify objects for estimation", () => {
      const obj = { key: "value", nested: { data: [1, 2, 3] } };
      const result = TokenCounter.estimate(obj);
      expect(result).toBeGreaterThan(0);
    });

    it("should handle arrays", () => {
      const arr = ["item1", "item2", "item3"];
      const result = TokenCounter.estimate(arr);
      expect(result).toBeGreaterThan(0);
    });

    it("should return integer values", () => {
      const result = TokenCounter.estimate("Test string for token estimation");
      expect(Number.isInteger(result)).toBe(true);
    });
  });

  describe("estimateMessages", () => {
    it("should estimate tokens for message array", () => {
      const result = TokenCounter.estimateMessages(sampleMessages);
      expect(result).toBeGreaterThan(0);
    });

    it("should handle empty message array", () => {
      const result = TokenCounter.estimateMessages([]);
      expect(result).toBe(0);
    });

    it("should handle string content messages", () => {
      const messages = [
        { role: "user", content: "Hello" },
        { role: "assistant", content: "Hi there" }
      ];
      const result = TokenCounter.estimateMessages(messages);
      expect(result).toBeGreaterThan(0);
    });

    it("should handle array content messages", () => {
      const messages = [
        {
          role: "user",
          content: [
            { type: "text", text: "First block" },
            { type: "text", text: "Second block" }
          ]
        }
      ];
      const result = TokenCounter.estimateMessages(messages);
      expect(result).toBeGreaterThan(0);
    });

    it("should add overhead per message", () => {
      const singleMessage = [{ role: "user", content: "Hello" }];
      const doubleMessage = [
        { role: "user", content: "Hello" },
        { role: "assistant", content: "" }
      ];

      const single = TokenCounter.estimateMessages(singleMessage);
      const double = TokenCounter.estimateMessages(doubleMessage);

      // Each message adds at least 4 tokens overhead
      expect(double).toBeGreaterThan(single);
    });

    it("should handle tool_use content blocks", () => {
      const messages = [
        {
          role: "assistant",
          content: [
            {
              type: "tool_use",
              id: "123",
              name: "test_tool",
              input: { query: "test" }
            }
          ]
        }
      ];
      const result = TokenCounter.estimateMessages(messages);
      expect(result).toBeGreaterThan(0);
    });

    it("should handle tool_result content blocks", () => {
      const messages = [
        {
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: "123",
              content: "Result data"
            }
          ]
        }
      ];
      const result = TokenCounter.estimateMessages(messages);
      expect(result).toBeGreaterThan(0);
    });

    it("should be proportional to content length", () => {
      const shortMessages = [{ role: "user", content: "Short" }];
      const longMessages = [
        { role: "user", content: "This is a much longer message with more content that should result in more tokens" }
      ];

      const shortCount = TokenCounter.estimateMessages(shortMessages);
      const longCount = TokenCounter.estimateMessages(longMessages);

      expect(longCount).toBeGreaterThan(shortCount);
    });

    it("should handle mixed content types", () => {
      const messages = [
        { role: "user", content: "String content" },
        {
          role: "assistant",
          content: [
            { type: "text", text: "Array content" },
            { type: "tool_use", id: "1", name: "tool", input: {} }
          ]
        },
        { role: "user", content: "Back to string" }
      ];
      const result = TokenCounter.estimateMessages(messages);
      expect(result).toBeGreaterThan(0);
    });
  });
});
