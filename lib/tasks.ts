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

const validStatuses: TaskStatus[] = ["todo", "in-progress", "done"];
const validPriorities: Priority[] = ["Low", "Medium", "High"];

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return false;

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

export function isTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const task = value as Record<string, unknown>;
  return (
    typeof task.id === "string" && task.id.length > 0 &&
    typeof task.title === "string" && task.title.trim().length > 0 &&
    typeof task.description === "string" &&
    validStatuses.includes(task.status as TaskStatus) &&
    validPriorities.includes(task.priority as Priority) &&
    typeof task.assignee === "string" &&
    isDateOnly(task.dueDate) &&
    typeof task.project === "string" &&
    typeof task.createdAt === "string" && task.createdAt.trim().length > 0
  );
}

export function isTaskArray(value: unknown): value is Task[] {
  return Array.isArray(value) && value.every(isTask);
}

export function getTodayLocalDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDefaultDueDate(date = new Date()): string {
  const dueDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
  return getTodayLocalDate(dueDate);
}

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
      task.assignee.toLowerCase().includes(normalized) ||
      task.id.toLowerCase().includes(normalized);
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

export function deleteTask(tasks: Task[], taskId: string): Task[] {
  return tasks.filter((task) => task.id !== taskId);
}

export function getOverdueCount(tasks: Task[], today = getTodayLocalDate()): number {
  return tasks.filter((task) => task.status !== "done" && task.dueDate < today).length;
}

export const initialTasks: Task[] = [];
