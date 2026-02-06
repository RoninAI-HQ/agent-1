/**
 * Test Fixtures - Common test data
 *
 * Provides reusable test data for unit tests.
 */

/**
 * Sample tool definitions for testing
 */
export const sampleTools = {
  mockTool: {
    name: "mock_tool",
    schema: {
      name: "mock_tool",
      description: "A mock tool for testing",
      input_schema: {
        type: "object",
        properties: {
          input: { type: "string", description: "Input value" }
        },
        required: ["input"]
      }
    },
    execute: async (input) => ({ result: `processed: ${input.input}` })
  },

  asyncTool: {
    name: "async_tool",
    schema: {
      name: "async_tool",
      description: "An async tool that delays",
      input_schema: {
        type: "object",
        properties: {
          delay: { type: "number", description: "Delay in ms" }
        }
      }
    },
    execute: async (input) => {
      await new Promise((r) => setTimeout(r, input.delay || 10));
      return { completed: true };
    }
  },

  errorTool: {
    name: "error_tool",
    schema: {
      name: "error_tool",
      description: "A tool that always throws",
      input_schema: { type: "object", properties: {} }
    },
    execute: async () => {
      throw new Error("Intentional test error");
    }
  }
};

/**
 * Sample plan for testing
 */
export const samplePlan = {
  goal: "Test goal",
  approach: "Test approach",
  steps: [
    {
      id: 1,
      phase: "execute",
      action: "First step",
      tool: "mock_tool",
      details: "Step 1 details"
    },
    {
      id: 2,
      phase: "execute",
      action: "Second step",
      tool: "mock_tool",
      details: "Step 2 details"
    }
  ]
};

/**
 * Sample preset configuration for testing
 */
export const samplePreset = {
  name: "test-preset",
  model: "claude-3-haiku-20240307",
  phases: ["research", "execute", "verify"],
  tools: ["mock_tool", "async_tool"],
  plannerMaxTokens: 1500,
  stepMaxTokens: 4000
};

/**
 * Sample messages for context testing
 */
export const sampleMessages = [
  {
    role: "user",
    content: "Hello, this is a test message"
  },
  {
    role: "assistant",
    content: "This is a response from the assistant"
  },
  {
    role: "user",
    content: [
      { type: "text", text: "A message with structured content" },
      { type: "tool_result", tool_use_id: "123", content: "Tool result" }
    ]
  }
];

/**
 * Sample working memory initial state
 */
export const sampleMemoryState = {
  notes: ["Note 1", "Note 2"],
  searchResults: [],
  currentUrl: "https://example.com"
};

/**
 * Create a sample tool with custom behavior
 * @param {string} name - Tool name
 * @param {Function} executeFn - Execute function
 * @returns {Object} Tool definition
 */
export function createSampleTool(name, executeFn) {
  return {
    name,
    schema: {
      name,
      description: `Sample tool: ${name}`,
      input_schema: {
        type: "object",
        properties: {
          input: { type: "string" }
        }
      }
    },
    execute: executeFn || (async (input) => ({ result: input }))
  };
}

/**
 * Create a sample plan with custom steps
 * @param {Array} steps - Array of step configurations
 * @returns {Object} Plan object
 */
export function createSamplePlan(steps) {
  return {
    goal: "Custom test goal",
    approach: "Custom approach",
    steps: steps.map((step, index) => ({
      id: index + 1,
      phase: "execute",
      action: `Step ${index + 1}`,
      tool: "mock_tool",
      details: `Details for step ${index + 1}`,
      ...step
    }))
  };
}

export default {
  sampleTools,
  samplePlan,
  samplePreset,
  sampleMessages,
  sampleMemoryState,
  createSampleTool,
  createSamplePlan
};
