import { VALID_PROVIDERS, DEFAULT_MODELS } from "../core/providers/index.js";
import { VALID_TYPES } from "../tools/browser/sessions/index.js";

export { VALID_PROVIDERS, DEFAULT_MODELS, VALID_TYPES };

/**
 * Declarative CLI argument definitions
 *
 * type: "string" | "boolean" | "flag"
 *   - string: requires a value (--flag value)
 *   - boolean: requires true/false value (--flag true)
 *   - flag: no value, presence means true (--flag)
 */
export const ARG_DEFINITIONS = {
  "--provider": {
    type: "string",
    env: "LLM_PROVIDER",
    default: "anthropic",
    choices: VALID_PROVIDERS,
    description: "LLM provider",
    metavar: "<name>",
    choicesLabel: () => VALID_PROVIDERS.join(", ")
  },
  "--model": {
    type: "string",
    env: "LLM_MODEL",
    default: null,
    description: "Model name",
    metavar: "<name>",
    defaultLabel: () => `per-provider (${Object.values(DEFAULT_MODELS).join(", ")})`
  },
  "--browser": {
    type: "string",
    default: "lightpanda",
    choices: VALID_TYPES,
    description: "Browser type for web tasks",
    metavar: "<type>",
    choicesLabel: () => VALID_TYPES.join(", ")
  },
  "--headless": {
    type: "boolean",
    default: true,
    description: "Run browser in headless mode",
    metavar: "true/false"
  },
  "--debug": {
    type: "flag",
    default: false,
    description: "Write agent state snapshots to debug/ folder"
  },
  "--task-prompt-file": {
    type: "string",
    default: null,
    description: "Read task prompt from a file",
    metavar: "<path>"
  }
};

export const ENV_VARS = [
  { name: "LLM_PROVIDER", description: "LLM provider (overridden by --provider)" },
  { name: "LLM_MODEL", description: "Model name (overridden by --model)" },
  { name: "OPENAI_API_KEY", description: "Required when using the openai provider" },
  { name: "OLLAMA_BASE_URL", description: "Ollama server URL (default: http://localhost:11434/v1)" }
];

export const EXAMPLES = [
  { command: 'node index.js "What is the capital of France?"', description: "Basic usage" },
  { command: "node index.js --task-prompt-file prompt.txt", description: "Load task from file" },
  { command: 'node index.js --provider openai --model gpt-4o "Summarize the news"', description: "Use OpenAI" },
  { command: 'node index.js --browser chrome "Search for cats on Wikipedia"', description: "Use Chrome browser" }
];
