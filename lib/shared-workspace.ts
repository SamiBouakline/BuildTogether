import type { Priority, Task, TaskStatus } from "./tasks";

export type DbTask = {
  id: string; workspace_id: string; title: string; description: string; status: TaskStatus;
  priority: Priority; assignee_id: string | null; due_date: string; created_at: string;
};

export type SharedTask = Task & { assigneeId: string | null };

export function mapSharedTask(row: DbTask, names: ReadonlyMap<string, string>): SharedTask {
  return {
    id: row.id, title: row.title, description: row.description, status: row.status,
    priority: row.priority, assignee: row.assignee_id ? names.get(row.assignee_id) || "Member" : "Unassigned",
    assigneeId: row.assignee_id, dueDate: row.due_date, project: row.workspace_id, createdAt: row.created_at
  };
}
