# BuildTogether — Architecture

## System overview

BuildTogether has two operating paths: a local-first demo that works without credentials, and an authenticated collaboration path backed by Supabase.

```mermaid
flowchart TD
  U[Browser UI] --> M[Workspace and task domain logic]
  M --> L{Supabase configured?}
  L -->|No| D[Local demo state and browser persistence]
  L -->|Yes| A[Supabase Auth session]
  A --> R[Postgres tables]
  R --> P[Row Level Security policies]
  M --> Q[Authorized task and workspace queries]
  Q --> R
  R --> RT[Supabase Realtime]
  RT --> U
  I[Invite code flow] --> V[Server-side database function]
  V --> P
```

## Responsibilities

- `app/`: Next.js application shell, authenticated workspace lifecycle, navigation, and task-board experience.
- `components/`: interactive local demo and reusable UI components.
- `lib/tasks.ts`: task-domain operations and derived task views.
- `lib/shared-workspace.ts`: shared-workspace helpers and data contracts.
- `lib/supabase/`: browser/server Supabase client setup.
- `supabase/migrations/`: schema, indexes, row-level security, and privileged invite/workspace functions.
- `tests/`: unit tests for task rules, local demo behavior, and shared-workspace helpers.

## Authorization model

The browser uses the public Supabase publishable/anon key. Database row-level security is the authorization boundary for workspace membership and task access. Invite redemption and privileged workspace operations are performed through database functions designed to validate membership and invite state. Never place a Supabase service-role key in a `NEXT_PUBLIC_*` variable or client bundle.

## Realtime model

The app subscribes to changes for the active workspace and refreshes the corresponding shared state. Realtime delivery depends on Supabase project configuration and network availability; unit tests do not prove production multi-user behavior or database policy correctness against a live project.

## Operating modes and limits

- **Local demo:** browser-persisted state, no account or shared synchronization.
- **Shared workspace:** requires Supabase environment variables, the included migration, and Auth redirect configuration.
- Invitations are code-based and time-limited. The current product does not include chat, file uploads, billing, or a comprehensive role-management interface.
