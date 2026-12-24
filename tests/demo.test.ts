import { describe, expect, it } from "vitest";
import { createDemoData, deleteDemoTask, isDemoData, moveDemoTask, newDemoTask, removeUnchangedExamples, saveDemoTask, type DemoTask } from "../lib/demo";

describe("local workspace", () => {
  it("starts without tasks or invented members", () => {
    const data = createDemoData();
    expect(isDemoData(data)).toBe(true);
    expect(data.tasks).toEqual([]);
    expect(data.workspaces[0].name).toBe("My workspace");
  });

  it("rejects malformed or orphaned saved data", () => {
    const data = createDemoData();
    expect(isDemoData(null)).toBe(false);
    expect(isDemoData({ ...data, version: 2 })).toBe(false);
    expect(isDemoData({ ...data, activeWorkspaceId: "missing" })).toBe(false);
  });

  it("creates unassigned tasks with unique IDs", () => {
    const first = newDemoTask("studio");
    const second = newDemoTask("studio");
    expect(first.id).not.toBe(second.id);
    expect(first.assigneeId).toBe("");
    expect(first.status).toBe("todo");
  });

  it("creates, edits, moves and deletes tasks without changing the original data", () => {
    const initial = createDemoData();
    const task = { ...newDemoTask("studio"), title: "Write project notes" };
    const created = saveDemoTask(initial, task);
    const edited = saveDemoTask(created, { ...task, title: "Review project notes" });
    const moved = moveDemoTask(edited, task.id, "done");
    expect(moved.tasks[0]).toMatchObject({ title: "Review project notes", status: "done" });
    expect(deleteDemoTask(moved, task.id).tasks).toEqual([]);
    expect(initial.tasks).toEqual([]);
    expect(created.tasks[0].title).toBe("Write project notes");
  });

  it("removes old unchanged examples while keeping edited and user-created tasks", () => {
    const tasks: DemoTask[] = [
      { id: "1", workspaceId: "studio", title: "Map onboarding journey", description: "Outline the first-run experience and key user milestones.", status: "todo", priority: "High", assigneeId: "maya", dueDate: "2026-12-26" },
      { id: "2", workspaceId: "studio", title: "Prepare launch checklist", description: "Collect the final tasks for release day.", status: "todo", priority: "Medium", assigneeId: "alex", dueDate: "2026-12-29" },
      { id: "3", workspaceId: "studio", title: "My edited task", description: "", status: "todo", priority: "High", assigneeId: "sam", dueDate: "2026-12-27" }
    ];
    const result = removeUnchangedExamples({ ...createDemoData(), workspaces: [{ id: "studio", name: "Product studio" }], tasks });
    expect(result.tasks).toEqual([tasks[2]]);
    expect(result.workspaces[0].name).toBe("My workspace");
    expect(tasks).toHaveLength(3);
  });
});
