export type TaskStatus = "todo" | "in-progress" | "done";
export type Priority = "Low" | "Medium" | "High";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee: string;
  dueDate: string;
  project: string;
  createdAt: string;
};

export const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done"
};

export function filterTasks(
  tasks: Task[],
  query: string,
  status: TaskStatus | "all" = "all",
  priority: Priority | "all" = "all"
): Task[] {
  const normalized = query.trim().toLowerCase();
  return tasks.filter((task) => {
    const matchesQuery =
      !normalized ||
      task.title.toLowerCase().includes(normalized) ||
      task.description.toLowerCase().includes(normalized) ||
      task.assignee.toLowerCase().includes(normalized);
    const matchesStatus = status === "all" || task.status === status;
    const matchesPriority = priority === "all" || task.priority === priority;
    return matchesQuery && matchesStatus && matchesPriority;
  });
}

export function getProgress(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100);
}

export function moveTask(tasks: Task[], taskId: string, status: TaskStatus): Task[] {
  return tasks.map((task) => (task.id === taskId ? { ...task, status } : task));
}

export const initialTasks: Task[] = [
  { id: "BT-104", title: "Finalize onboarding flow", description: "Review the first-time workspace experience and tighten the empty states.", status: "in-progress", priority: "High", assignee: "Maya Chen", dueDate: "2026-12-24", project: "Website redesign", createdAt: "2026-12-16" },
  { id: "BT-103", title: "Audit mobile navigation", description: "Check the sidebar and project switcher at tablet and phone widths.", status: "todo", priority: "Medium", assignee: "Jordan Lee", dueDate: "2026-12-27", project: "Website redesign", createdAt: "2026-12-15" },
  { id: "BT-102", title: "Prepare component inventory", description: "Document reusable buttons, inputs, dialogs, and table patterns.", status: "done", priority: "Low", assignee: "Alex Morgan", dueDate: "2026-12-20", project: "Website redesign", createdAt: "2026-12-12" },
  { id: "BT-101", title: "Set up project foundations", description: "Agree on conventions, tooling, and the initial folder structure.", status: "done", priority: "High", assignee: "You", dueDate: "2026-12-19", project: "Website redesign", createdAt: "2026-12-10" },
  { id: "BT-100", title: "Collect stakeholder feedback", description: "Group early feedback into clear themes and follow-up actions.", status: "todo", priority: "Medium", assignee: "Maya Chen", dueDate: "2026-12-29", project: "Website redesign", createdAt: "2026-12-09" },
  { id: "BT-099", title: "Write release checklist", description: "Create a short checklist for the next internal release.", status: "in-progress", priority: "Low", assignee: "You", dueDate: "2026-12-26", project: "Website redesign", createdAt: "2026-12-08" }
];