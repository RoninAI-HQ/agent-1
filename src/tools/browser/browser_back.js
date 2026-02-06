import { createBrowserTool, getPageInfo } from "./baseBrowserTool.js";

export default function createBrowserBack(session) {
  return createBrowserTool(session, {
    name: "browser_back",
    description: "Go back to the previous page in browser history.",
    inputSchema: {
      properties: {},
      required: []
    },
    handler: async (page) => {
      await page.goBack({ waitUntil: "domcontentloaded", timeout: 15000 });
      const { title, url } = await getPageInfo(page);

      return {
        message: `Went back to "${title}" (${url})`,
        url,
        title
      };
    }
  });
}
