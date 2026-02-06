/**
 * Standardized Tool Response Utilities
 *
 * Provides consistent response formatting for all tools in the agent framework.
 */

/**
 * Create a successful tool response
 * @param {Object} data - Response data
 * @param {string} [data.message] - Optional human-readable message
 * @returns {Object} Success response object
 */
export function success(data = {}) {
  return {
    success: true,
    ...data
  };
}

/**
 * Create a failure tool response
 * @param {Error|string} error - Error object or message
 * @param {Object} [context] - Additional context about the failure
 * @returns {Object} Failure response object
 */
export function failure(error, context = {}) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    success: false,
    error: message,
    ...context
  };
}

/**
 * Wrap an async tool handler with standardized error handling
 * @param {Function} handler - Async handler function
 * @returns {Function} Wrapped handler that catches errors
 */
export function withErrorHandling(handler) {
  return async (input, context) => {
    try {
      const result = await handler(input, context);
      // If handler returns a response object, use it directly
      if (result && typeof result === "object" && "success" in result) {
        return result;
      }
      // Otherwise wrap the result in a success response
      return success(typeof result === "object" ? result : { result });
    } catch (error) {
      return failure(error);
    }
  };
}

/**
 * Create a partial success response (some operations succeeded, some failed)
 * @param {Object} data - Response data
 * @param {Array} warnings - List of warning messages
 * @returns {Object} Partial success response object
 */
export function partial(data, warnings = []) {
  return {
    success: true,
    partial: true,
    warnings,
    ...data
  };
}

export default {
  success,
  failure,
  withErrorHandling,
  partial
};
