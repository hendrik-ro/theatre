# @theatre/client

React SPA for [Theatre](../../README.md), using `@theatre/server` over REST and
`@theatre/shared` as the API contract.

## Stack

- React 19 + Vite + TypeScript; React Router 7 (hash router)
- Plain Context/hooks; no state-management or data-fetching library
- Zod for response and form validation; hand-rolled CSS

## Features

- Register/login/logout, session restore, and transparent token refresh
- Movie list with URL-backed filters/sort/pagination, sortable headers, and detail
- Landing-page statistics with a clickable genre heat map
- Watchlist page and optimistic add/remove toggles in rows and on detail
- Add/edit forms with shared validation; admin/super delete with confirmation
- One-to-ten ratings in a row popup and on the detail page

## Structure

```text
src/
├── api/          # typed endpoint modules: meta, users, movies, watchlists
├── app/          # router, providers, layout
├── components/   # ConfirmDialog, ErrorElement
├── features/     # auth/, landing/, movies/, statistics/
├── hooks/        # useApi, useDialog
├── utils/        # display formatting
├── main.tsx      # entry point
└── index.css     # design tokens and component styles
```

## Conventions

- API modules are the only fetch callers and runtime-validate responses. Date
  fields use derived ISO wire schemas; date-free modules parse shared schemas
  directly, and watchlists reuse movie pagination. See
  `packages/shared/README.md` for the row-versus-wire contract.
- `apiFetch` resolves 204 mutations to `undefined`; callers must not call
  `.json()` on those responses.
- Forms validate with shared input schemas before sending. Movie edit sends
  `null` to clear fields, matching `movieUpdateSchema`.
- List request state (filters, sort, page) comes from URL params, so requests
  survive refresh and back/forward navigation. The debounced search input also
  keeps local typing state.
- Feature loading uses `useApi`: loading/error/data, `reload()`, `updateData()`,
  and latest-request-wins. Watchlist toggles patch optimistically and reload on
  failure; ratings reload for server-computed averages.
- Public movie list/detail keys include auth `status` for personal fields.
  Protected watchlist routes use `RequireAuth`; `AuthProvider` session bootstrap
  calls `fetchSelf()` directly.

## Authentication

Tokens stay in httpOnly cookies (`theatre.jwt`, `theatre.refresh`), and every
request sends `credentials: "include"`.

- `authFetch` refreshes once after a 401 and replays the request. Overlapping
  401s share one single-flight refresh rather than rotating concurrently. The
  server README owns token lifetimes and rotation rules.
- `AuthProvider` probes `GET /users` on mount. Focus/visibility keep-alive
  refreshes proactively because public endpoints treat an expired access token
  as anonymous instead of answering 401.
- Register returns 201 with auth cookies and auto-logs-in. Logout clears local
  session state even if the server call fails.

## Testing

The Vitest suite needs no database and is deliberately minimal for the
backend-focused portfolio policy in the root README. Coverage is illustrative,
not exhaustive:

- selected wire-schema parsing and pre-send payload validation;
- `apiFetch` 204 handling and single-flight `authFetch` refresh/replay;
- `useApi` request ordering, key changes, reload, `updateData`, and errors;
- pure helpers.

Not every API module or component has a dedicated test. Add focused regression
coverage for changes, query by role/label rather than class, and do not use
snapshots.

## Development

```bash
npm install                     # from repo root
npm run dev -w @theatre/server  # API on :3000
npm run dev -w @theatre/client  # Vite on :5173; predev builds shared
```

Configuration comes from the root `.env`:

| Variable       | Purpose                   |
| -------------- | ------------------------- |
| `VITE_API_URL` | Browser-facing API origin |

Vite exposes only variables prefixed with `VITE_`. There is no dev proxy: the
server must allow the SPA origin through
`ALLOWED_ORIGINS`. The API and SPA ports differ but remain same-site for
`SameSite=Lax` cookies.

### Scripts

Run these with `npm run <script> -w @theatre/client` from the root:

| Script                | Purpose                                              |
| --------------------- | ---------------------------------------------------- |
| `dev`                 | Vite dev server; predev builds shared                |
| `build`               | Production bundle in `dist/`; prebuild builds shared |
| `preview`             | Serve the production build locally                   |
| `typecheck`           | Check main, node, and test tsconfigs                 |
| `test` / `test:watch` | Run once / watch the database-free Vitest suite      |
| `ci`                  | Local typecheck + test + build aggregate             |

## Deployment

`Dockerfile` builds the static bundle from the repo root and nginx serves it with
SPA fallback. `VITE_API_URL` is a build arg baked into the bundle. Compose
publishes nginx on `CLIENT_PORT` (8080 in `.env.example`).

The root README owns compose and remote-deployment settings, including the
localhost default and required public API/CORS/HTTPS changes.
