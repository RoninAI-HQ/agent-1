/**
 * Configuration Constants
 *
 * Centralized configuration values for the agent framework.
 * Replace magic numbers with named constants for better maintainability.
 */

/**
 * Context management limits
 */
export const CONTEXT_LIMITS = {
  /** Maximum tokens for context before compression (default) */
  DEFAULT_MAX_TOKENS: 16000,
  /** Utilization ratio that triggers context compression */
  COMPRESSION_TRIGGER_RATIO: 0.7,
  /** Minimum messages to keep when compressing */
  MIN_MESSAGES_TO_KEEP: 6,
  /** Maximum tokens for compression summary */
  COMPRESSION_SUMMARY_MAX_TOKENS: 500
};

/**
 * Agent execution limits
 */
export const AGENT_LIMITS = {
  /** Default maximum iterations per step */
  DEFAULT_MAX_ITERATIONS: 5,
  /** Delay between steps to avoid rate limits (ms) */
  RATE_LIMIT_DELAY_MS: 500,
  /** Maximum tokens for step execution */
  STEP_MAX_TOKENS: 4000,
  /** Maximum tokens for planner */
  PLANNER_MAX_TOKENS: 4000
};

/**
 * Browser automation limits
 */
export const BROWSER_LIMITS = {
  /** Maximum characters of page text to extract */
  MAX_TEXT_LENGTH: 4000,
  /** Maximum number of elements to extract per category */
  MAX_ELEMENTS: 50,
  /** Timeout for navigation operations (ms) */
  NAVIGATION_TIMEOUT_MS: 30000,
  /** Delay after click to wait for page updates (ms) */
  POST_CLICK_DELAY_MS: 1000,
  /** Default scroll distance in pixels */
  DEFAULT_SCROLL_DISTANCE: 500
};

/**
 * Token estimation multipliers
 */
export const TOKEN_ESTIMATION = {
  /** Multiplier for word to token conversion */
  WORD_TO_TOKEN_RATIO: 1.3,
  /** Divider for character to token conversion */
  CHAR_TO_TOKEN_DIVIDER: 4,
  /** Overhead tokens per message */
  MESSAGE_OVERHEAD_TOKENS: 4
};

export default {
  CONTEXT_LIMITS,
  AGENT_LIMITS,
  BROWSER_LIMITS,
  TOKEN_ESTIMATION
};
