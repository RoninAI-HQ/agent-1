/**
 * Pure argv parser - no validation, no defaults, no side effects
 *
 * @param {string[]} argv - process.argv (includes node and script path)
 * @param {object} definitions - ARG_DEFINITIONS from definitions.js
 * @returns {{ flags: object, positional: string[], errors: string[] }}
 */
export function parseArgv(argv, definitions) {
  const args = argv.slice(2);
  const flags = {};
  const positional = [];
  const errors = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg.startsWith("--")) {
      const def = definitions[arg];

      if (!def) {
        errors.push(`Unknown flag: ${arg}`);
        continue;
      }

      if (def.type === "flag") {
        flags[arg] = true;
      } else {
        if (i + 1 >= args.length || args[i + 1].startsWith("--")) {
          errors.push(`${arg} requires a value`);
          continue;
        }
        flags[arg] = args[i + 1];
        i++;
      }
    } else {
      positional.push(arg);
    }
  }

  return { flags, positional, errors };
}

/**
 * Extract flag name without dashes
 * @param {string} flag - e.g., "--provider"
 * @returns {string} - e.g., "provider"
 */
export function flagToKey(flag) {
  return flag.replace(/^--/, "").replace(/-/g, "_");
}
