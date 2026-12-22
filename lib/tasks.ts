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

export const initialTasks: Task[] = [];