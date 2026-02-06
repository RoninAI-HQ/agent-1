import { success, failure } from "../../utils/toolResponse.js";

/**
 * Create a browser tool with standardized error handling
 *
 * @param {Object} session - Browser session
 * @param {Object} config - Tool configuration
 * @param {string} config.name - Tool name
 * @param {string} config.description - Tool description
 * @param {Object} config.inputSchema - Tool input schema (properties and required)
 * @param {Function} config.handler - Async function (page, input) => result
 * @returns {Object} Tool definition
 */
export function createBrowserTool(session, config) {
  return {
    name: config.name,
    schema: {
      name: config.name,
      description: config.description,
      input_schema: {
        type: "object",
        properties: config.inputSchema?.properties || {},
        required: config.inputSchema?.required || []
      }
    },
    execute: async (input) => {
      try {
        const page = await session.getPage();
        const result = await config.handler(page, input);

        // If handler returns an object with success property, use it directly
        if (result && typeof result === "object" && "success" in result) {
          return result;
        }

        // Otherwise wrap in success response
        return success(typeof result === "object" ? result : { result });
      } catch (error) {
        return failure(error, { tool: config.name });
      }
    }
  };
}

/**
 * Get current page info (title and URL)
 * @param {Object} page - Puppeteer page
 * @returns {Promise<Object>} Page info
 */
export async function getPageInfo(page) {
  const title = await page.title();
  const url = page.url();
  return { title, url };
}

export default {
  createBrowserTool,
  getPageInfo
};
