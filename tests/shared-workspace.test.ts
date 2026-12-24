import { describe, expect, it } from "vitest";
import { mapSharedTask, type DbTask } from "../lib/shared-workspace";

const row: DbTask = {
  id: "task-1", workspace_id: "workspace-1", title: "Review draft", description: "Read the draft",
  status: "in-progress", priority: "High", assignee_id: "member-1",
  due_date: "2026-12-30", created_at: "2026-12-24T10:00:00Z"
};

describe("shared task mapping", () => {
  it("preserves workspace, assignment, dates and status from the database", () => {
    expect(mapSharedTask(row, new Map([["member-1", "Alex"]]))).toEqual({
      id: "task-1", project: "workspace-1", title: "Review draft", description: "Read the draft",
      status: "in-progress", priority: "High", assignee: "Alex", assigneeId: "member-1",
      dueDate: "2026-12-30", createdAt: "2026-12-24T10:00:00Z"
    });
  });

  it("handles unassigned tasks and missing member names", () => {
    expect(mapSharedTask({ ...row, assignee_id: null }, new Map()).assignee).toBe("Unassigned");
    expect(mapSharedTask(row, new Map()).assignee).toBe("Member");
    expect(mapSharedTask(row, new Map()).assigneeId).toBe("member-1");
  });

  it("reflects changes received from another workspace member", () => {
    const updated = { ...row, status: "done" as const, assignee_id: null };
    expect(mapSharedTask(updated, new Map())).toMatchObject({ status: "done", assignee: "Unassigned" });
    expect(row.status).toBe("in-progress");
  });
});
