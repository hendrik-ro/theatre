# AGENTS.md

Monorepo for Theatre, a movie-tracking app: Express/PostgreSQL REST API
(`@theatre/server`), React SPA (`@theatre/client`), and shared Zod API
contract (`@theatre/shared`). Each package has its own README with details;
this file covers what an agent needs to work here safely.

## Commands

Run from the repo root unless noted. npm workspaces: one `npm install` at the root covers all packages.

| Task                          | Command                                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Lint everything               | `npm run lint` (oxlint, root config `.oxlintrc.json`)                                                                                     |
| Format                        | `npm run format` / check with `npm run format:check` (Prettier)                                                                           |
| Typecheck                     | `npm run typecheck` (builds `@theatre/shared`, then all workspaces)                                                                       |
| Local CI aggregate            | `npm run ci` at root (not identical to GitHub Testing; also run `npm run format:check`), or per workspace `npm run ci -w @theatre/server` |
| Server unit/integration tests | `npm test -w @theatre/server`                                                                                                             |
| Client tests                  | `npm test -w @theatre/client` (deliberately minimal; no database; pure node + jsdom)                                                      |
| Server dev server             | `npm run dev -w @theatre/server` (tsx watch, builds shared first)                                                                         |
| Client dev server             | `npm run dev -w @theatre/client` (Vite)                                                                                                   |
| Full stack in containers      | `podman compose up -d --build` (local full stack, including client)                                                                       |

Server tests hit a real PostgreSQL (`theatre_test` database, dropped/recreated/migrated at startup; config in `packages/server/vitest.config.ts` and `tests/globalSetup.ts`) — a reachable local Postgres is required; participating files reset tables in per-test hooks, and dev data is never touched. Production deploys use Docker/Dockerfiles and local containers prefer podman; GitHub CI uses its hosted PostgreSQL service, not Podman.

Client tests are intentionally minimal because this is a backend-focused portfolio project. Add focused regression coverage for client changes rather than building an exhaustive component/page suite.

## Layout

- `packages/server` — Express API (the project's focus): routes → middleware → controllers → `src/db/queries` → Drizzle ORM → Postgres.
- `packages/client` — React 19 + Vite SPA.
- `packages/shared` — Zod schemas + inferred types; the single API contract both sides import. Consumers compile against `dist/`, so rebuild it (`npm run build -w @theatre/shared`) after changing shared files.

## Conventions

- ESM only. Server imports use NodeNext resolution: relative imports need explicit `.js` extensions.
- Contract changes go in `@theatre/shared` first; derive row/input/update schemas via `pick`/`extend` from canonical field schemas rather than re-declaring fields.
- Controllers never contain SQL — all queries live in `src/db/queries/`. For new lookup code, not-found is data: queries return `undefined` and controllers map it to 404. Some existing user queries throw `HttpError` directly.
- Database constraints are enforced at the DB level; when adding constraints, register their names in `CONSTRAINT_MESSAGES` (`src/middleware/errorHandler.ts`). Unregistered constraints use the generic fallback.
- Migrations are generated with `npm run generate -w @theatre/server` (drizzle-kit), committed, and reviewed — never hand-edited.
- Errors: async handlers route through the central `errorHandler`; its responses serialize as `{ "message": string }`. Directly handled endpoints such as health can have their own error shape.
- When working with library APIs (Drizzle, React Router, Vite, Zod, Express), prefer verifying current usage via the context7 MCP tools over recalling from memory.
- Validation: domain field validation lives in `@theatre/shared` schemas; the server also validates configuration and route identifiers such as UUIDs.
- Client API modules (`packages/client/src/api/`) are the only fetch callers; they runtime-validate responses, deriving wire schemas for shared `Date` fields because JSON serializes dates as ISO strings. Mutations answering 204 have no body — `apiFetch` (`packages/client/src/api/client.ts`) resolves them to `undefined`; don't call `.json()` on them.
- Feature data fetching goes through `src/hooks/useApi.ts`; `AuthProvider` session bootstrap is the exception. Public list/detail keys that surface personal data include the auth `status`. Deterministic mutations can patch cached data with `updateData()`; forms validate with the shared input schemas before sending.
