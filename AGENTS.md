# AGENTS.md

Monorepo for Theatre, a movie-tracking app: Express/PostgreSQL REST API
(`@theatre/server`), React SPA (`@theatre/client`), and shared Zod API
contract (`@theatre/shared`). Each package has its own README with details;
this file covers what an agent needs to work here safely.

## Commands

Run from the repo root unless noted. npm workspaces: one `npm install` at the root covers all packages.

| Task                          | Command                                                                |
| ----------------------------- | ---------------------------------------------------------------------- |
| Lint everything               | `npm run lint` (oxlint, root config `.oxlintrc.json`)                  |
| Format                        | `npm run format` / check with `npm run format:check` (Prettier)        |
| Typecheck                     | `npm run typecheck` (builds `@theatre/shared`, then all workspaces)    |
| Full CI equivalent            | `npm run ci` at root, or per workspace `npm run ci -w @theatre/server` |
| Server unit/integration tests | `npm test -w @theatre/server`                                          |
| Client tests                  | `npm test -w @theatre/client` (no database needed; pure node + jsdom)  |
| Server dev server             | `npm run dev -w @theatre/server` (tsx watch, builds shared first)      |
| Client dev server             | `npm run dev -w @theatre/client` (Vite)                                |
| Full stack in containers      | `podman compose up -d --build` (README prefers podman)                 |

Server tests hit a real PostgreSQL (`theatre_test` database, created/dropped per run; config in `packages/server/vitest.config.ts` and `tests/globalSetup.ts`) — a reachable local Postgres is required; dev data is never touched. Production deploys use docker/Dockerfiles; local dev and CI prefer podman.

## Layout

- `packages/server` — Express API (the project's focus): routes → middleware → controllers → `src/db/queries` → Drizzle ORM → Postgres.
- `packages/client` — React 19 + Vite SPA.
- `packages/shared` — Zod schemas + inferred types; the single API contract both sides import. Consumers compile against `dist/`, so rebuild it (`npm run build -w @theatre/shared`) after changing shared files.

## Conventions

- ESM only. Server imports use NodeNext resolution: relative imports need explicit `.js` extensions.
- Contract changes go in `@theatre/shared` first; derive row/input/update schemas via `pick`/`extend` from canonical field schemas rather than re-declaring fields.
- Controllers never contain SQL — all queries live in `src/db/queries/`. Not-found is data: queries return `undefined`, controllers map to 404.
- Database constraints are enforced at the DB level; when adding constraints, register their names in `CONSTRAINT_MESSAGES` (`src/middleware/errorHandler.ts`).
- Migrations are generated with `npm run generate -w @theatre/server` (drizzle-kit), committed, and reviewed — never hand-edited.
- Errors: async handlers route through the central `errorHandler`; responses serialize as `{ "message": string }`.
- When working with library APIs (Drizzle, React Router, Vite, Zod, Express), prefer verifying current usage via the context7 MCP tools over recalling from memory.
- Validation: all field validation lives in `@theatre/shared` schemas; the server only validates configuration.
- Client API modules (`packages/client/src/api/`) are the only fetch callers; they runtime-validate responses with wire schemas derived from the shared schemas (JSON serializes dates as ISO strings, so `z.date()` never matches a response). Mutations answering 204 have no body — `apiFetch` (`packages/client/src/api/client.ts`) resolves them to `undefined`; don't call `.json()` on them. Data fetching goes through `src/hooks/useApi.ts` (keys that surface personal data include the auth `status`, so views refetch on login/logout); forms validate with the shared input schemas before sending.
