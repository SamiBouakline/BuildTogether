"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDown, ArrowUp, Bell, CalendarDays, Check, CheckCheck, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Command, Ellipsis, Filter, FolderKanban,
  LayoutDashboard, List, LogOut, Menu, Plus, Search, Settings2, SlidersHorizontal,
  Sparkles, Users, X
} from "lucide-react";
import { filterTasks, getProgress, initialTasks, moveTask, statusLabels, type Priority, type Task, type TaskStatus } from "@/lib/tasks";

const people = ["You", "Maya Chen", "Jordan Lee", "Alex Morgan"];
const columns: TaskStatus[] = ["todo", "in-progress", "done"];
const today = "2026-12-22";

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const initials = name === "You" ? "YO" : name.split(" ").map((part) => part[0]).join("").slice(0, 2);
  const colors: Record<string, string> = { "You": "bg-slate-200 text-slate-700", "Maya Chen": "bg-rose-100 text-rose-700", "Jordan Lee": "bg-sky-100 text-sky-700", "Alex Morgan": "bg-amber-100 text-amber-800" };
  return <span title={name} className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${small ? "h-6 w-6 text-[9px]" : "h-8 w-8 text-[10px]"} ${colors[name] || "bg-indigo-100 text-indigo-700"}`}>{initials}</span>;
}

function Badge({ priority }: { priority: Priority }) {
  const style = priority === "High" ? "bg-rose-50 text-rose-700" : priority === "Medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return <span className={`rounded-md px-2 py-1 text-[11px] font-medium ${style}`}>{priority}</span>;
}

function TaskCard({ task, onEdit, onMove }: { task: Task; onEdit: (task: Task) => void; onMove: (task: Task, status: TaskStatus) => void }) {
  return (
    <article className="group rounded-lg border border-line bg-white p-3.5 shadow-[0_1px_2px_rgba(20,30,50,.03)] transition hover:border-slate-300 hover:shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <button onClick={() => onEdit(task)} className="text-left text-[13px] font-semibold leading-5 text-ink hover:text-accent">{task.title}</button>
        <button aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)} className="rounded p-1 text-slate-400 opacity-0 transition hover:bg-slate-100 group-hover:opacity-100 focus:opacity-100"><Ellipsis size={16} /></button>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{task.description}</p>
      <div className="mt-3 flex items-center justify-between">
        <Badge priority={task.priority} />
        <div className="flex items-center gap-1.5 text-[11px] text-muted"><CalendarDays size={12} />{new Date(task.dueDate + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-center gap-2"><Avatar name={task.assignee} small /><span className="text-[11px] text-slate-600">{task.assignee}</span></div>
        <select aria-label={`Move ${task.title}`} value={task.status} onChange={(event) => onMove(task, event.target.value as TaskStatus)} className="max-w-[112px] rounded-md border-0 bg-slate-50 px-2 py-1 text-[10px] text-slate-600 focus:ring-1 focus:ring-accent">
          {columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </div>
    </article>
  );
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [view, setView] = useState<"board" | "list">("board");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ title: "", description: "", assignee: "You", priority: "Medium" as Priority, dueDate: "2026-12-29", status: "todo" as TaskStatus });

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("buildtogether.tasks.v1");
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) setTasks(parsed as Task[]);
      }
    } catch {
      setNotice("Saved workspace data could not be read. Your sample tasks are shown.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) {
      try { window.localStorage.setItem("buildtogether.tasks.v1", JSON.stringify(tasks)); }
      catch { setNotice("Browser storage is full. Your latest changes may not persist."); }
    }
  }, [tasks, ready]);

  const filtered = useMemo(() => filterTasks(tasks, query, statusFilter, priorityFilter), [tasks, query, statusFilter, priorityFilter]);
  const progress = getProgress(tasks);
  const completed = tasks.filter((task) => task.status === "done").length;
  const overdue = tasks.filter((task) => task.status !== "done" && task.dueDate < today).length;

  function openNew() {
    setEditing(null);
    setForm({ title: "", description: "", assignee: "You", priority: "Medium", dueDate: "2026-12-29", status: "todo" });
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setForm({ title: task.title, description: task.description, assignee: task.assignee, priority: task.priority, dueDate: task.dueDate, status: task.status });
    setModalOpen(true);
  }

  function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) return;
    if (editing) {
      setTasks((current) => current.map((task) => task.id === editing.id ? { ...task, ...form, title } : task));
      setNotice("Task updated.");
    } else {
      const nextNumber = Math.max(104, ...tasks.map((task) => Number(task.id.replace("BT-", "")) || 0)) + 1;
      const newTask: Task = { ...form, title, id: `BT-${nextNumber}`, project: "Website redesign", createdAt: new Date().toISOString().slice(0, 10) };
      setTasks((current) => [newTask, ...current]);
      setNotice("Task created.");
    }
    setModalOpen(false);
  }

  function changeStatus(task: Task, status: TaskStatus) {
    setTasks((current) => moveTask(current, task.id, status));
    setNotice(`Moved “${task.title}” to ${statusLabels[status].toLowerCase()}.`);
  }

  return (
    <div className="min-h-screen bg-canvas">
      <div className="flex min-h-screen">
        {mobileNav && <button aria-label="Close navigation" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-slate-950/30 md:hidden" />}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-white transition-transform md:static md:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex h-[68px] items-center gap-3 border-b border-line px-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white"><Command size={17} /></div>
            <span className="text-[15px] font-semibold tracking-tight">BuildTogether</span>
            <button onClick={() => setMobileNav(false)} className="ml-auto text-slate-400 md:hidden" aria-label="Close menu"><X size={18} /></button>
          </div>
          <div className="px-3 pt-5">
            <button className="flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-left hover:bg-slate-50">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-accent"><FolderKanban size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">Studio workspace</span><span className="mt-0.5 block text-[10px] text-muted">Free plan</span></span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>
          </div>
          <nav className="mt-6 px-3">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Workspace</p>
            <button className="flex w-full items-center gap-3 rounded-md bg-indigo-50 px-3 py-2.5 text-left text-xs font-semibold text-accent"><LayoutDashboard size={16} />Overview</button>
            <button onClick={() => { setView("board"); setMobileNav(false); }} className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-600 hover:bg-slate-50"><FolderKanban size={16} />Projects<span className="ml-auto text-[10px] text-slate-400">1</span></button>
            <button onClick={() => { setView("list"); setMobileNav(false); }} className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-xs text-slate-600 hover:bg-slate-50"><List size={16} />My tasks<span className="ml-auto text-[10px] text-slate-400">{tasks.filter((task) => task.assignee === "You" && task.status !== "done").length}</span></button>
          </nav>
          <div className="mt-7 px-3">
            <div className="flex items-center justify-between px-3 pb-2"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Your projects</p><button onClick={openNew} aria-label="Add task" className="rounded p-1 text-slate-400 hover:bg-slate-100"><Plus size={14} /></button></div>
            <button className="flex w-full items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700"><span className="h-2 w-2 rounded-full bg-indigo-500" />Website redesign<span className="ml-auto text-[10px] text-slate-400">6</span></button>
          </div>
          <div className="mt-auto border-t border-line p-3">
            <button className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-50"><Settings2 size={16} />Settings</button>
            <button className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-50"><CircleHelp size={16} />Help & feedback</button>
            <div className="mt-3 flex items-center gap-2 border-t border-line px-2 pt-3"><Avatar name="You" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Sami Bouakline</p><p className="mt-0.5 text-[10px] text-muted">Personal workspace</p></div><Ellipsis size={17} className="text-slate-400" /></div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex h-[68px] items-center justify-between border-b border-line bg-white px-5 md:px-8">
            <div className="flex items-center gap-3"><button aria-label="Open navigation" onClick={() => setMobileNav(true)} className="text-slate-500 md:hidden"><Menu size={19} /></button><span className="text-xs text-muted">Workspace</span><ChevronRight size={13} className="text-slate-300" /><span className="text-xs font-semibold">Overview</span></div>
            <div className="flex items-center gap-2"><button className="hidden items-center gap-2 rounded-md border border-line px-3 py-2 text-[11px] text-slate-500 hover:bg-slate-50 sm:flex"><Search size={13} />Search<span className="ml-4 rounded border border-line px-1 py-0.5 text-[9px]">⌘ K</span></button><button aria-label="Notifications" className="relative rounded-md p-2 text-slate-500 hover:bg-slate-50"><Bell size={17} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" /></button><Avatar name="You" /></div>
          </header>

          <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="text-xs font-medium text-muted">Tuesday, December 22, 2026</p><h1 className="mt-2 text-[25px] font-semibold tracking-tight text-ink">Good morning, Sami</h1><p className="mt-1.5 text-sm text-muted">Here’s what’s happening across your workspace.</p></div>
              <button onClick={openNew} className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-md bg-ink px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-700 sm:self-auto"><Plus size={15} />New task</button>
            </div>

            <section className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">Total tasks</span><span className="rounded-md bg-slate-50 p-2 text-slate-500"><CheckCheck size={15} /></span></div><div className="mt-3 flex items-end gap-2"><span className="text-[26px] font-semibold tracking-tight">{tasks.length}</span><span className="pb-1 text-[11px] text-muted">in this project</span></div></div>
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">Completed</span><span className="rounded-md bg-emerald-50 p-2 text-emerald-700"><Check size={15} /></span></div><div className="mt-3 flex items-end gap-2"><span className="text-[26px] font-semibold tracking-tight">{completed}</span><span className="pb-1 text-[11px] text-muted">of {tasks.length} tasks</span></div></div>
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">In progress</span><span className="rounded-md bg-indigo-50 p-2 text-accent"><Activity size={15} /></span></div><div className="mt-3 flex items-end gap-2"><span className="text-[26px] font-semibold tracking-tight">{tasks.filter((task) => task.status === "in-progress").length}</span><span className="pb-1 text-[11px] text-muted">being worked on</span></div></div>
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">Overdue</span><span className="rounded-md bg-rose-50 p-2 text-rose-700"><CalendarDays size={15} /></span></div><div className="mt-3 flex items-end gap-2"><span className="text-[26px] font-semibold tracking-tight">{overdue}</span><span className="pb-1 text-[11px] text-muted">need attention</span></div></div>
            </section>

            <section className="mt-5 rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Website redesign</h2><p className="mt-1 text-xs text-muted">Project progress</p></div><div className="flex items-center gap-2"><div className="flex -space-x-2">{people.slice(1).map((person) => <span key={person} className="rounded-full border-2 border-white"><Avatar name={person} small /></span>)}</div><span className="ml-1 text-[11px] text-muted">3 members</span></div></div>
              <div className="mt-4 flex items-center gap-4"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div><span className="w-9 text-right text-xs font-semibold tabular-nums">{progress}%</span></div>
            </section>

            <section className="mt-8">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center"><div><h2 className="text-base font-semibold tracking-tight">Project tasks</h2><p className="mt-1 text-xs text-muted">Keep track of the work that moves this project forward.</p></div><div className="flex flex-wrap items-center gap-2"><div className="relative min-w-[190px] flex-1 md:flex-none"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks..." className="h-9 w-full rounded-md border border-line bg-white pl-9 pr-3 text-xs outline-none placeholder:text-slate-400 focus:border-indigo-300" /></div><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as TaskStatus | "all")} className="h-9 rounded-md border border-line bg-white px-2.5 text-xs text-slate-600"><option value="all">All statuses</option>{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | "all")} className="h-9 rounded-md border border-line bg-white px-2.5 text-xs text-slate-600"><option value="all">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select><div className="flex h-9 rounded-md border border-line bg-white p-1"><button aria-label="Board view" onClick={() => setView("board")} className={`rounded px-2 ${view === "board" ? "bg-slate-100 text-ink" : "text-slate-400"}`}><LayoutDashboard size={15} /></button><button aria-label="List view" onClick={() => setView("list")} className={`rounded px-2 ${view === "list" ? "bg-slate-100 text-ink" : "text-slate-400"}`}><List size={15} /></button></div></div></div>

              {view === "board" ? <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">{columns.map((status) => {
                const items = filtered.filter((task) => task.status === status);
                return <div key={status} className="min-w-0"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${status === "todo" ? "bg-slate-400" : status === "in-progress" ? "bg-indigo-500" : "bg-emerald-500"}`} /><h3 className="text-xs font-semibold">{statusLabels[status]}</h3><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{items.length}</span></div>{status === "todo" && <button onClick={openNew} aria-label="Add a task to To do" className="rounded p-1 text-slate-400 hover:bg-white hover:text-ink"><Plus size={15} /></button>}</div><div className="flex min-h-[180px] flex-col gap-2.5 rounded-lg bg-[#f0f2f5] p-2.5">{items.length ? items.map((task) => <TaskCard key={task.id} task={task} onEdit={openEdit} onMove={changeStatus} />) : <div className="flex flex-1 items-center justify-center text-xs text-slate-400">No tasks here</div>}</div></div>;
              })}</div> : <div className="mt-5 overflow-hidden rounded-lg border border-line bg-white"><div className="grid grid-cols-[minmax(180px,2fr)_1fr_1fr_100px] gap-3 border-b border-line bg-slate-50/70 px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><span>Task</span><span>Assignee</span><span>Status</span><span>Priority</span></div>{filtered.map((task) => <div key={task.id} className="grid grid-cols-[minmax(180px,2fr)_1fr_1fr_100px] items-center gap-3 border-b border-line px-4 py-3 last:border-0"><button onClick={() => openEdit(task)} className="truncate text-left text-xs font-medium hover:text-accent">{task.title}</button><div className="flex items-center gap-2"><Avatar name={task.assignee} small /><span className="truncate text-[11px] text-slate-600">{task.assignee}</span></div><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => changeStatus(task, event.target.value as TaskStatus)} className="max-w-[120px] rounded border-0 bg-slate-50 px-2 py-1.5 text-[11px]">{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><Badge priority={task.priority} /></div>)}{filtered.length === 0 && <p className="p-8 text-center text-xs text-muted">No tasks match your filters.</p>}</div>}
              {filtered.length === 0 && view === "board" && <p className="mt-4 text-center text-xs text-muted">No tasks match your filters. Try changing your search or filters.</p>}
            </section>

            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line py-5 text-[10px] text-slate-400"><span>BuildTogether · Your work, moving forward.</span><span>Local workspace · Changes saved in this browser</span></footer>
          </div>
        </main>
      </div>

      {notice && <div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-xs shadow-soft"><Check size={14} className="text-emerald-600" />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notification" className="ml-2 text-slate-400"><X size={14} /></button></div>}

      {modalOpen && <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4"><form onSubmit={saveTask} className="w-full max-w-[480px] rounded-xl border border-line bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-base font-semibold">{editing ? "Edit task" : "Create a task"}</h2><p className="mt-1 text-xs text-muted">Add the details your team needs to get moving.</p></div><button type="button" onClick={() => setModalOpen(false)} aria-label="Close dialog" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"><X size={17} /></button></div><div className="mt-5 space-y-4"><label className="block"><span className="mb-1.5 block text-xs font-medium">Task name <span className="text-rose-500">*</span></span><input autoFocus required maxLength={90} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Review landing page copy" className="h-10 w-full rounded-md border border-line px-3 text-xs outline-none focus:border-indigo-300" /></label><label className="block"><span className="mb-1.5 block text-xs font-medium">Description</span><textarea maxLength={300} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} placeholder="Add a little context..." className="w-full resize-none rounded-md border border-line px-3 py-2.5 text-xs outline-none focus:border-indigo-300" /></label><div className="grid grid-cols-2 gap-3"><label><span className="mb-1.5 block text-xs font-medium">Assignee</span><select value={form.assignee} onChange={(event) => setForm({ ...form, assignee: event.target.value })} className="h-10 w-full rounded-md border border-line bg-white px-2 text-xs">{people.map((person) => <option key={person}>{person}</option>)}</select></label><label><span className="mb-1.5 block text-xs font-medium">Priority</span><select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })} className="h-10 w-full rounded-md border border-line bg-white px-2 text-xs"><option>Low</option><option>Medium</option><option>High</option></select></label></div><div className="grid grid-cols-2 gap-3"><label><span className="mb-1.5 block text-xs font-medium">Due date</span><input type="date" required value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} className="h-10 w-full rounded-md border border-line px-2 text-xs" /></label><label><span className="mb-1.5 block text-xs font-medium">Status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })} className="h-10 w-full rounded-md border border-line bg-white px-2 text-xs">{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label></div></div><div className="mt-6 flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-md border border-line px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="h-9 rounded-md bg-ink px-4 text-xs font-semibold text-white hover:bg-slate-700">{editing ? "Save changes" : "Create task"}</button></div></form></div>}
    </div>
  );
}