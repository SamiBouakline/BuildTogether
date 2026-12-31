import { describe, expect, it } from "vitest";
import {
  deleteTask, filterTasks, getDefaultDueDate, getOverdueCount, getProgress,
  getTodayLocalDate, initialTasks, isTaskArray, moveTask, type Task
} from "../lib/tasks";

const sampleTasks: Task[] = [
  { id: "BT-104", title: "Finalize onboarding flow", description: "Review the first-time experience.", status: "in-progress", priority: "High", assignee: "You", dueDate: "2026-12-24", project: "My project", createdAt: "2026-12-16" },
  { id: "BT-103", title: "Audit mobile navigation", description: "Check the mobile layout.", status: "todo", priority: "Medium", assignee: "You", dueDate: "2026-12-27", project: "My project", createdAt: "2026-12-15" },
  { id: "BT-102", title: "Prepare component inventory", description: "Document reusable patterns.", status: "done", priority: "Low", assignee: "You", dueDate: "2026-12-20", project: "My project", createdAt: "2026-12-12" }
];

describe("task helpers", () => {
  it("starts with an empty workspace", () => expect(initialTasks).toEqual([]));

  it("filters by status and case-insensitive search", () => {
    const result = filterTasks(sampleTasks, "ONBOARDING", "in-progress");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("BT-104");
  });

  it("searches task IDs and combines priority filters", () => {
    expect(filterTasks(sampleTasks, "bt-103")[0].title).toBe("Audit mobile navigation");
    expect(filterTasks(sampleTasks, "", "all", "High")).toHaveLength(1);
    expect(filterTasks(sampleTasks, "mobile", "todo", "Medium")).toHaveLength(1);
    expect(filterTasks(sampleTasks, "mobile", "done", "Medium")).toHaveLength(0);
  });

  it("returns zero progress for an empty project and rounds completed progress", () => {
    expect(getProgress([])).toBe(0);
    expect(getProgress(sampleTasks)).toBe(33);
  });

  it("moves only the selected task without mutating the original", () => {
    const result = moveTask(sampleTasks, "BT-104", "done");
    expect(result.find((task) => task.id === "BT-104")?.status).toBe("done");
    expect(result.find((task) => task.id === "BT-103")?.status).toBe("todo");
    expect(sampleTasks[0].status).toBe("in-progress");
  });

  it("deletes only the selected task", () => {
    const result = deleteTask(sampleTasks, "BT-103");
    expect(result.map((task) => task.id)).toEqual(["BT-104", "BT-102"]);
    expect(sampleTasks).toHaveLength(3);
  });

  it("counts overdue open tasks but excludes completed tasks and tasks due today", () => {
    expect(getOverdueCount(sampleTasks, "2026-12-24")).toBe(0);
    expect(getOverdueCount(sampleTasks, "2026-12-25")).toBe(1);
  });

  it("formats local dates and defaults due dates seven calendar days ahead", () => {
    expect(getTodayLocalDate(new Date(2026, 11, 24))).toBe("2026-12-24");
    expect(getDefaultDueDate(new Date(2026, 11, 28))).toBe("2027-01-04");
  });

  it("rejects impossible calendar dates but accepts leap days", () => {
    expect(isTaskArray([{ ...sampleTasks[0], dueDate: "2024-02-29" }])).toBe(true);
    expect(isTaskArray([{ ...sampleTasks[0], dueDate: "2026-02-29" }])).toBe(false);
    expect(isTaskArray([{ ...sampleTasks[0], dueDate: "2026-02-31" }])).toBe(false);
    expect(isTaskArray([{ ...sampleTasks[0], dueDate: "2026-13-01" }])).toBe(false);
    expect(isTaskArray([{ ...sampleTasks[0], createdAt: " " }])).toBe(false);
  });

  it("validates stored task data before using it", () => {
    expect(isTaskArray(sampleTasks)).toBe(true);
    expect(isTaskArray([{ ...sampleTasks[0], status: "blocked" }])).toBe(false);
    expect(isTaskArray([{ ...sampleTasks[0], dueDate: "tomorrow" }])).toBe(false);
    expect(isTaskArray({})).toBe(false);
  });
});
