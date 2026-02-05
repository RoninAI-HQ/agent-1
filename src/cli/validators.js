import fs from "fs";

/**
 * Validate that a value is one of the allowed choices
 * @param {string} flagName - e.g., "--provider"
 * @param {string} value - the value to validate
 * @param {string[]} choices - allowed values
 * @returns {string|null} - error message or null if valid
 */
export function validateChoices(flagName, value, choices) {
  if (!choices.includes(value)) {
    return `Unknown ${flagName.replace("--", "")} "${value}". Valid options: ${choices.join(", ")}`;
  }
  return null;
}

/**
 * Validate that a value is a valid boolean string
 * @param {string} flagName - e.g., "--headless"
 * @param {string} value - the value to validate
 * @returns {string|null} - error message or null if valid
 */
export function validateBoolean(flagName, value) {
  const lower = value.toLowerCase();
  if (lower !== "true" && lower !== "false") {
    return `${flagName} must be "true" or "false", got "${value}"`;
  }
  return null;
}

/**
 * Validate that a file exists and is readable
 * @param {string} flagName - e.g., "--task-prompt-file"
 * @param {string} filePath - path to validate
 * @returns {string|null} - error message or null if valid
 */
export function validateFileExists(flagName, filePath) {
  try {
    fs.accessSync(filePath, fs.constants.R_OK);
    return null;
  } catch {
    return `Could not read file "${filePath}" for ${flagName}`;
  }
}

/**
 * Validate mutual exclusion between positional task and task prompt file
 * @param {string[]} positional - positional arguments
 * @param {string|null} taskPromptFile - task prompt file path
 * @returns {string|null} - error message or null if valid
 */
export function validateMutualExclusion(positional, taskPromptFile) {
  if (taskPromptFile && positional.length > 0) {
    return "--task-prompt-file and positional task arguments are mutually exclusive";
  }
  return null;
}

/**
 * Run all validations for parsed flags
 * @param {object} flags - parsed flags from parser
 * @param {object} definitions - ARG_DEFINITIONS
 * @returns {string[]} - array of error messages
 */
export function validateFlags(flags, definitions) {
  const errors = [];

  for (const [flag, value] of Object.entries(flags)) {
    const def = definitions[flag];
    if (!def) continue;

    if (def.type === "boolean") {
      const error = validateBoolean(flag, value);
      if (error) errors.push(error);
    }

    if (def.choices) {
      const error = validateChoices(flag, value, def.choices);
      if (error) errors.push(error);
    }

    if (flag === "--task-prompt-file" && value) {
      const error = validateFileExists(flag, value);
      if (error) errors.push(error);
    }
  }

  return errors;
}
