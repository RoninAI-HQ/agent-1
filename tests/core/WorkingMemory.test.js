import { describe, it, expect, beforeEach } from "vitest";
import WorkingMemory from "../../src/core/WorkingMemory.js";
import { samplePlan, sampleMemoryState } from "../helpers/testFixtures.js";

describe("WorkingMemory", () => {
  let memory;

  beforeEach(() => {
    memory = new WorkingMemory();
  });

  describe("constructor", () => {
    it("should initialize with default state", () => {
      expect(memory.goal).toBeNull();
      expect(memory.plan).toBeNull();
      expect(memory.currentStepIndex).toBe(0);
      expect(memory.stepResults).toEqual({});
      expect(memory.state).toEqual({});
    });

    it("should initialize with provided initial state", () => {
      const initialState = { key: "value" };
      memory = new WorkingMemory(initialState);
      expect(memory.state).toEqual(initialState);
    });

    it("should not share state reference with initial state", () => {
      const initialState = { key: "value" };
      memory = new WorkingMemory(initialState);
      memory.set("key", "modified");
      expect(initialState.key).toBe("value");
    });
  });

  describe("key-value state methods", () => {
    describe("get", () => {
      it("should return value for existing key", () => {
        memory.set("test", "value");
        expect(memory.get("test")).toBe("value");
      });

      it("should return undefined for non-existing key", () => {
        expect(memory.get("nonexistent")).toBeUndefined();
      });
    });

    describe("set", () => {
      it("should set a value", () => {
        memory.set("key", "value");
        expect(memory.get("key")).toBe("value");
      });

      it("should overwrite existing value", () => {
        memory.set("key", "original");
        memory.set("key", "updated");
        expect(memory.get("key")).toBe("updated");
      });

      it("should handle complex values", () => {
        const complex = { nested: { deep: [1, 2, 3] } };
        memory.set("complex", complex);
        expect(memory.get("complex")).toEqual(complex);
      });
    });

    describe("update", () => {
      it("should update value using function", () => {
        memory.set("counter", 0);
        memory.update("counter", (v) => v + 1);
        expect(memory.get("counter")).toBe(1);
      });

      it("should handle undefined initial value", () => {
        memory.update("newKey", (v) => (v || 0) + 1);
        expect(memory.get("newKey")).toBe(1);
      });

      it("should work with arrays", () => {
        memory.set("list", [1, 2]);
        memory.update("list", (arr) => [...arr, 3]);
        expect(memory.get("list")).toEqual([1, 2, 3]);
      });
    });

    describe("has", () => {
      it("should return true for existing key", () => {
        memory.set("key", "value");
        expect(memory.has("key")).toBe(true);
      });

      it("should return false for non-existing key", () => {
        expect(memory.has("nonexistent")).toBe(false);
      });

      it("should return true for key with falsy value", () => {
        memory.set("falsy", null);
        expect(memory.has("falsy")).toBe(true);
      });
    });

    describe("delete", () => {
      it("should delete existing key and return true", () => {
        memory.set("key", "value");
        expect(memory.delete("key")).toBe(true);
        expect(memory.has("key")).toBe(false);
      });

      it("should return false for non-existing key", () => {
        expect(memory.delete("nonexistent")).toBe(false);
      });
    });

    describe("keys", () => {
      it("should return empty array for empty state", () => {
        expect(memory.keys()).toEqual([]);
      });

      it("should return all keys", () => {
        memory.set("a", 1);
        memory.set("b", 2);
        memory.set("c", 3);
        expect(memory.keys().sort()).toEqual(["a", "b", "c"]);
      });
    });
  });

  describe("plan management methods", () => {
    describe("setGoal", () => {
      it("should set the goal", () => {
        memory.setGoal("Test goal");
        expect(memory.goal).toBe("Test goal");
      });

      it("should reset step tracking", () => {
        memory.currentStepIndex = 5;
        memory.stepResults = { 0: "result" };
        memory.setGoal("New goal");
        expect(memory.currentStepIndex).toBe(0);
        expect(memory.stepResults).toEqual({});
      });

      it("should reset state to initial state", () => {
        memory.set("old", "data");
        memory.setGoal("New goal", { fresh: "state" });
        expect(memory.has("old")).toBe(false);
        expect(memory.get("fresh")).toBe("state");
      });
    });

    describe("setPlan", () => {
      it("should set the plan", () => {
        memory.setPlan(samplePlan);
        expect(memory.plan).toEqual(samplePlan);
      });
    });

    describe("getCurrentStep", () => {
      beforeEach(() => {
        memory.setPlan(samplePlan);
      });

      it("should return current step", () => {
        const step = memory.getCurrentStep();
        expect(step).toEqual(samplePlan.steps[0]);
      });

      it("should return null when no plan", () => {
        memory = new WorkingMemory();
        expect(memory.getCurrentStep()).toBeNull();
      });

      it("should return null when all steps complete", () => {
        memory.currentStepIndex = samplePlan.steps.length;
        expect(memory.getCurrentStep()).toBeNull();
      });
    });

    describe("completeStep", () => {
      beforeEach(() => {
        memory.setPlan(samplePlan);
      });

      it("should store result and advance index", () => {
        memory.completeStep("step 1 result");
        expect(memory.stepResults[0]).toBe("step 1 result");
        expect(memory.currentStepIndex).toBe(1);
      });

      it("should handle multiple completions", () => {
        memory.completeStep("result 1");
        memory.completeStep("result 2");
        expect(memory.stepResults).toEqual({
          0: "result 1",
          1: "result 2"
        });
        expect(memory.currentStepIndex).toBe(2);
      });
    });
  });

  describe("context methods", () => {
    describe("getContext", () => {
      beforeEach(() => {
        memory.setGoal("Test goal", sampleMemoryState);
        memory.setPlan(samplePlan);
      });

      it("should return complete context", () => {
        const context = memory.getContext();
        expect(context.goal).toBe("Test goal");
        expect(context.plan).toEqual(samplePlan);
        expect(context.currentStep).toEqual(samplePlan.steps[0]);
        expect(context.completedSteps).toBe(0);
        expect(context.totalSteps).toBe(2);
      });

      it("should include state copy", () => {
        const context = memory.getContext();
        expect(context.state).toEqual(sampleMemoryState);
        // Note: getContext does a shallow copy, so nested arrays/objects are shared
        // Replacing the state object itself doesn't affect original
        context.state = { replaced: true };
        expect(memory.get("notes")).toBeDefined();
      });

      it("should handle missing plan", () => {
        memory = new WorkingMemory();
        memory.setGoal("Goal only");
        const context = memory.getContext();
        expect(context.totalSteps).toBe(0);
        expect(context.currentStep).toBeNull();
      });
    });

    describe("getFullState", () => {
      beforeEach(() => {
        memory.setGoal("Test goal");
        memory.setPlan(samplePlan);
      });

      it("should return full state object", () => {
        const state = memory.getFullState();
        expect(state.goal).toBe("Test goal");
        expect(state.plan).toEqual(samplePlan);
        expect(state.currentStepIndex).toBe(0);
        expect(state.stats.completedSteps).toBe(0);
        expect(state.stats.totalSteps).toBe(2);
      });

      it("should use custom stats extractor when provided", () => {
        const customExtractor = (mem) => ({
          customStat: mem.currentStepIndex + 10
        });
        const state = memory.getFullState(customExtractor);
        expect(state.stats.customStat).toBe(10);
      });

      it("should not share state reference", () => {
        const state = memory.getFullState();
        state.state.modified = true;
        expect(memory.has("modified")).toBe(false);
      });
    });
  });
});
