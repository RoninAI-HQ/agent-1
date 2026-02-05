import fs from "fs";
import { flagToKey } from "./parser.js";

/**
 * Normalize a boolean string to actual boolean
 * @param {string|boolean} value - "true", "false", or boolean
 * @returns {boolean}
 */
export function normalizeBoolean(value) {
  if (typeof value === "boolean") return value;
  return value.toLowerCase() === "true";
}

/**
 * Resolve a single flag value considering: parsed value > env var > default
 * @param {string} flag - flag name e.g., "--provider"
 * @param {*} parsedValue - value from parser (undefined if not provided)
 * @param {object} definition - definition for this flag
 * @returns {*} - resolved value
 */
export function resolveValue(flag, parsedValue, definition) {
  if (parsedValue !== undefined) {
    if (definition.type === "boolean") {
      return normalizeBoolean(parsedValue);
    }
    return parsedValue;
  }

  if (definition.env && process.env[definition.env]) {
    const envValue = process.env[definition.env];
    if (definition.type === "boolean") {
      return normalizeBoolean(envValue);
    }
    return envValue;
  }

  return definition.default;
}

/**
 * Resolve task from positional arguments or file
 * @param {string[]} positional - positional arguments
 * @param {string|null} taskPromptFile - path to task file
 * @returns {{ task: string|null, error: string|null }}
 */
export function resolveTask(positional, taskPromptFile) {
  if (taskPromptFile) {
    try {
      const task = fs.readFileSync(taskPromptFile, "utf-8").trim();
      return { task, error: null };
    } catch (err) {
      return { task: null, error: `Could not read task prompt file "${taskPromptFile}": ${err.message}` };
    }
  }

  const task = positional.join(" ");
  return { task, error: null };
}

/**
 * Resolve all flags to final config values
 * @param {object} flags - parsed flags from parser
 * @param {object} definitions - ARG_DEFINITIONS
 * @returns {object} - config object with camelCase keys
 */
export function resolveFlags(flags, definitions) {
  const config = {};

  for (const [flag, def] of Object.entries(definitions)) {
    const key = flagToKey(flag);
    const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    config[camelKey] = resolveValue(flag, flags[flag], def);
  }

  return config;
}
