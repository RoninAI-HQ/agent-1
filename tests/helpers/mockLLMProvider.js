/**
 * Mock LLM Provider for testing
 *
 * Simulates LLM responses for unit testing without making actual API calls.
 */

/**
 * Create a mock LLM client
 * @param {Object} options - Configuration options
 * @param {Array} options.responses - Queue of responses to return
 * @returns {Object} Mock LLM client
 */
export function createMockLLMClient(options = {}) {
  const responses = options.responses || [];
  let callCount = 0;
  const calls = [];

  return {
    /**
     * Mock createMessage method
     * @param {Object} params - Request parameters
     * @returns {Promise<Object>} Mock response
     */
    async createMessage(params) {
      calls.push(params);
      const response = responses[callCount] || responses[responses.length - 1];
      callCount++;

      if (!response) {
        throw new Error("No mock response configured");
      }

      if (response.error) {
        throw new Error(response.error);
      }

      return response;
    },

    /**
     * Get call history
     * @returns {Array} Array of call parameters
     */
    getCalls() {
      return calls;
    },

    /**
     * Get number of calls made
     * @returns {number} Call count
     */
    getCallCount() {
      return callCount;
    },

    /**
     * Reset the mock state
     */
    reset() {
      callCount = 0;
      calls.length = 0;
    }
  };
}

/**
 * Create a mock text response
 * @param {string} text - Response text
 * @returns {Object} Mock response object
 */
export function mockTextResponse(text) {
  return {
    content: [{ type: "text", text }],
    stop_reason: "end_turn"
  };
}

/**
 * Create a mock tool use response
 * @param {string} toolName - Tool name
 * @param {Object} input - Tool input
 * @param {string} id - Tool use ID
 * @returns {Object} Mock response object
 */
export function mockToolUseResponse(toolName, input, id = "tool_123") {
  return {
    content: [
      {
        type: "tool_use",
        id,
        name: toolName,
        input
      }
    ],
    stop_reason: "tool_use"
  };
}

/**
 * Create a mock plan response
 * @param {Object} plan - Plan object
 * @returns {Object} Mock response object
 */
export function mockPlanResponse(plan) {
  return mockTextResponse(JSON.stringify(plan));
}

export default {
  createMockLLMClient,
  mockTextResponse,
  mockToolUseResponse,
  mockPlanResponse
};
