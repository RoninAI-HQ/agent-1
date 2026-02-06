import { createBrowserTool, getPageInfo } from "./baseBrowserTool.js";
import { BROWSER_LIMITS } from "../../config/constants.js";

export default function createBrowserNavigate(session) {
  return createBrowserTool(session, {
    name: "browser_navigate",
    description:
      "Navigate the browser to a URL. Opens a headless browser if one isn't already open. Returns the page title and URL after navigation.",
    inputSchema: {
      properties: {
        url: {
          type: "string",
          description:
            "The URL to navigate to (must include protocol, e.g. https://)"
        }
      },
      required: ["url"]
    },
    handler: async (page, { url }) => {
      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: BROWSER_LIMITS.NAVIGATION_TIMEOUT_MS
      });
      const { title, url: finalUrl } = await getPageInfo(page);

      return {
        url: finalUrl,
        title,
        message: `Navigated to "${title}" (${finalUrl})`
      };
    }
  });
}
