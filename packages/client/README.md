# @theatre/client

React SPA for [Theatre](../../README.md), a movie-tracking application. Talks
to `@theatre/server` over its REST API, with `@theatre/shared` as the single
contract.

## Stack

- React 19 + Vite, TypeScript
- React Router 7 (hash router)
- Plain React Context + hooks — no state-management or data-fetching library
- Zod (same major as `@theatre/shared`) for response validation and form input

## Structure

```
src/
├── api/          # one typed module per endpoint family (meta, users, movies, watchlists)
├── app/          # App: router, providers, layout
├── components/   # shared UI (ErrorElement)
├── features/     # feature folders: auth/, landing/, movies/, statistics/
├── hooks/        # useApi — generic data loading for GET-style requests
└── index.css     # hand-rolled CSS, no framework
```

Conventions:

- API modules are the only place that calls `fetch`. Responses are
  runtime-validated with Zod, so a contract change fails with a clear parse
  error instead of surfacing as a rendering bug.
- JSON turns the shared schemas' `Date` fields into ISO strings, so each API
  module derives a _wire schema_ from the shared schema (`.extend` with
  `z.iso.datetime()`) instead of weakening the shared contract.
- Forms validate payloads with the shared input schemas before sending —
  client-side errors match what the server would return (auth forms, and
  the add/edit movie form, whose edit mode sends `null` to clear a field,
  matching `movieUpdateSchema`'s nullish semantics).
- List state (filters, sort, page) lives in the URL query string; the page
  renders from parsed URL params, so views survive refresh and back/forward.
- Data loading goes through `useApi(fetcher, key)` (`src/hooks/useApi.ts`):
  loading/error/data + `reload()`, latest-request-wins when the key changes.
  Mutations (e.g. the watchlist toggle) call the API then `reload()` to
  re-read authoritative state instead of flipping local flags.
- Keys that produce personal data (`userRating`, `inWatchlist`) include the
  auth `status` from `useAuth()` (e.g. `` `${status}:${query}` ``), so lists
  and details refetch when the session state changes — otherwise rows loaded
  while anonymous would show stale personal fields after login.

## Authentication

The server keeps all tokens in httpOnly cookies (`theatre.jwt` access,
`theatre.refresh` refresh); nothing token-related is reachable from JS.

- Every request sends `credentials: "include"` (see `src/api/client.ts`).
- On a 401 from a protected endpoint, `authFetch` performs one refresh and
  replays the request. Refreshes are single-flighted: the server rotates the
  refresh cookie on every call, so concurrent refreshes would revoke each
  other — overlapping 401s share one in-flight call.
- Session state lives in `AuthProvider` (`src/features/auth/AuthContext.tsx`);
  on mount it probes `GET /users`. A window-focus/visibility keep-alive
  refreshes proactively, because the server degrades an expired access token
  to anonymous on public endpoints instead of answering 401.
- Register auto-logs-in (the server returns 201 + cookies); logout clears
  local session state even if the server call fails.

## Testing

The suite (`npm test -w @theatre/client`, Vitest, no database needed)
covers the churn-resistant layers: the API modules' wire-schema parsing
(canned server responses; a contract change that breaks the client fails
with a parse error here), pre-send payload validation, `apiFetch`'s 204
handling and `authFetch`'s refresh-once-then-replay with single-flight
refresh, the `useApi` hook (latest-request-wins, key-change refetch,
error capture), and pure helpers. Component/page tests are deliberately
deferred while the UI is still changing; when they arrive they should
query by role/label, never by class name — and snapshot tests are not
used at all.

## Development

```bash
npm install                     # from repo root: one install for all workspaces
npm run dev -w @theatre/server  # API on :3000
npm run dev -w @theatre/client  # Vite on :5173 (predev builds @theatre/shared)
```

Configuration is read from the repo-root `.env` (Vite only exposes
`VITE_*`-prefixed variables):

| Variable       | Purpose                               |
| -------------- | ------------------------------------- |
| `VITE_API_URL` | API origin the browser calls directly |

There is no dev proxy: the API enables CORS for the dev origin
(`ALLOWED_ORIGINS` in the server's configuration), so both dev and production
call the API origin directly. Note the API is on a different port than the
SPA — same site for cookie purposes (`SameSite=Lax` holds), but the origin
must be allowlisted in `ALLOWED_ORIGINS`.

### Scripts

| Command              | Purpose                                                                |
| -------------------- | ---------------------------------------------------------------------- |
| `npm run dev`        | Vite dev server (rebuilds shared first)                                |
| `npm run build`      | Vite production bundle → `dist/` (prebuild compiles `@theatre/shared`) |
| `npm run preview`    | serve the production build locally                                     |
| `npm run typecheck`  | `tsc --noEmit` over main, node and test tsconfigs                      |
| `npm run test`       | Vitest suite (no database needed)                                      |
| `npm run test:watch` | Vitest in watch mode                                                   |
| `npm run ci`         | typecheck + test + build (what CI runs)                                |

## Deployment

`Dockerfile` builds the static bundle and serves it from nginx with an SPA
fallback (`nginx.conf`); `VITE_API_URL` is passed as a build arg so the API
origin is baked in at build time. Built from the repo root so the shared
contract compiles in — see the root `docker-compose.yml`.
