# BuildTogether

A clean, local-first project workspace for organizing tasks and tracking progress.

## Features

- Task board with To do, In progress, and Done columns.
- List view for scanning tasks in a compact layout.
- Create, edit, and delete tasks with descriptions, assignees, priority, due dates, and status.
- Search by task title, description, assignee, or task ID.
- Combine status and priority filters.
- Workspace overview with completion progress and overdue-task counts.
- Browser-local persistence across refreshes.
- Keyboard shortcut: `Ctrl + K` (Windows/Linux) or `⌘ + K` (Mac) focuses task search.
- Responsive layout for desktop and smaller screens.

## Tech stack

- Next.js 15.5.28 (App Router)
- React 18 and TypeScript
- Tailwind CSS
- Lucide icons
- Vitest
- GitHub Actions for linting, type checking, tests, and production builds

## Run locally

Requirements: Node.js 20 or later and npm.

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

## Data model and current scope

BuildTogether is currently a **single-user, local-first prototype**. Tasks are stored in the browser's local storage and remain available after refresh in that same browser. The current assignee list contains only the local user.

There is no authentication, shared database, server-side authorization, multi-user collaboration, or cross-device synchronization. Clearing the workspace from Settings removes the tasks stored in the current browser. This project does not claim to provide real-time team collaboration yet.

## Project structure

```
app/                 Next.js App Router page, layout, and global styles
lib/tasks.ts         Task types, validation, filtering, date, and progress helpers
tests/               Unit tests for task utilities
.github/workflows/    Continuous integration workflow
```

## License

No license has been selected. All rights reserved by default.
