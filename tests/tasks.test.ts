import { describe, expect, it } from "vitest";
import { filterTasks, getProgress, moveTask, type Task } from "../lib/tasks";

const sampleTasks: Task[] = [
  { id: "BT-104", title: "Finalize onboarding flow", description: "Review the first-time experience.", status: "in-progress", priority: "High", assignee: "You", dueDate: "2026-12-24", project: "My project", createdAt: "2026-12-16" },
  { id: "BT-103", title: "Audit mobile navigation", description: "Check the mobile layout.", status: "todo", priority: "Medium", assignee: "You", dueDate: "2026-12-27", project: "My project", createdAt: "2026-12-15" },
  { id: "BT-102", title: "Prepare component inventory", description: "Document reusable patterns.", status: "done", priority: "Low", assignee: "You", dueDate: "2026-12-20", project: "My project", createdAt: "2026-12-12" }
];

describe("task helpers", () => {
  it("filters by status and case-insensitive search", () => {
    const result = filterTasks(sampleTasks, "ONBOARDING", "in-progress");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("BT-104");
  });

  it("starts with an empty workspace", async () => {
    const { initialTasks } = await import("../lib/tasks");
    expect(initialTasks).toEqual([]);
  });

  it("returns zero progress for an empty project", () => {
    expect(getProgress([])).toBe(0);
  });

  it("calculates completed percentage", () => {
    expect(getProgress(sampleTasks)).toBe(33);
  });

  it("moves only the selected task", () => {
    const result = moveTask(sampleTasks, "BT-104", "done");
    expect(result.find((task) => task.id === "BT-104")?.status).toBe("done");
    expect(result.find((task) => task.id === "BT-103")?.status).toBe("todo");
  });
});
