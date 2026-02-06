/**
 * Mock Browser Session for testing
 *
 * Simulates browser interactions for unit testing without launching a real browser.
 */

/**
 * Create a mock page object
 * @param {Object} options - Configuration options
 * @returns {Object} Mock page object
 */
export function createMockPage(options = {}) {
  const state = {
    url: options.url || "about:blank",
    content: options.content || "<html><body></body></html>",
    title: options.title || "Mock Page",
    scrollY: 0,
    scrollHeight: 1000,
    viewportHeight: 800
  };

  const calls = [];

  return {
    /**
     * Navigate to URL
     * @param {string} url - Target URL
     * @param {Object} options - Navigation options
     */
    async goto(url, opts = {}) {
      calls.push({ method: "goto", args: [url, opts] });
      state.url = url;
    },

    /**
     * Get current URL
     * @returns {string} Current URL
     */
    url() {
      return state.url;
    },

    /**
     * Get page title
     * @returns {Promise<string>} Page title
     */
    async title() {
      return state.title;
    },

    /**
     * Click on element
     * @param {string} selector - CSS selector
     */
    async click(selector) {
      calls.push({ method: "click", args: [selector] });
    },

    /**
     * Type text into element
     * @param {string} selector - CSS selector
     * @param {string} text - Text to type
     */
    async type(selector, text) {
      calls.push({ method: "type", args: [selector, text] });
    },

    /**
     * Evaluate JavaScript in page context
     * @param {Function|string} fn - Function to evaluate
     * @returns {Promise<*>} Evaluation result
     */
    async evaluate(fn, ...args) {
      calls.push({ method: "evaluate", args: [fn.toString(), ...args] });

      // Return mock data for common evaluations
      if (fn.toString().includes("scrollY")) {
        return {
          scrollY: state.scrollY,
          scrollHeight: state.scrollHeight,
          viewportHeight: state.viewportHeight
        };
      }
      return options.evaluateResult || null;
    },

    /**
     * Wait for selector
     * @param {string} selector - CSS selector
     * @param {Object} options - Wait options
     */
    async waitForSelector(selector, opts = {}) {
      calls.push({ method: "waitForSelector", args: [selector, opts] });
    },

    /**
     * Wait for navigation
     * @param {Object} options - Wait options
     */
    async waitForNavigation(opts = {}) {
      calls.push({ method: "waitForNavigation", args: [opts] });
    },

    /**
     * Go back in history
     */
    async goBack() {
      calls.push({ method: "goBack", args: [] });
    },

    /**
     * Select option from dropdown
     * @param {string} selector - CSS selector
     * @param {string} value - Option value
     */
    async select(selector, value) {
      calls.push({ method: "select", args: [selector, value] });
      return [value];
    },

    /**
     * Get call history
     * @returns {Array} Array of method calls
     */
    getCalls() {
      return calls;
    },

    /**
     * Set page state
     * @param {Object} newState - State to merge
     */
    setState(newState) {
      Object.assign(state, newState);
    },

    /**
     * Get current state
     * @returns {Object} Current state
     */
    getState() {
      return { ...state };
    }
  };
}

/**
 * Create a mock browser session
 * @param {Object} options - Configuration options
 * @returns {Object} Mock browser session
 */
export function createMockBrowserSession(options = {}) {
  const mockPage = options.page || createMockPage(options);
  let isOpen = false;

  return {
    /**
     * Get the current page
     * @returns {Promise<Object>} Mock page object
     */
    async getPage() {
      if (!isOpen) {
        isOpen = true;
      }
      return mockPage;
    },

    /**
     * Close the browser session
     */
    async close() {
      isOpen = false;
    },

    /**
     * Check if session is open
     * @returns {boolean} Open state
     */
    isOpen() {
      return isOpen;
    },

    /**
     * Get the mock page for assertions
     * @returns {Object} Mock page object
     */
    getMockPage() {
      return mockPage;
    }
  };
}

export default {
  createMockPage,
  createMockBrowserSession
};
