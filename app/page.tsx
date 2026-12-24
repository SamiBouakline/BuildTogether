"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Activity, CalendarDays, Check, CheckCheck, ChevronRight,
  Command, Copy, FolderKanban, LayoutDashboard, List, LogOut,
  Plus, Search, Settings2, Users, X
} from "lucide-react";
import { getDefaultDueDate, getOverdueCount, getProgress, getTodayLocalDate, statusLabels, type Priority, type TaskStatus } from "@/lib/tasks";
import { mapSharedTask, type DbTask, type SharedTask } from "@/lib/shared-workspace";
import { getSupabaseBrowserClient, getSupabaseBrowserClientError } from "@/lib/supabase/client";
import DemoWorkspace from "@/components/demo-workspace";

type Workspace = { id: string; name: string; owner_id: string; role: "owner" | "admin" | "member" };
type Member = { id: string; email: string; displayName: string; role: string };
type AppTask = SharedTask;

const columns: TaskStatus[] = ["todo", "in-progress", "done"];

function initials(name: string) {
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "M";
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return <span title={name} className={`inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-50 font-semibold text-indigo-700 ${small ? "h-6 w-6 text-[9px]" : "h-8 w-8 text-[10px]"}`}>{initials(name)}</span>;
}

function Badge({ priority }: { priority: Priority }) {
  const style = priority === "High" ? "bg-rose-50 text-rose-700" : priority === "Medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return <span className={`rounded-md px-2 py-1 text-[11px] font-medium ${style}`}>{priority}</span>;
}

function TaskCard({ task, onEdit, onMove }: { task: AppTask; onEdit: (task: AppTask) => void; onMove: (task: AppTask, status: TaskStatus) => void }) {
  return (
    <article className="group rounded-lg border border-line bg-white p-3.5 shadow-[0_1px_2px_rgba(20,30,50,.03)] transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <button onClick={() => onEdit(task)} className="text-left text-[13px] font-semibold leading-5 text-ink hover:text-accent">{task.title}</button>
        <button aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)} className="rounded p-1 text-slate-400 opacity-0 transition hover:bg-slate-100 group-hover:opacity-100 focus:opacity-100">···</button>
      </div>
      {task.description && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">{task.description}</p>}
      <div className="mt-3 flex items-center justify-between">
        <Badge priority={task.priority} />
        <div className="flex items-center gap-1.5 text-[11px] text-muted"><CalendarDays size={12} />{new Date(task.dueDate + "T12:00:00").toLocaleDateString("en-CA", { month: "short", day: "numeric" })}</div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex min-w-0 items-center gap-2"><Avatar name={task.assignee} small /><span className="truncate text-[11px] text-slate-600">{task.assignee}</span></div>
        <select aria-label={`Move ${task.title}`} value={task.status} onChange={(event) => onMove(task, event.target.value as TaskStatus)} className="max-w-[112px] rounded-md border-0 bg-slate-50 px-2 py-1 text-[10px] text-slate-600 focus:ring-1 focus:ring-accent">
          {columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
        </select>
      </div>
    </article>
  );
}

export default function Home() {
  const [connectedMode, setConnectedMode] = useState(true);
  const configured = Boolean(getSupabaseBrowserClient() || getSupabaseBrowserClientError());
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("code") || window.location.hash.includes("access_token=")) setConnectedMode(true);
  }, []);
  if (!connectedMode || !configured) {
    return <DemoWorkspace onConnect={configured ? () => setConnectedMode(true) : undefined} />;
  }
  return <ConnectedWorkspace onDemo={() => setConnectedMode(false)} />;
}

function ConnectedWorkspace({ onDemo }: { onDemo: () => void }) {
  const supabase = getSupabaseBrowserClient();
  const supabaseInitializationError = getSupabaseBrowserClientError();
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [today, setToday] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [view, setView] = useState<"board" | "list">("board");
  const [mineOnly, setMineOnly] = useState(false);
  const [modal, setModal] = useState<"task" | "invite" | "workspace" | null>(null);
  const [editing, setEditing] = useState<AppTask | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [generatedInvite, setGeneratedInvite] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [form, setForm] = useState({ title: "", description: "", assigneeId: "", priority: "Medium" as Priority, dueDate: getDefaultDueDate(), status: "todo" as TaskStatus });

  const user = session?.user ?? null;
  const userName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Member";

  useEffect(() => {
    setToday(getTodayLocalDate());
    if (!supabase) { setAuthLoading(false); return; }
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setError("");
    });
    return () => { active = false; authListener.subscription.unsubscribe(); };
  }, [supabase]);

  const loadWorkspaces = useCallback(async (userId: string) => {
    if (!supabase) return;
    setLoadingData(true);
    const { data: memberships, error: membershipError } = await supabase.from("workspace_members").select("workspace_id, role").eq("user_id", userId);
    if (membershipError) { setError(membershipError.message); setLoadingData(false); return; }
    if (!memberships?.length) {
      const { data: newId, error: createError } = await supabase.rpc("create_workspace", { p_name: "My workspace" });
      if (createError) { setError(createError.message); setLoadingData(false); return; }
      const { data: created, error: createdError } = await supabase.from("workspaces").select("id, name, owner_id").eq("id", newId).single();
      if (createdError || !created) { setError(createdError?.message || "Could not load your new workspace."); setLoadingData(false); return; }
      const nextWorkspace: Workspace = { ...created, role: "owner" };
      setWorkspaces([nextWorkspace]); setWorkspace(nextWorkspace); setLoadingData(false); return;
    }
    const ids = memberships.map((membership) => membership.workspace_id);
    const { data: rows, error: workspaceError } = await supabase.from("workspaces").select("id, name, owner_id").in("id", ids).order("created_at");
    if (workspaceError) { setError(workspaceError.message); setLoadingData(false); return; }
    const roleById = new Map(memberships.map((membership) => [membership.workspace_id, membership.role]));
    const nextWorkspaces = (rows || []).map((row) => ({ ...row, role: (roleById.get(row.id) || "member") as Workspace["role"] }));
    setWorkspaces(nextWorkspaces);
    setWorkspace((current) => nextWorkspaces.find((item) => item.id === current?.id) || nextWorkspaces[0] || null);
    setLoadingData(false);
  }, [supabase]);

  useEffect(() => {
    if (user) void loadWorkspaces(user.id);
    else { setWorkspaces([]); setWorkspace(null); setMembers([]); setTasks([]); }
  }, [user, loadWorkspaces]);

  const loadWorkspaceData = useCallback(async (workspaceId: string) => {
    if (!supabase) return;
    setLoadingData(true);
    const { data: memberRows, error: memberError } = await supabase.from("workspace_members").select("user_id, role").eq("workspace_id", workspaceId);
    if (memberError) { setError(memberError.message); setLoadingData(false); return; }
    const memberIds = (memberRows || []).map((row) => row.user_id);
    const { data: profiles, error: profileError } = memberIds.length
      ? await supabase.from("profiles").select("id, email, display_name").in("id", memberIds)
      : { data: [], error: null };
    if (profileError) { setError(profileError.message); setLoadingData(false); return; }
    const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
    setMembers((memberRows || []).map((row) => {
      const profile = profileById.get(row.user_id);
      return { id: row.user_id, email: profile?.email || "", displayName: profile?.display_name || profile?.email?.split("@")[0] || "Member", role: row.role };
    }));
    const { data: taskRows, error: taskError } = await supabase.from("tasks").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
    if (taskError) { setError(taskError.message); setLoadingData(false); return; }
    const nameById = new Map((memberRows || []).map((row) => [row.user_id, profileById.get(row.user_id)?.display_name || profileById.get(row.user_id)?.email?.split("@")[0] || "Unassigned"]));
    setTasks(((taskRows || []) as DbTask[]).map((row) => mapSharedTask(row, nameById))); 
    setLoadingData(false);
    setError("");
  }, [supabase]);

  const workspaceId = workspace?.id;
  const userId = user?.id;
  useEffect(() => {
    if (!workspaceId || !supabase || !userId) return;
    void loadWorkspaceData(workspaceId);
    const channel = supabase.channel(`workspace-tasks-${workspaceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${workspaceId}` }, () => { void loadWorkspaceData(workspaceId); })
      .on("postgres_changes", { event: "*", schema: "public", table: "workspace_members", filter: `workspace_id=eq.${workspaceId}` }, () => { void loadWorkspaceData(workspaceId); })
      .subscribe((status) => { setRealtimeConnected(status === "SUBSCRIBED"); });
    return () => { setRealtimeConnected(false); void supabase.removeChannel(channel); };
  }, [workspaceId, supabase, userId, loadWorkspaceData]);

  // Refresh when a device returns to the app, and periodically if the live
  // connection is unavailable. This also catches changes made while offline.
  useEffect(() => {
    if (!workspaceId || !supabase || !userId) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void loadWorkspaceData(workspaceId);
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = realtimeConnected ? undefined : window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [workspaceId, supabase, userId, loadWorkspaceData, realtimeConnected]);

  const filtered = useMemo(() => tasks.filter((task) => {
    const term = query.trim().toLowerCase();
    return (!term || [task.title, task.description, task.assignee, task.id].some((value) => value.toLowerCase().includes(term)))
      && (!mineOnly || task.assigneeId === user?.id)
      && (statusFilter === "all" || task.status === statusFilter)
      && (priorityFilter === "all" || task.priority === priorityFilter);
  }), [tasks, query, statusFilter, priorityFilter, mineOnly, user?.id]);
  const progress = getProgress(tasks);
  const completed = tasks.filter((task) => task.status === "done").length;
  const overdue = today ? getOverdueCount(tasks, today) : 0;

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!supabase) return; setError(""); setNotice("");
    if (authMode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { emailRedirectTo: window.location.origin, data: { display_name: displayName.trim() || authEmail.split("@")[0] } } });
      if (signUpError) setError(signUpError.message);
      else if (!data.session) setNotice("Account created. Check your email to confirm your address, then sign in.");
      else setNotice("Account created. Setting up your workspace…");
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
      if (signInError) setError(signInError.message);
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  function openNewTask() {
    setEditing(null);
    setForm({ title: "", description: "", assigneeId: user?.id || "", priority: "Medium", dueDate: getDefaultDueDate(), status: "todo" });
    setModal("task");
  }

  function openEditTask(task: AppTask) {
    setEditing(task);
    setForm({ title: task.title, description: task.description, assigneeId: task.assigneeId || "", priority: task.priority, dueDate: task.dueDate, status: task.status });
    setModal("task");
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!supabase || !workspace || !user) return;
    const title = form.title.trim();
    if (!title) return;
    setError("");
    const payload = { title, description: form.description.trim(), status: form.status, priority: form.priority, assignee_id: form.assigneeId || null, due_date: form.dueDate };
    const result = editing
      ? await supabase.from("tasks").update(payload).eq("id", editing.id).eq("workspace_id", workspace.id)
      : await supabase.from("tasks").insert({ ...payload, workspace_id: workspace.id, created_by: user.id });
    if (result.error) { setError(result.error.message); return; }
    setModal(null); setNotice(editing ? "Task updated for everyone." : "Task created for everyone.");
    await loadWorkspaceData(workspace.id);
  }

  async function removeTask(task: AppTask) {
    if (!supabase || !workspace || !window.confirm(`Delete “${task.title}” for everyone? This cannot be undone.`)) return;
    const { error: deleteError } = await supabase.from("tasks").delete().eq("id", task.id).eq("workspace_id", workspace.id);
    if (deleteError) { setError(deleteError.message); return; }
    setModal(null); setEditing(null); setNotice("Task deleted for everyone."); await loadWorkspaceData(workspace.id);
  }

  async function changeStatus(task: AppTask, status: TaskStatus) {
    if (!supabase || !workspace) return;
    const { error: updateError } = await supabase.from("tasks").update({ status }).eq("id", task.id).eq("workspace_id", workspace.id);
    if (updateError) setError(updateError.message);
    else { setNotice(`Moved “${task.title}” to ${statusLabels[status].toLowerCase()}.`); await loadWorkspaceData(workspace.id); }
  }

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!supabase) return;
    const { data, error: createError } = await supabase.rpc("create_workspace", { p_name: workspaceName.trim() });
    if (createError) { setError(createError.message); return; }
    setModal(null); setWorkspaceName(""); await loadWorkspaces(user!.id);
    const { data: row } = await supabase.from("workspaces").select("id, name, owner_id").eq("id", data).single();
    if (row) setWorkspace({ ...row, role: "owner" });
  }

  async function createInvite() {
    if (!supabase || !workspace) return;
    const { data, error: inviteError } = await supabase.rpc("create_workspace_invite", { p_workspace_id: workspace.id });
    if (inviteError) setError(inviteError.message);
    else setGeneratedInvite(data as string);
  }

  async function joinWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!supabase || !user) return;
    const { data, error: joinError } = await supabase.rpc("join_workspace_by_invite", { p_code: inviteCode.trim() });
    if (joinError) { setError(joinError.message); return; }
    setInviteCode(""); await loadWorkspaces(user.id);
    const { data: row } = await supabase.from("workspaces").select("id, name, owner_id").eq("id", data).single();
    if (row) setWorkspace({ ...row, role: "member" });
    setNotice("You joined the workspace. Tasks will sync live."); 
  }

  if (!supabase) {
    return <SetupScreen error={supabaseInitializationError} onDemo={onDemo} />;
  }

  if (authLoading) return <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">Loading BuildTogether…</div>;

  if (!user) {
    return (
      <main className="connected-shell flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
        <div className="w-full max-w-[420px] rounded-xl border border-line bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-white"><Command size={18} /></span><span className="text-base font-semibold">BuildTogether</span></div>
          <h1 className="text-xl font-semibold tracking-tight">{authMode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1.5 text-sm text-muted">{authMode === "signin" ? "Sign in to continue to your team workspace." : "Set up an account and start working with your team."}</p>
          <form onSubmit={submitAuth} className="mt-6 space-y-4">
            {authMode === "signup" && <label className="block text-xs font-medium">Your name<input required maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-indigo-300" placeholder="Your name" /></label>}
            <label className="block text-xs font-medium">Email<input required type="email" autoComplete="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-indigo-300" placeholder="you@example.com" /></label>
            <label className="block text-xs font-medium">Password<input required minLength={8} type="password" autoComplete={authMode === "signin" ? "current-password" : "new-password"} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-indigo-300" placeholder="At least 8 characters" /></label>
            {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
            {notice && <p role="status" className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</p>}
            <button type="submit" className="h-10 w-full rounded-md bg-ink text-sm font-semibold text-white hover:bg-slate-700">{authMode === "signin" ? "Sign in" : "Create account"}</button>
          </form>
          <p className="mt-5 text-center text-xs text-muted">{authMode === "signin" ? "New to BuildTogether?" : "Already have an account?"} <button onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setError(""); setNotice(""); }} className="font-semibold text-accent hover:underline">{authMode === "signin" ? "Create an account" : "Sign in"}</button></p>
          <button onClick={onDemo} className="mt-4 w-full text-center text-xs font-semibold text-accent hover:underline">Explore local demo</button>
        </div>
      </main>
    );
  }

  return (
    <div className="connected-shell min-h-screen bg-canvas">
      <div className="flex min-h-screen">
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-line bg-white md:flex">
          <div className="flex h-[68px] items-center gap-3 border-b border-line px-5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white"><Command size={17} /></span><span className="text-[15px] font-semibold tracking-tight">BuildTogether</span></div>
          <div className="px-3 pt-5">
            <label className="block text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Workspace</label>
            <select aria-label="Select workspace" value={workspace?.id || ""} onChange={(event) => setWorkspace(workspaces.find((item) => item.id === event.target.value) || null)} className="mt-2 h-10 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold">
              {workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <button onClick={() => { setWorkspaceName(""); setModal("workspace"); }} className="mt-2 flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-600 hover:bg-slate-50"><Plus size={14} />Create workspace</button>
          </div>
          <nav className="mt-6 px-3"><p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Workspace</p><button onClick={() => { setMineOnly(false); setView("board"); }} className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs ${mineOnly ? "text-slate-600 hover:bg-slate-50" : "bg-indigo-50 font-semibold text-accent"}`}><LayoutDashboard size={16} />Overview</button><button onClick={() => { setMineOnly(true); setView("list"); }} className={`mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs ${mineOnly ? "bg-indigo-50 font-semibold text-accent" : "text-slate-600 hover:bg-slate-50"}`}><List size={16} />My tasks</button></nav>
          <div className="mt-7 px-3"><div className="flex items-center justify-between px-3 pb-2"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Team members</p><span className="text-[10px] text-slate-400">{members.length}</span></div><div className="space-y-1">{members.map((member) => <div key={member.id} className="flex items-center gap-2 rounded-md px-2 py-2"><Avatar name={member.displayName} small /><span className="min-w-0 flex-1 truncate text-xs text-slate-600">{member.displayName}{member.id === user.id ? " (you)" : ""}</span><span className="text-[9px] text-slate-400">{member.role}</span></div>)}</div></div>
          <div className="mt-auto border-t border-line p-3"><button onClick={() => setModal("invite")} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-50"><Users size={16} />Invite teammates</button><button onClick={() => setNotice("Tasks and workspace membership are stored in your shared Supabase database.")} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-50"><Settings2 size={16} />Workspace info</button><button onClick={onDemo} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-50"><LayoutDashboard size={16} />Local demo</button><div className="mt-3 flex items-center gap-2 border-t border-line px-2 pt-3"><Avatar name={userName} /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{userName}</p><p className="truncate text-[10px] text-muted">{user.email}</p></div><button aria-label="Sign out" onClick={signOut} className="rounded p-1.5 text-slate-400 hover:bg-slate-100"><LogOut size={15} /></button></div></div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex h-[68px] items-center justify-between border-b border-line bg-white px-5 md:px-8">
            <div className="flex min-w-0 items-center gap-2"><select aria-label="Switch workspace" value={workspace?.id || ""} onChange={(event) => setWorkspace(workspaces.find((item) => item.id === event.target.value) || null)} className="max-w-[170px] truncate rounded-md border border-line bg-white px-2 py-1.5 text-xs font-medium md:hidden">{workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><span className="hidden text-xs text-muted md:inline">{workspace?.name || "Workspace"}</span><ChevronRight size={13} className="text-slate-300" /><span className="text-xs font-semibold">{mineOnly ? "My tasks" : "Overview"}</span></div>
            <div className="flex items-center gap-2"><span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium sm:inline-flex ${realtimeConnected ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}><span className={`h-1.5 w-1.5 rounded-full ${realtimeConnected ? "bg-emerald-500" : "bg-amber-500"}`} />{realtimeConnected ? "Live sync" : "Connecting"}</span><button aria-label="Invite teammates" onClick={() => setModal("invite")} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs text-slate-600 hover:bg-slate-50"><Users size={14} /><span className="hidden sm:inline">Invite</span></button><button onClick={signOut} aria-label="Sign out" title="Sign out"><Avatar name={userName} /></button></div>
          </header>

          <nav aria-label="Workspace navigation" className="flex flex-wrap gap-2 border-b border-line bg-white px-5 py-2 md:hidden">
            <button onClick={() => { setMineOnly(false); setView("board"); }} className={`rounded-md px-3 py-2 text-xs ${!mineOnly ? "bg-indigo-50 font-semibold text-accent" : "text-muted"}`}>Overview</button>
            <button onClick={() => { setMineOnly(true); setView("list"); }} className={`rounded-md px-3 py-2 text-xs ${mineOnly ? "bg-indigo-50 font-semibold text-accent" : "text-muted"}`}>My tasks</button>
            <button onClick={() => { setWorkspaceName(""); setModal("workspace"); }} className="rounded-md px-3 py-2 text-xs text-muted"><Plus size={13} className="mr-1 inline" />Workspace</button>
            <button onClick={onDemo} className="rounded-md px-3 py-2 text-xs text-muted">Local demo</button>
          </nav>

          <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-medium text-muted">{today ? new Date(today + "T12:00:00").toLocaleDateString("en-CA", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) : "Your workspace"}</p><h1 className="mt-2 text-[25px] font-semibold tracking-tight text-ink">{workspace?.name || "Team workspace"}</h1><p className="mt-1.5 text-sm text-muted">Plan work together and see updates as they happen.</p></div><button onClick={openNewTask} className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-md bg-ink px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-700"><Plus size={15} />New task</button></div>

            <section className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Total tasks" value={tasks.length} detail="shared with this team" icon={<CheckCheck size={15} />} />
              <Metric label="Completed" value={completed} detail={`of ${tasks.length} tasks`} icon={<Check size={15} />} />
              <Metric label="In progress" value={tasks.filter((task) => task.status === "in-progress").length} detail="being worked on" icon={<Activity size={15} />} />
              <Metric label="Overdue" value={overdue} detail="past their due date" icon={<CalendarDays size={15} />} />
            </section>

            <section className="mt-5 rounded-lg border border-line bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Team progress</h2><p className="mt-1 text-xs text-muted">Shared project completion</p></div><div className="flex -space-x-2">{members.slice(0, 5).map((member) => <span key={member.id} className="rounded-full border-2 border-white"><Avatar name={member.displayName} small /></span>)}</div></div><div className="mt-4 flex items-center gap-4"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div><span className="w-9 text-right text-xs font-semibold tabular-nums">{progress}%</span></div></section>

            <section className="mt-8">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center"><div><h2 className="text-base font-semibold tracking-tight">{mineOnly ? "My tasks" : "Team tasks"}</h2><p className="mt-1 text-xs text-muted">Changes made by teammates appear here automatically.</p></div><div className="flex flex-wrap items-center gap-2"><div className="relative min-w-[170px] flex-1 md:flex-none"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks..." className="h-9 w-full rounded-md border border-line bg-white pl-9 pr-3 text-xs outline-none focus:border-indigo-300" /></div><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as TaskStatus | "all")} className="h-9 rounded-md border border-line bg-white px-2.5 text-xs text-slate-600"><option value="all">All statuses</option>{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | "all")} className="h-9 rounded-md border border-line bg-white px-2.5 text-xs text-slate-600"><option value="all">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select><div className="flex h-9 rounded-md border border-line bg-white p-1"><button aria-label="Board view" onClick={() => setView("board")} className={`rounded px-2 ${view === "board" ? "bg-slate-100 text-ink" : "text-slate-400"}`}><LayoutDashboard size={15} /></button><button aria-label="List view" onClick={() => setView("list")} className={`rounded px-2 ${view === "list" ? "bg-slate-100 text-ink" : "text-slate-400"}`}><List size={15} /></button></div></div></div>

              {loadingData && <p className="mt-4 text-xs text-muted">Syncing workspace…</p>}
              {view === "board" ? <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">{columns.map((status) => { const items = filtered.filter((task) => task.status === status); return <div key={status} className="min-w-0"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${status === "todo" ? "bg-slate-400" : status === "in-progress" ? "bg-indigo-500" : "bg-emerald-500"}`} /><h3 className="text-xs font-semibold">{statusLabels[status]}</h3><span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{items.length}</span></div>{status === "todo" && <button onClick={openNewTask} aria-label="Add task" className="rounded p-1 text-slate-400 hover:bg-white"><Plus size={15} /></button>}</div><div className="flex min-h-[180px] flex-col gap-2.5 rounded-lg bg-[#f0f2f5] p-2.5">{items.length ? items.map((task) => <TaskCard key={task.id} task={task} onEdit={openEditTask} onMove={changeStatus} />) : <div className="flex flex-1 items-center justify-center text-xs text-slate-400">No tasks here</div>}</div></div>; })}</div> : <div className="mt-5 overflow-hidden rounded-lg border border-line bg-white"><div className="grid grid-cols-[minmax(160px,2fr)_1fr_1fr_90px] gap-3 border-b border-line bg-slate-50/70 px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400"><span>Task</span><span>Assignee</span><span>Status</span><span>Priority</span></div>{filtered.map((task) => <div key={task.id} className="grid grid-cols-[minmax(160px,2fr)_1fr_1fr_90px] items-center gap-3 border-b border-line px-4 py-3 last:border-0"><button onClick={() => openEditTask(task)} className="truncate text-left text-xs font-medium hover:text-accent">{task.title}</button><span className="truncate text-[11px] text-slate-600">{task.assignee}</span><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => changeStatus(task, event.target.value as TaskStatus)} className="max-w-[120px] rounded border-0 bg-slate-50 px-2 py-1.5 text-[11px]">{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><Badge priority={task.priority} /></div>)}{!filtered.length && <p className="p-8 text-center text-xs text-muted">No tasks match your filters.</p>}</div>}
            </section>

            <section className="mt-8 grid gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center gap-2 text-sm font-semibold"><Users size={16} />Invite teammates</div><p className="mt-1.5 text-xs leading-5 text-muted">Create a secure, expiring invite code so teammates can join this workspace.</p><button onClick={() => { setGeneratedInvite(""); setModal("invite"); }} className="mt-3 text-xs font-semibold text-accent hover:underline">Manage invitations</button></div>
              <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center gap-2 text-sm font-semibold"><Activity size={16} />Live collaboration</div><p className="mt-1.5 text-xs leading-5 text-muted">Task changes sync through the shared database and Supabase Realtime. Workspace access is protected by database policies.</p><span className="mt-3 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">Connected workspace</span></div>
            </section>

            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line py-5 text-[10px] text-slate-400"><span>BuildTogether · Your work, moving forward.</span><span>Shared workspace · Live updates enabled</span></footer>
          </div>
        </main>
      </div>

      {error && <div role="alert" className="fixed bottom-5 left-5 z-[60] max-w-[min(440px,calc(100vw-40px))] rounded-lg border border-rose-200 bg-white px-4 py-3 text-xs text-rose-700 shadow-lg">{error}<button onClick={() => setError("")} aria-label="Dismiss error" className="ml-3 font-semibold">Dismiss</button></div>}
      {notice && <div role="status" className="fixed bottom-5 right-5 z-50 flex max-w-[min(420px,calc(100vw-40px))] items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-xs shadow-lg"><Check size={14} className="shrink-0 text-emerald-600" />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notification" className="ml-2 text-slate-400"><X size={14} /></button></div>}

      {modal === "task" && <Modal title={editing ? "Edit task" : "Create a task"} onClose={() => setModal(null)}><form onSubmit={saveTask} className="space-y-4"><label className="block text-xs font-medium">Task name *<input required maxLength={90} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-xs" placeholder="e.g. Review landing page" /></label><label className="block text-xs font-medium">Description<textarea maxLength={300} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1.5 w-full rounded-md border border-line px-3 py-2 text-xs" placeholder="Add context for your teammates…" /></label><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Assignee<select value={form.assigneeId} onChange={(event) => setForm({ ...form, assigneeId: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-line bg-white px-2 text-xs"><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.displayName}</option>)}</select></label><label className="text-xs font-medium">Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as Priority })} className="mt-1.5 h-10 w-full rounded-md border border-line bg-white px-2 text-xs"><option>Low</option><option>Medium</option><option>High</option></select></label></div><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Due date<input required type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-line px-2 text-xs" /></label><label className="text-xs font-medium">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })} className="mt-1.5 h-10 w-full rounded-md border border-line bg-white px-2 text-xs">{columns.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label></div><div className="flex items-center gap-2 border-t border-line pt-4">{editing && <button type="button" onClick={() => void removeTask(editing)} className="mr-auto rounded-md px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50">Delete</button>}<button type="button" onClick={() => setModal(null)} className="ml-auto rounded-md border border-line px-3 py-2 text-xs">Cancel</button><button type="submit" className="rounded-md bg-ink px-4 py-2 text-xs font-semibold text-white">{editing ? "Save changes" : "Create task"}</button></div></form></Modal>}

      {modal === "workspace" && <Modal title="Create workspace" onClose={() => setModal(null)}><form onSubmit={createWorkspace} className="space-y-4"><label className="block text-xs font-medium">Workspace name<input required maxLength={60} value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 text-xs" placeholder="e.g. Hackathon team" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="rounded-md border border-line px-3 py-2 text-xs">Cancel</button><button type="submit" className="rounded-md bg-ink px-4 py-2 text-xs font-semibold text-white">Create</button></div></form></Modal>}

      {modal === "invite" && <Modal title="Invite teammates" onClose={() => setModal(null)}><p className="text-xs leading-5 text-muted">Create a one-time-share invite code. Anyone with the code can join until it expires or reaches its use limit.</p>{workspace?.role === "owner" || workspace?.role === "admin" ? <><button onClick={() => void createInvite()} className="mt-4 h-9 rounded-md bg-ink px-3 text-xs font-semibold text-white">Generate invite code</button>{generatedInvite && <div className="mt-4 rounded-lg border border-line bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Invite code · expires in 7 days</p><div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-xs">{generatedInvite}</code><button onClick={() => { void navigator.clipboard.writeText(generatedInvite); setNotice("Invite code copied."); }} aria-label="Copy invite code" className="rounded-md border border-line bg-white p-2"><Copy size={14} /></button></div><p className="mt-2 text-[10px] text-muted">Share this code privately with your teammates. They must create an account and enter it to join.</p></div>}</> : <p className="mt-3 rounded-md bg-amber-50 p-3 text-xs text-amber-800">Only workspace owners and admins can create invite codes.</p>}<form onSubmit={joinWorkspace} className="mt-5 border-t border-line pt-4"><label className="block text-xs font-medium">Join a workspace with an invite code<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-line px-3 font-mono text-xs" placeholder="Paste invite code" /></label><button type="submit" disabled={!inviteCode.trim()} className="mt-3 h-9 rounded-md border border-line px-3 text-xs font-semibold disabled:opacity-40">Join workspace</button></form></Modal>}
    </div>
  );
}

function Metric({ label, value, detail, icon }: { label: string; value: number; detail: string; icon: React.ReactNode }) {
  return <div className="rounded-lg border border-line bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><span className="rounded-md bg-slate-50 p-2 text-slate-500">{icon}</span></div><div className="mt-3 flex items-end gap-2"><span className="text-[26px] font-semibold tracking-tight">{value}</span><span className="pb-1 text-[11px] text-muted">{detail}</span></div></div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="demo-dialog"><div className="mb-5 flex items-center justify-between"><h2 className="text-base font-semibold">{title}</h2><button onClick={onClose} aria-label="Close dialog" className="rounded p-1.5 text-slate-400 hover:bg-slate-100"><X size={17} /></button></div>{children}</dialog>;
}

function SetupScreen({ error, onDemo }: { error: string | null; onDemo: () => void }) {
  return <main className="flex min-h-screen items-center justify-center bg-canvas px-5"><div className="w-full max-w-lg rounded-xl border border-line bg-white p-7 shadow-sm"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-white"><Command size={18} /></span><strong>BuildTogether</strong></div><h1 className="mt-6 text-xl font-semibold">Connect your Supabase project</h1><p className="mt-2 text-sm leading-6 text-muted">The collaborative version needs a Supabase project. Add your project URL and publishable/anon key to <code>.env.local</code>, then restart the development server.</p>{error ? <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800"><strong>Supabase configuration issue</strong><p className="mt-1">{error}</p></div> : <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">Environment variables are missing. Check that both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.</p>}<p className="mt-4 text-xs text-muted">Use only the publishable key or legacy anon key here. Never put a service-role key in browser code or commit it to Git.</p><button onClick={onDemo} className="mt-4 text-sm font-semibold text-accent">Return to local workspace</button></div></main>;
}
