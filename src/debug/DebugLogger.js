import fs from "fs/promises";
import path from "path";

export default class DebugLogger {
  constructor(agent) {
    this.agent = agent;
    this.dir = null;
    this.seq = 0;
    this.writeQueue = Promise.resolve();
    this.dirCreated = false;

    agent.on("agent:started", (data) => {
      this.queueSnapshot("agent_started", data);
    });

    agent.on("plan:created", (data) => {
      this.queueSnapshot("plan_created", data);
    });

    agent.on("step:start", (data) => {
      this.queueSnapshot(`step_${data.stepId}_start`, data);
    });

    agent.on("step:complete", (data) => {
      this.queueSnapshot(`step_${data.stepId}_complete`, data);
    });

    agent.on("tool:result", (data) => {
      this.queueLightweight("tool_result", {
        tool: data.tool,
        result: data.result
      });
    });

    agent.on("agent:complete", (data) => {
      this.queueSnapshot("agent_complete", data);
    });

    agent.on("agent:error", (data) => {
      this.queueSnapshot("agent_error", data);
    });
  }

  getDir() {
    if (!this.dir) {
      const now = new Date();
      const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
      ].join("-") + "_" + [
        String(now.getHours()).padStart(2, "0"),
        String(now.getMinutes()).padStart(2, "0"),
        String(now.getSeconds()).padStart(2, "0")
      ].join("-");
      this.dir = path.join("debug", stamp);
    }
    return this.dir;
  }

  async ensureDir() {
    if (!this.dirCreated) {
      await fs.mkdir(this.getDir(), { recursive: true });
      this.dirCreated = true;
    }
  }

  nextFilename(label) {
    this.seq++;
    const num = String(this.seq).padStart(3, "0");
    return path.join(this.getDir(), `${num}_${label}.json`);
  }

  captureFullSnapshot() {
    const state = this.agent.getState();
    const messages = this.agent.contextManager.getMessages();
    const summary = this.agent.contextManager.summary;
    return { state, messages, summary };
  }

  /**
   * Queue a snapshot write operation
   * @param {string} label - Event label
   * @param {Object} eventData - Event data
   */
  queueSnapshot(label, eventData) {
    const payload = {
      timestamp: new Date().toISOString(),
      event: label,
      eventData,
      snapshot: this.captureFullSnapshot()
    };
    this.queueWrite(label, payload);
  }

  /**
   * Queue a lightweight write operation
   * @param {string} label - Event label
   * @param {Object} eventData - Event data
   */
  queueLightweight(label, eventData) {
    const payload = {
      timestamp: new Date().toISOString(),
      event: label,
      eventData
    };
    this.queueWrite(label, payload);
  }

  /**
   * Queue a write operation using async I/O
   * @param {string} label - File label
   * @param {Object} payload - Data to write
   */
  queueWrite(label, payload) {
    const filename = this.nextFilename(label);
    this.writeQueue = this.writeQueue
      .then(async () => {
        await this.ensureDir();
        await fs.writeFile(filename, JSON.stringify(payload, null, 2));
      })
      .catch((err) => {
        console.error("Debug write failed:", err.message);
      });
  }

  /**
   * Wait for all pending writes to complete
   * @returns {Promise<void>}
   */
  async flush() {
    await this.writeQueue;
  }
}
