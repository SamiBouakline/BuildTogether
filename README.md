<div align="center">

[![CI](https://github.com/SamiBouakline/BuildTogether/actions/workflows/ci.yml/badge.svg)](https://github.com/SamiBouakline/BuildTogether/actions/workflows/ci.yml)

<img src="docs/overview.svg" alt="BuildTogether product overview and illustrated task board" width="100%" />

# BuildTogether

A collaborative project workspace for student teams, hackathons, and small development groups.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Realtime-3ECF8E?logo=supabase&logoColor=white)

</div>

## Workspace preview

![BuildTogether local workspace showing the empty task board](docs/workspace.jpg)

The workspace starts empty. Create tasks and switch between board and list views as your work grows.

## Overview

BuildTogether brings tasks, ownership, deadlines, and team progress into one workspace. Explore the interactive local demo immediately, or connect Supabase for accounts and shared updates.

### Features

- **Local workspace** with an empty task board, workspace creation, and browser persistence.
- **Task management** with assignees, priorities, due dates, and status changes.
- **Board and list views** with search and priority filters.
- **Team overview** with progress, completed tasks, and overdue counts.
- **Shared workspaces** with email accounts, invite codes, and Supabase Realtime updates.
- **Responsive layout** with mobile navigation.

## Architecture

The [architecture guide](ARCHITECTURE.md) explains the local-first demo, Supabase-backed collaboration path, authentication, database policies, and realtime synchronization boundaries.

## Quick start

Requirements include Node.js 20 or newer and npm.

~~~bash
git clone https://github.com/SamiBouakline/BuildTogether.git
cd BuildTogether
npm ci
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000). The local workspace works without external services. It starts empty and stores your changes in the current browser.

## Connect a shared workspace

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Copy `.env.example` to `.env.local` and enter the project URL and publishable or legacy anon key.

   ~~~env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ~~~

3. Run `supabase/migrations/202612240001_collaboration.sql` in the Supabase SQL Editor.
4. Enable the Email provider in Supabase Auth. Set the Site URL and allowed redirect URLs to your local or deployed app URL.
5. Restart the development server. Choose **Sign in to collaborate** in the demo navigation to create an account or sign in.

Email confirmation depends on your Supabase project settings. First-time users receive a personal workspace. Owners and admins can generate invite codes from **Invite teammates**. Codes expire after seven days and support up to ten uses.

Use the publishable or anon key in the public environment variable. Keep private project credentials out of the repository.

## Deployment

Import the repository into Vercel, add the two environment variables in Project Settings, and deploy. Apply the migration and configure the deployed URL in Supabase Auth. Without Supabase settings, the deployed app remains available as a local demo.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run unit tests |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |

GitHub Actions runs lint, type checking, tests, and a production build on pull requests and pushes to main.

## Project structure

~~~text
app/                     Next.js entry point and global styles
components/              Interactive local demo
lib/                     Task utilities, demo data, Supabase client
supabase/migrations/     Database setup
tests/                   Unit tests
docs/                    Product overview illustration
.github/workflows/       Continuous integration
~~~

## Project notes

The local workspace uses browser storage and supports assigning tasks to yourself. Team members are available in connected workspaces. Shared collaboration requires a configured Supabase project. Invitations are shared as codes, and the app currently has no file uploads, chat, or billing.

## Contributing

Open an issue to discuss a change, then submit a pull request with the relevant tests and a brief description of the change.
