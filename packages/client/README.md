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
├── components/   # shared UI (ConfirmDialog, ErrorElement)
├── features/     # feature folders: auth/, landing/, movies/, statistics/
├── hooks/        # useApi — data loading/cache patching; useDialog — dialog plumbing
├── utils/        # shared display formatting
├── main.tsx      # application entry point
└── index.css     # hand-rolled CSS, no framework
```

Conventions:

- API modules are the only place that calls `fetch`. Responses are
  runtime-validated with Zod, so a contract mismatch produces a clear parse
  error instead of surfacing as a rendering bug.
- JSON turns the shared schemas' `Date` fields into ISO strings, so API modules
  exposing those fields derive _wire schemas_ with `z.iso.datetime()` instead
  of weakening the shared contract. Date-free modules parse the shared schema
  directly, and watchlists reuse the movie pagination wire schema.
- Forms validate payloads with the shared input schemas before sending —
  client-side errors match what the server would return (auth forms, and
  the add/edit movie form, whose edit mode sends `null` to clear a field,
  matching `movieUpdateSchema`'s nullish semantics).
- List request state (filters, sort, page) lives in the URL query string and is
  derived from parsed URL params, so requests survive refresh and
  back/forward navigation. The debounced search input separately keeps local
  state while typing.
- Feature data loading goes through `useApi(fetcher, key)`
  (`src/hooks/useApi.ts`): loading/error/data + `reload()` + `updateData()`,
  with latest-request-wins when the key changes. Deterministic mutations such
  as watchlist toggles patch cached data optimistically and reload on failure;
  ratings reload after success to re-read server-computed averages.
- Public movie list/detail keys that produce personal data (`userRating`,
  `inWatchlist`) include the auth `status` from `useAuth()` (e.g.
  `` `${status}:${query}` ``), so they refetch when the session state changes.
  Protected watchlist routes rely on `RequireAuth` instead. Session bootstrap
  in `AuthProvider` calls `fetchSelf()` directly rather than using `useApi`.

## Authentication

The server keeps all tokens in httpOnly cookies (`theatre.jwt` access,
`theatre.refresh` refresh); nothing token-related is reachable from JS.

- Every request sends `credentials: "include"` (see `src/api/client.ts`).
- On a 401 from a protected endpoint, `authFetch` performs one refresh and
  replays the request. Refreshes are single-flighted so overlapping 401s share
  one in-flight call rather than concurrently rotating the same refresh token.
  The server rejects sequential replay of a rotated token.
- Session state lives in `AuthProvider` (`src/features/auth/AuthContext.tsx`);
  on mount it probes `GET /users`. A window-focus/visibility keep-alive
  refreshes proactively, because the server degrades an expired access token
  to anonymous on public endpoints instead of answering 401.
- Register auto-logs-in (the server returns 201 + cookies); logout clears
  local session state even if the server call fails.

## Testing

The suite (`npm test -w @theatre/client`, Vitest, no database needed) is
deliberately minimal because Theatre is a backend-focused portfolio project
(see the root `README.md`). It concentrates on the backend contract and client
infrastructure rather than exhaustive UI coverage:

- selected API wire-schema parsing and pre-send payload validation;
- `apiFetch`'s 204 handling and `authFetch`'s refresh-once-then-replay with
  single-flight refresh;
- `useApi` (latest-request-wins, key-change refetch, manual reload,
  `updateData`, and error capture);
- pure helpers.

Coverage is illustrative, not exhaustive: not every API module or component has
a dedicated test. Add focused regression coverage when changing client behavior
or the contract instead of building a broad component/page suite. Tests should
query by role/label, never by class name; snapshot tests are not used.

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
| `npm run ci`         | typecheck + test + build (local workspace aggregate)                   |

## Deployment

`Dockerfile` builds the static bundle and serves it from nginx with an SPA
fallback (`nginx.conf`); `VITE_API_URL` is passed as a build arg so the API
origin is baked in at build time. Built from the repo root so the shared
contract compiles in — see the root `docker-compose.yml`.

The supplied compose file uses `http://localhost:${SERVER_PORT}` for local
use. A remote deployment must adjust that build arg to the publicly reachable
API origin, rebuild the client, and configure the server's `ALLOWED_ORIGINS`
accordingly.
