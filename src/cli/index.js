import { ARG_DEFINITIONS, ENV_VARS, EXAMPLES, VALID_PROVIDERS, VALID_TYPES } from "./definitions.js";
import { parseArgv } from "./parser.js";
import { validateFlags, validateMutualExclusion } from "./validators.js";
import { resolveFlags, resolveTask } from "./resolver.js";

export { VALID_PROVIDERS, VALID_TYPES };

/**
 * @typedef {object} CLIConfig
 * @property {string} provider - LLM provider
 * @property {string|null} model - Model name
 * @property {string} browser - Browser type
 * @property {boolean} headless - Headless mode
 * @property {boolean} debug - Debug mode
 * @property {string|null} taskPromptFile - Task prompt file path
 * @property {string} task - The task to execute
 */

/**
 * Parse CLI arguments and return config or errors
 * @param {string[]} argv - process.argv
 * @returns {{ config: CLIConfig|null, errors: string[] }}
 */
export function parseCLI(argv) {
  const errors = [];

  const { flags, positional, errors: parseErrors } = parseArgv(argv, ARG_DEFINITIONS);
  errors.push(...parseErrors);

  if (errors.length > 0) {
    return { config: null, errors };
  }

  const validationErrors = validateFlags(flags, ARG_DEFINITIONS);
  errors.push(...validationErrors);

  const mutualExclusionError = validateMutualExclusion(positional, flags["--task-prompt-file"]);
  if (mutualExclusionError) {
    errors.push(mutualExclusionError);
  }

  if (errors.length > 0) {
    return { config: null, errors };
  }

  const config = resolveFlags(flags, ARG_DEFINITIONS);

  const { task, error: taskError } = resolveTask(positional, config.taskPromptFile);
  if (taskError) {
    errors.push(taskError);
    return { config: null, errors };
  }

  config.task = task;

  return { config, errors: [] };
}

/**
 * Generate help text from ARG_DEFINITIONS
 * @returns {string}
 */
export function generateHelp() {
  const lines = [];

  lines.push("Usage: node index.js [options] <task>");
  lines.push("");
  lines.push("Options:");

  for (const [flag, def] of Object.entries(ARG_DEFINITIONS)) {
    const metavar = def.metavar ? ` ${def.metavar}` : "";
    const flagStr = `  ${flag}${metavar}`;

    let defaultStr = "";
    if (def.defaultLabel) {
      defaultStr = `. Default: ${def.defaultLabel()}`;
    } else if (def.default !== null && def.default !== undefined) {
      defaultStr = `. Default: ${def.default}`;
    }

    const choicesStr = def.choicesLabel ? ` (${def.choicesLabel()})` : "";

    lines.push(`${flagStr.padEnd(30)} ${def.description}${choicesStr}${defaultStr}`);
  }

  lines.push("");
  lines.push("Examples:");
  for (const example of EXAMPLES) {
    lines.push(`  ${example.command}`);
  }

  lines.push("");
  lines.push("Environment variables:");
  for (const env of ENV_VARS) {
    lines.push(`  ${env.name.padEnd(16)} ${env.description}`);
  }

  lines.push("");
  lines.push(`Browser types: ${VALID_TYPES.join(", ")} (default: lightpanda)`);
  lines.push(`Providers: ${VALID_PROVIDERS.join(", ")} (default: anthropic)`);

  return lines.join("\n");
}
