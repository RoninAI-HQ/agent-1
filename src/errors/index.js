/**
 * Custom Error Classes for Agent Framework
 *
 * Provides a hierarchy of error types for better error handling
 * and debugging across the agent framework.
 */

/**
 * Base error class for all agent-related errors
 */
export class AgentError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "AgentError";
    this.code = options.code || "AGENT_ERROR";
    this.cause = options.cause;
    this.context = options.context || {};
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      context: this.context
    };
  }
}

/**
 * Error thrown when tool execution fails
 */
export class ToolExecutionError extends AgentError {
  constructor(toolName, message, options = {}) {
    super(message, options);
    this.name = "ToolExecutionError";
    this.code = options.code || "TOOL_EXECUTION_ERROR";
    this.toolName = toolName;
    this.input = options.input;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      toolName: this.toolName,
      input: this.input
    };
  }
}

/**
 * Error thrown when planning fails
 */
export class PlanningError extends AgentError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "PlanningError";
    this.code = options.code || "PLANNING_ERROR";
    this.goal = options.goal;
    this.rawResponse = options.rawResponse;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      goal: this.goal
    };
  }
}

/**
 * Error thrown when browser operations fail
 */
export class BrowserError extends AgentError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "BrowserError";
    this.code = options.code || "BROWSER_ERROR";
    this.url = options.url;
    this.selector = options.selector;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      url: this.url,
      selector: this.selector
    };
  }
}

/**
 * Error thrown when LLM provider operations fail
 */
export class ProviderError extends AgentError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "ProviderError";
    this.code = options.code || "PROVIDER_ERROR";
    this.provider = options.provider;
    this.statusCode = options.statusCode;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      provider: this.provider,
      statusCode: this.statusCode
    };
  }
}

/**
 * Error thrown when configuration is invalid
 */
export class ConfigurationError extends AgentError {
  constructor(message, options = {}) {
    super(message, options);
    this.name = "ConfigurationError";
    this.code = options.code || "CONFIGURATION_ERROR";
    this.configKey = options.configKey;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      configKey: this.configKey
    };
  }
}

export default {
  AgentError,
  ToolExecutionError,
  PlanningError,
  BrowserError,
  ProviderError,
  ConfigurationError
};
