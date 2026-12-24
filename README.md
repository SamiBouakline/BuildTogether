# BuildTogether

A collaborative project workspace for student teams, hackathon groups, and developers. BuildTogether supports shared workspaces, task ownership, invitations, and live task updates.

## Features

- Email/password accounts with persistent Supabase Auth sessions.
- Multiple workspaces per account.
- Invite codes for adding teammates to a workspace (7-day expiry, limited uses).
- Shared tasks with assignees, due dates, priority, and status.
- Board and list views, search, and combined status/priority filters.
- Shared progress and overdue-task summaries.
- Live task and membership updates through Supabase Realtime.
- PostgreSQL Row Level Security (RLS) protects workspace and task data.
- Responsive interface for desktop and smaller screens.

## Stack

- Next.js 15.5.28 App Router, React 18, TypeScript
- Supabase Auth, PostgreSQL, Row Level Security, and Realtime
- Tailwind CSS and Lucide icons
- Vitest and GitHub Actions

## 1. Create a Supabase project

Create a project in the [Supabase Dashboard](https://supabase.com/dashboard). In Project Settings / API, copy the Project URL and the publishable key (or legacy anon key).

## 2. Configure local environment

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

The browser key is expected to be public. Database access is protected by RLS. **Never put a service-role key in a `NEXT_PUBLIC_*` variable or commit it to Git.**

## 3. Apply the database migration

In the Supabase Dashboard, open SQL Editor and run the complete contents of:

`supabase/migrations/202612240001_collaboration.sql`

This creates profiles, workspaces, workspace membership, invitations, tasks, helper functions, access policies, and Realtime publication entries. It also creates profile rows for accounts that existed before the migration was installed.

## 4. Configure authentication

In Supabase Authentication settings:
- Enable the Email provider.
- Choose whether email confirmation is required.
- Add your local URL (`http://localhost:3000`) and deployed Vercel URL to the allowed redirect URLs / Site URL settings.

If email confirmation is enabled, new users must confirm their address before signing in.

## 5. Run locally

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/SamiBouakline/BuildTogether.git
cd BuildTogether
npm install
cp .env.example .env.local
# Fill in the two Supabase values in .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

Import the GitHub repository into Vercel and add the same two environment variables under Project Settings → Environment Variables. Apply the SQL migration and configure the deployed Vercel URL in Supabase Auth redirect settings before inviting teammates.

## How collaboration works

1. A user signs up or signs in through Supabase Auth.
2. A first-time account automatically receives a personal workspace.
3. Workspace owners/admins generate a time-limited invite code. Teammates create accounts and enter that code to join.
4. Members read and update tasks in the shared PostgreSQL database.
5. Supabase Realtime broadcasts task and membership changes to connected workspace clients.
6. PostgreSQL RLS policies verify membership for every database request. The browser never receives a service-role key.

## Current boundaries

- Invitations are shareable codes rather than email-delivered invitations.
- Workspace roles are owner, admin, and member. Owners/admins can create invites; workspace members can manage tasks.
- There is no billing, file upload, chat, or granular per-task permission system.
- This app has not been security-audited or load-tested. Review the migration and configure Supabase Auth, backups, rate limits, and production monitoring before using it for sensitive or business-critical information.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run unit tests |
| `npm run build` | Build for production |

## Project structure

```
app/                         Next.js app and collaborative workspace UI
lib/supabase/client.ts       Browser Supabase client
lib/tasks.ts                 Shared task types and utility functions
supabase/migrations/         Database schema, RLS, RPCs, and Realtime
tests/                       Unit tests
.github/workflows/           CI checks
```
