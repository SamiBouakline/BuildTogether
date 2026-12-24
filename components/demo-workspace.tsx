"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronRight, Columns3, Folder, LayoutGrid, List, ListTodo, Menu, Plus, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { createDemoData, deleteDemoTask, isDemoData, moveDemoTask, newDemoTask, removeUnchangedExamples, saveDemoTask, type DemoData, type DemoTask } from "@/lib/demo";
import { statusLabels, type Priority, type TaskStatus } from "@/lib/tasks";

const storageKey = "buildtogether-demo-v1";
const statuses: TaskStatus[] = ["todo", "in-progress", "done"];
const statusClass: Record<TaskStatus, string> = { todo: "todo", "in-progress": "working", done: "finished" };
const assigneeName = (id: string) => id === "alex" ? "You" : id ? "Previous assignee" : "Unassigned";

function Brand() {
  return <div className="studio-brand"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 9h12v8H5zM19 9h12v8H19zM5 19h12v8H5zM19 19h12v8H19z" fill="currentColor"/><path d="M17 9h2v18h-2zM5 17h26v2H5z" fill="#f5f4ee"/></svg><span>BuildTogether</span></div>;
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} className="studio-dialog" aria-label={title} onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-head"><h2>{title}</h2><button className="studio-icon" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
    {children}
  </dialog>;
}

export default function DemoWorkspace({ onConnect }: { onConnect?: () => void }) {
  const [data, setData] = useState<DemoData>(createDemoData);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [view, setView] = useState<"board" | "list">("board");
  const [scope, setScope] = useState<"overview" | "mine">("overview");
  const [dialog, setDialog] = useState<"task" | "workspace" | "delete" | null>(null);
  const [draft, setDraft] = useState<DemoTask | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let saved: DemoData | null = null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) { const parsed: unknown = JSON.parse(raw); if (isDemoData(parsed)) saved = removeUnchangedExamples(parsed); }
    } catch { /* The workspace remains usable without browser storage. */ }
    setData(saved || createDemoData());
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(data)); }
    catch { setNotice("Browser storage is unavailable. Changes will last for this visit."); }
  }, [data, ready]);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const workspace = data.workspaces.find((item) => item.id === data.activeWorkspaceId) || data.workspaces[0];
  const tasks = useMemo(() => data.tasks.filter((task) => task.workspaceId === workspace.id), [data.tasks, workspace.id]);
  const visible = useMemo(() => tasks.filter((task) =>
    (scope === "overview" || task.assigneeId === "alex") &&
    (priority === "all" || task.priority === priority) &&
    (!query.trim() || [task.title, task.description, assigneeName(task.assigneeId)].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())))
  ), [tasks, scope, priority, query]);
  const completed = tasks.filter((task) => task.status === "done").length;
  const inProgress = tasks.filter((task) => task.status === "in-progress").length;

  function openTask(status: TaskStatus = "todo", task?: DemoTask) {
    setDraft(task ? { ...task } : { ...newDemoTask(workspace.id), status });
    setEditing(Boolean(task)); setDialog("task");
  }
  function saveTask(event: FormEvent) {
    event.preventDefault();
    if (!draft?.title.trim()) return;
    const next = { ...draft, title: draft.title.trim(), description: draft.description.trim() };
    setData((current) => saveDemoTask(current, next));
    setDialog(null); setNotice(editing ? "Task updated" : "Task created");
  }
  function moveTask(id: string, status: TaskStatus) {
    setData((current) => moveDemoTask(current, id, status));
    setNotice("Status updated");
  }
  function createWorkspace(event: FormEvent) {
    event.preventDefault(); if (!name.trim()) return;
    const item = { id: crypto.randomUUID(), name: name.trim() };
    setData((current) => ({ ...current, workspaces: [...current.workspaces, item], activeWorkspaceId: item.id }));
    setName(""); setDialog(null); setScope("overview"); setQuery(""); setPriority("all"); setNotice("Workspace created");
  }
  function selectScope(next: "overview" | "mine") { setScope(next); setMenu(false); setQuery(""); setPriority("all"); }
  function switchWorkspace(id: string) {
    setData((current) => ({ ...current, activeWorkspaceId: id }));
    setMenu(false); setQuery(""); setPriority("all");
  }

  return <div className="studio-shell">
    <header className="studio-mobile"><button className="studio-icon" aria-label="Toggle navigation" onClick={() => setMenu(!menu)}><Menu size={20} /></button><Brand /></header>
    {menu && <button className="studio-overlay" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <aside className={`studio-sidebar ${menu ? "is-open" : ""}`}>
      <Brand />
      <div className="sidebar-rule" />
      <div className="studio-label">Workspace</div>
      <div className="studio-workspace-select"><Folder size={17} /><select aria-label="Select workspace" value={workspace.id} onChange={(event) => switchWorkspace(event.target.value)}>{data.workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={15} /></div>
      <button className="studio-new-workspace" onClick={() => { setName(""); setDialog("workspace"); setMenu(false); }}><Plus size={15} /> New workspace</button>
      <div className="studio-label nav-label">Views</div>
      <nav className="studio-nav" aria-label="Workspace views">
        <button className={scope === "overview" ? "active" : ""} onClick={() => selectScope("overview")}><LayoutGrid size={17} /> Overview</button>
        <button className={scope === "mine" ? "active" : ""} onClick={() => selectScope("mine")}><UserRound size={17} /> My tasks</button>
      </nav>
      <div className="studio-sidebar-bottom">
        {onConnect && <button className="connect-link" onClick={onConnect}>Sign in to collaborate <ArrowRight size={15} /></button>}
        <div className="local-profile"><span className="local-avatar"><UserRound size={17} /></span><div><strong>Local workspace</strong><small>Saved in this browser</small></div></div>
      </div>
    </aside>
    <main className="studio-main">
      <div className="studio-topbar"><div className="studio-crumb"><span>Workspace</span><ChevronRight size={14} /><strong>{scope === "overview" ? "Overview" : "My tasks"}</strong></div><span className="local-indicator"><i /> Local mode</span></div>
      <div className="studio-content">
        <div className="studio-heading"><div><div className="studio-kicker">{scope === "overview" ? "Workspace overview" : "Personal view"}</div><h1>{scope === "overview" ? workspace.name : "My tasks"}</h1><p>{scope === "overview" ? "Your workspace, tasks and progress in one place." : "Tasks assigned to you in this workspace."}</p></div><button className="studio-primary" onClick={() => openTask()}><Plus size={17} /> New task</button></div>
        <section className="studio-summary" aria-label="Workspace summary">
          {[["Total tasks", tasks.length], ["In progress", inProgress], ["Completed", completed]].map(([label, value]) => <div className="summary-item" key={label}><span>{label}</span><strong>{value}</strong></div>)}
          <div className="summary-progress"><div><span>Completion</span><strong>{tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</strong></div><div className="progress-track"><i style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div></div>
        </section>
        <section className="studio-board-section">
          <div className="studio-board-heading"><div><h2>{scope === "mine" ? "Assigned to you" : "Task board"}</h2><p>{visible.length} {visible.length === 1 ? "task" : "tasks"}{query || priority !== "all" ? " matching filters" : " in this view"}</p></div>
            <div className="studio-tools"><label className="studio-search"><Search size={16} /><input aria-label="Search tasks" placeholder="Search tasks" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
              <label className="studio-filter"><SlidersHorizontal size={15} /><select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value as Priority | "all")}><option value="all">Priority</option><option>High</option><option>Medium</option><option>Low</option></select></label>
              <div className="studio-view-toggle"><button aria-label="Board view" aria-pressed={view === "board"} className={view === "board" ? "selected" : ""} onClick={() => setView("board")}><Columns3 size={16} /></button><button aria-label="List view" aria-pressed={view === "list"} className={view === "list" ? "selected" : ""} onClick={() => setView("list")}><List size={17} /></button></div>
            </div>
          </div>
          {visible.length === 0 && (query.trim() || priority !== "all" || scope === "mine") ? <div className="studio-list studio-list-empty"><p>{scope === "mine" && !query && priority === "all" ? "No tasks assigned to you yet." : "No tasks match this view."}</p>{(query || priority !== "all") && <button className="studio-secondary" onClick={() => { setQuery(""); setPriority("all"); }}>Clear filters</button>}</div> : view === "board" && tasks.length === 0 && scope === "overview" ? <div className="studio-empty-board">
            <div className="empty-board-heads">{statuses.map((status) => <div className="studio-column-head" key={status}><span className={`studio-dot ${statusClass[status]}`} /><h3>{statusLabels[status]}</h3><span className="studio-count">0</span><button className="studio-icon column-add" aria-label={`Add ${statusLabels[status]} task`} onClick={() => openTask(status)}><Plus size={16} /></button></div>)}</div>
            <div className="empty-board-content"><span className="empty-board-icon"><ListTodo size={22} strokeWidth={1.6} /></span><div><h3>No tasks yet</h3><p>Add your first task to start tracking work.</p><button onClick={() => openTask()}><Plus size={14} /> Create task</button></div></div>
          </div> : view === "board" ? <div className="studio-board">{statuses.map((status) => {
            const items = visible.filter((task) => task.status === status);
            return <div className="studio-column" key={status}><div className="studio-column-head"><span className={`studio-dot ${statusClass[status]}`} /><h3>{statusLabels[status]}</h3><span className="studio-count">{items.length}</span><button className="studio-icon column-add" aria-label={`Add ${statusLabels[status]} task`} onClick={() => openTask(status)}><Plus size={16} /></button></div>
              <div className="studio-column-body">{items.map((task) => <TaskCard key={task.id} task={task} onEdit={() => openTask(status, task)} onMove={(next) => moveTask(task.id, next)} />)}
                {!items.length && <div className="column-empty"><span>No tasks yet</span><button onClick={() => openTask(status)}><Plus size={14} /> Add task</button></div>}
              </div></div>;
          })}</div> : <div className="studio-list">{visible.length ? visible.map((task) => <div className="studio-list-row" key={task.id}><button onClick={() => openTask(task.status, task)}>{task.title}</button><span>{task.priority}</span><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => moveTask(task.id, event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></div>) : <p className="studio-list-empty">No tasks in this view. Create a task to get started.</p>}</div>}
        </section>
      </div>
    </main>
    {notice && <div className="studio-toast" role="status"><Check size={15} />{notice}</div>}
    {dialog === "task" && draft && <Dialog title={editing ? "Edit task" : "Create task"} onClose={() => setDialog(null)}><form className="studio-form" onSubmit={saveTask}>
      <label>Task name<input autoFocus required maxLength={90} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Task name" /></label>
      <label>Description<textarea maxLength={300} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Optional details" /></label>
      <div className="studio-form-grid"><label>Assignee<select value={draft.assigneeId} onChange={(event) => setDraft({ ...draft, assigneeId: event.target.value })}><option value="">Unassigned</option><option value="alex">You</option>{draft.assigneeId && draft.assigneeId !== "alex" && <option value={draft.assigneeId}>Previous assignee</option>}</select></label>
      <label>Priority<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as Priority })}><option>Low</option><option>Medium</option><option>High</option></select></label>
      <label>Due date<input required type="date" value={draft.dueDate} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} /></label>
      <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as TaskStatus })}>{statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label></div>
      <div className="studio-actions">{editing && <button type="button" className="studio-delete" onClick={() => setDialog("delete")}>Delete</button>}<button type="button" className="studio-secondary" onClick={() => setDialog(null)}>Cancel</button><button className="studio-primary" type="submit">{editing ? "Save changes" : "Create task"}</button></div>
    </form></Dialog>}
    {dialog === "delete" && draft && <Dialog title="Delete task?" onClose={() => setDialog("task")}><p className="studio-dialog-copy">“{draft.title}” will be removed from this workspace.</p><div className="studio-actions"><button className="studio-secondary" onClick={() => setDialog("task")}>Cancel</button><button className="studio-delete" onClick={() => { setData((current) => deleteDemoTask(current, draft.id)); setDialog(null); setNotice("Task deleted"); }}>Delete task</button></div></Dialog>}
    {dialog === "workspace" && <Dialog title="Create workspace" onClose={() => setDialog(null)}><form className="studio-form" onSubmit={createWorkspace}><label>Workspace name<input autoFocus required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Workspace name" /></label><div className="studio-actions"><button type="button" className="studio-secondary" onClick={() => setDialog(null)}>Cancel</button><button className="studio-primary" type="submit">Create workspace</button></div></form></Dialog>}
  </div>;
}

function TaskCard({ task, onEdit, onMove }: { task: DemoTask; onEdit: () => void; onMove: (status: TaskStatus) => void }) {
  return <article className="studio-task"><button className="studio-task-title" onClick={onEdit}>{task.title}</button>{task.description && <p>{task.description}</p>}
    <div className="studio-task-meta"><span className={`task-priority ${task.priority.toLowerCase()}`}>{task.priority}</span><span>{assigneeName(task.assigneeId)}</span></div>
    <div className="studio-task-date"><CalendarDays size={13} />{new Date(task.dueDate + "T12:00:00").toLocaleDateString("en", { month: "short", day: "numeric" })}</div>
    <select aria-label={`Move ${task.title}`} value={task.status} onChange={(event) => onMove(event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select>
  </article>;
}
