import { getDefaultDueDate, type Priority, type TaskStatus } from "./tasks";

export type DemoWorkspace = { id: string; name: string };
export type DemoTask = {
  id: string; workspaceId: string; title: string; description: string;
  status: TaskStatus; priority: Priority; assigneeId: string; dueDate: string;
};
export type DemoData = { version: 1; workspaces: DemoWorkspace[]; tasks: DemoTask[]; activeWorkspaceId: string };

export function createDemoData(): DemoData {
  return {
    version: 1,
    workspaces: [{ id: "studio", name: "My workspace" }],
    activeWorkspaceId: "studio",
    tasks: []
  };
}

export function isDemoData(value: unknown): value is DemoData {
  if (!value || typeof value !== "object") return false;
  const data = value as DemoData;
  return data.version === 1 && Array.isArray(data.workspaces) && data.workspaces.length > 0
    && data.workspaces.every((w) => w && typeof w.id === "string" && typeof w.name === "string")
    && data.workspaces.some((w) => w.id === data.activeWorkspaceId)
    && Array.isArray(data.tasks) && data.tasks.every((t) => t && typeof t.id === "string"
      && data.workspaces.some((w) => w.id === t.workspaceId)
      && typeof t.title === "string" && typeof t.description === "string" && typeof t.assigneeId === "string"
      && ["todo", "in-progress", "done"].includes(t.status) && ["Low", "Medium", "High"].includes(t.priority)
      && typeof t.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate));
}

// Previous versions shipped with example tasks. Remove only unchanged examples.
const oldExamples = [
  { id: "1", title: "Map onboarding journey", description: "Outline the first-run experience and key user milestones.", status: "todo", priority: "High", assigneeId: "maya", offset: 2 },
  { id: "2", title: "Prepare launch checklist", description: "Collect the final tasks for release day.", status: "todo", priority: "Medium", assigneeId: "alex", offset: 5 },
  { id: "3", title: "Design dashboard components", description: "Create reusable cards, navigation, and empty states.", status: "in-progress", priority: "High", assigneeId: "sam", offset: 3 },
  { id: "4", title: "Build activity feed", description: "Implement the workspace activity timeline.", status: "in-progress", priority: "Medium", assigneeId: "jordan", offset: 6 },
  { id: "5", title: "Define project milestones", description: "Agree on the scope and delivery dates.", status: "done", priority: "Low", assigneeId: "alex", offset: -1 },
  { id: "6", title: "Review brand direction", description: "Share the approved visual direction with the team.", status: "done", priority: "Medium", assigneeId: "maya", offset: -2 }
];

export function removeUnchangedExamples(data: DemoData): DemoData {
  const candidates = data.tasks.flatMap((task) => {
    const example = oldExamples.find((item) => item.id === task.id);
    if (!example || task.workspaceId !== "studio" || task.title !== example.title ||
      task.description !== example.description || task.status !== example.status ||
      task.priority !== example.priority || task.assigneeId !== example.assigneeId) return [];
    const date = new Date(task.dueDate + "T12:00:00Z");
    if (Number.isNaN(date.getTime())) return [];
    date.setUTCDate(date.getUTCDate() - example.offset);
    return [{ id: task.id, base: date.toISOString().slice(0, 10) }];
  });
  const counts = new Map<string, number>();
  candidates.forEach(({ base }) => counts.set(base, (counts.get(base) || 0) + 1));
  const unchanged = new Set(candidates.filter(({ base }) => (counts.get(base) || 0) >= 2).map(({ id }) => id));
  return {
    ...data,
    workspaces: data.workspaces.map((w) => w.id === "studio" && w.name === "Product studio" ? { ...w, name: "My workspace" } : w),
    tasks: data.tasks.filter((task) => !unchanged.has(task.id))
  };
}

export function newDemoTask(workspaceId: string): DemoTask {
  return { id: crypto.randomUUID(), workspaceId, title: "", description: "", status: "todo",
    priority: "Medium", assigneeId: "", dueDate: getDefaultDueDate() };
}

export function saveDemoTask(data: DemoData, task: DemoTask): DemoData {
  const exists = data.tasks.some((item) => item.id === task.id);
  return { ...data, tasks: exists ? data.tasks.map((item) => item.id === task.id ? task : item) : [task, ...data.tasks] };
}

export function moveDemoTask(data: DemoData, id: string, status: TaskStatus): DemoData {
  return { ...data, tasks: data.tasks.map((task) => task.id === id ? { ...task, status } : task) };
}

export function deleteDemoTask(data: DemoData, id: string): DemoData {
  return { ...data, tasks: data.tasks.filter((task) => task.id !== id) };
}
