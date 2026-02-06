import { createBrowserTool } from "./baseBrowserTool.js";

export default function createBrowserScroll(session) {
  return createBrowserTool(session, {
    name: "browser_scroll",
    description:
      "Scroll the current page up or down. Use this to see more content on long pages.",
    inputSchema: {
      properties: {
        direction: {
          type: "string",
          enum: ["down", "up"],
          description: "Direction to scroll"
        },
        amount: {
          type: "string",
          enum: ["page", "half"],
          description:
            "How much to scroll: 'page' for a full viewport, 'half' for half (default: page)"
        }
      },
      required: ["direction"]
    },
    handler: async (page, { direction, amount = "page" }) => {
      const scrollInfo = await page.evaluate(
        (dir, amt) => {
          const viewport = window.innerHeight;
          const pixels = amt === "half" ? Math.round(viewport / 2) : viewport;
          const delta = dir === "down" ? pixels : -pixels;
          window.scrollBy(0, delta);

          return {
            scrollTop: window.scrollY,
            scrollHeight: document.documentElement.scrollHeight,
            viewport
          };
        },
        direction,
        amount
      );

      const { scrollTop, scrollHeight, viewport } = scrollInfo;
      const atTop = scrollTop === 0;
      const atBottom = scrollTop + viewport >= scrollHeight - 10;
      const scrollable = scrollHeight > viewport;
      const pct = scrollable
        ? Math.round((scrollTop / (scrollHeight - viewport)) * 100)
        : 0;
      const position = atTop ? "top" : atBottom ? "bottom" : `${pct}%`;

      return {
        message: `Scrolled ${direction}. Position: ${position} (${scrollTop}/${scrollHeight})`,
        atTop,
        atBottom
      };
    }
  });
}
