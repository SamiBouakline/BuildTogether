# BuildTogether

A focused workspace for small teams to plan work, track progress, and keep projects moving.

## What it includes

- A project workspace with an overview, task board, and task list.
- Create, edit, assign, prioritize, and complete tasks.
- Search and filter tasks by status, priority, and assignee.
- A lightweight activity feed and project progress summary.
- Responsive layout for desktop and smaller screens.
- Local browser persistence so changes remain after refresh on the same browser.

## Tech stack

- Next.js 14 (App Router)
- React 18 and TypeScript
- Tailwind CSS
- Lucide icons
- Vitest for unit tests

## Run locally

Requirements: Node.js 18.17 or later and npm.

```bash
git clone https://github.com/SamiBouakline/BuildTogether.git
cd BuildTogether
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types |
| `npm test` | Run unit tests |
| `npm run build` | Create a production build |

## Data and scope

This first version is a **local-first frontend prototype**. Projects, tasks, and activity are stored in the browser's local storage. There is no account system, shared database, server-side authorization, or cross-device synchronization yet. The sample workspace is seeded locally on first visit, and the app can be reset from the workspace menu.

## Project structure

```
app/                 App Router entry point and global styles
components/          Workspace UI and task interactions
lib/                 Types, sample data, and storage helpers
tests/               Unit tests for core task utilities
```

## License

No license has been selected yet. All rights reserved by default.
