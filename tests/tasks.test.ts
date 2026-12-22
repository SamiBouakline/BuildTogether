import { describe, expect, it } from "vitest";
import { filterTasks, getProgress, initialTasks, moveTask } from "../lib/tasks";

describe("task helpers", () => {
  it("filters by status and case-insensitive search", () => {
    const result = filterTasks(initialTasks, "ONBOARDING", "in-progress");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("BT-104");
  });

  it("returns zero progress for an empty project", () => {
    expect(getProgress([])).toBe(0);
  });

  it("calculates completed percentage", () => {
    expect(getProgress(initialTasks)).toBe(33);
  });

  it("moves only the selected task", () => {
    const result = moveTask(initialTasks, "BT-104", "done");
    expect(result.find((task) => task.id === "BT-104")?.status).toBe("done");
    expect(result.find((task) => task.id === "BT-103")?.status).toBe("todo");
  });
});
