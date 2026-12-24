-- BuildTogether collaborative workspace schema.
-- Run this migration in the Supabase SQL Editor before enabling the app.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default 'Member',
  created_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  owner_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  max_uses integer not null default 10 check (max_uses between 1 and 100),
  uses integer not null default 0 check (uses >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 90),
  description text not null default '' check (char_length(description) <= 300),
  status text not null default 'todo' check (status in ('todo', 'in-progress', 'done')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  assignee_id uuid references auth.users(id) on delete set null,
  due_date date not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_members_user_idx on public.workspace_members(user_id);
create index if not exists tasks_workspace_idx on public.tasks(workspace_id);
create index if not exists tasks_assignee_idx on public.tasks(assignee_id);
create index if not exists invites_workspace_idx on public.workspace_invites(workspace_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_touch_updated_at on public.tasks;
create trigger tasks_touch_updated_at before update on public.tasks
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'Member'), '@', 1))
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users for each row execute function public.handle_new_user();

-- Backfill accounts that existed before this migration was installed.
insert into public.profiles (id, email, display_name)
select id, coalesce(email, ''), coalesce(nullif(trim(raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(email, 'Member'), '@', 1))
from auth.users
on conflict (id) do update set email = excluded.email;

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace and user_id = auth.uid()
  );
$$;

create or replace function public.is_workspace_admin(target_workspace uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace
      and user_id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public;
revoke all on function public.is_workspace_admin(uuid) from public;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;

create or replace function public.create_workspace(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_workspace uuid;
begin
  if auth.uid() is null then raise exception 'Sign in is required'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 1 or char_length(trim(p_name)) > 60 then
    raise exception 'Workspace name must be between 1 and 60 characters';
  end if;
  insert into public.workspaces(name, owner_id) values (trim(p_name), auth.uid())
  returning id into new_workspace;
  insert into public.workspace_members(workspace_id, user_id, role)
  values (new_workspace, auth.uid(), 'owner');
  return new_workspace;
end;
$$;

create or replace function public.create_workspace_invite(p_workspace_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare invite_code text;
begin
  if not public.is_workspace_admin(p_workspace_id) then raise exception 'Only workspace admins can invite members'; end if;
  invite_code := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.workspace_invites(workspace_id, code, created_by)
  values (p_workspace_id, invite_code, auth.uid());
  return invite_code;
end;
$$;

create or replace function public.join_workspace_by_invite(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare invite_row public.workspace_invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in is required'; end if;
  select * into invite_row
  from public.workspace_invites
  where code = trim(p_code)
  for update;
  if not found or invite_row.expires_at <= now() or invite_row.uses >= invite_row.max_uses then
    raise exception 'This invite code is invalid, expired, or has reached its use limit';
  end if;
  if not exists (
    select 1 from public.workspace_members
    where workspace_id = invite_row.workspace_id and user_id = auth.uid()
  ) then
    insert into public.workspace_members(workspace_id, user_id, role)
    values (invite_row.workspace_id, auth.uid(), 'member')
    on conflict (workspace_id, user_id) do nothing;
    update public.workspace_invites set uses = uses + 1 where id = invite_row.id;
  end if;
  return invite_row.workspace_id;
end;
$$;

revoke all on function public.create_workspace(text) from public;
revoke all on function public.create_workspace_invite(uuid) from public;
revoke all on function public.join_workspace_by_invite(text) from public;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.create_workspace_invite(uuid) to authenticated;
grant execute on function public.join_workspace_by_invite(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Profiles visible to self and workspace teammates" on public.profiles;
create policy "Profiles visible to self and workspace teammates" on public.profiles
for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.workspace_members target_member
    where target_member.user_id = profiles.id
      and public.is_workspace_member(target_member.workspace_id)
  )
);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Members can view workspaces" on public.workspaces;
create policy "Members can view workspaces" on public.workspaces
for select to authenticated using (public.is_workspace_member(id));

drop policy if exists "Admins can update workspaces" on public.workspaces;
create policy "Admins can update workspaces" on public.workspaces
for update to authenticated using (public.is_workspace_admin(id))
with check (public.is_workspace_admin(id));

drop policy if exists "Members can view workspace membership" on public.workspace_members;
create policy "Members can view workspace membership" on public.workspace_members
for select to authenticated using (public.is_workspace_member(workspace_id));

drop policy if exists "Admins can view invites" on public.workspace_invites;
create policy "Admins can view invites" on public.workspace_invites
for select to authenticated using (public.is_workspace_admin(workspace_id));

drop policy if exists "Members can read tasks" on public.tasks;
create policy "Members can read tasks" on public.tasks
for select to authenticated using (public.is_workspace_member(workspace_id));

drop policy if exists "Members can create tasks" on public.tasks;
create policy "Members can create tasks" on public.tasks
for insert to authenticated with check (
  public.is_workspace_member(workspace_id) and created_by = auth.uid()
  and (assignee_id is null or exists (
    select 1 from public.workspace_members
    where workspace_id = tasks.workspace_id and user_id = tasks.assignee_id
  ))
);

drop policy if exists "Members can update tasks" on public.tasks;
create policy "Members can update tasks" on public.tasks
for update to authenticated using (public.is_workspace_member(workspace_id))
with check (
  public.is_workspace_member(workspace_id)
  and (assignee_id is null or exists (
    select 1 from public.workspace_members
    where workspace_id = tasks.workspace_id and user_id = tasks.assignee_id
  ))
);

drop policy if exists "Members can delete tasks" on public.tasks;
create policy "Members can delete tasks" on public.tasks
for delete to authenticated using (public.is_workspace_member(workspace_id));

-- Enable live task updates without granting broad table access.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workspace_members'
  ) then
    alter publication supabase_realtime add table public.workspace_members;
  end if;
end;
$$;

grant select, update on public.profiles to authenticated;
grant select, update on public.workspaces to authenticated;
grant select on public.workspace_members to authenticated;
grant select on public.workspace_invites to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
