# AGENTS.md

Theatre is an npm-workspaces monorepo: Express/PostgreSQL API
(`@theatre/server`), React SPA (`@theatre/client`), and shared Zod contract
(`@theatre/shared`). Package READMEs own technical details; this file keeps
agent-critical commands and safeguards short.

## Commands

Run from the repo root; one root `npm install` covers all workspaces.

| Task               | Command                                                                     |
| ------------------ | --------------------------------------------------------------------------- |
| Format / lint      | `npm run format` / `npm run format:check` / `npm run lint`                  |
| Typecheck          | `npm run typecheck` (builds shared first)                                   |
| Tests              | `npm test` or `npm test -w @theatre/server` / `npm test -w @theatre/client` |
| Local CI aggregate | `npm run ci`                                                                |
| Local full stack   | `podman compose up -d --build`                                              |

Root `npm run ci` is not identical to GitHub Testing; also run
`npm run format:check`. Server tests require local PostgreSQL: `globalSetup`
drops/recreates/migrates `theatre_test` at startup. Never target dev data or run
server test commands concurrently; see `packages/server/README.md` for resets.
Local containers prefer podman; GitHub CI uses its hosted PostgreSQL service.

Client tests are intentionally minimal for this backend-focused portfolio. Add
focused regression coverage, not a broad component suite; see the root and
client READMEs.

## Conventions

- ESM only; server relative imports use NodeNext resolution and explicit `.js`
  extensions.
- Start contract changes in `@theatre/shared`: compose row/input/update shapes
  from canonical field schemas, using `pick`/`extend` for object subsets and
  extensions. Export through the barrel and rebuild `dist`; see
  `packages/shared/README.md`.
- Controllers contain no SQL; queries live in `src/db/queries/`. New lookups
  return `undefined` for not-found so controllers map it to 404; some existing
  user queries are exceptions.
- Generate migrations with `npm run generate -w @theatre/server`; commit and
  review them, never hand-edit. Register new constraint names/messages in
  `CONSTRAINT_MESSAGES`.
- Async errors use the central `errorHandler` and its `{ "message": string }`
  shape. Domain validation lives in shared; the server also validates config and
  route UUIDs.
- Prefer context7 MCP documentation over recall for Drizzle, React Router, Vite,
  Zod, and Express APIs.
- Client API modules are the only fetch callers. Follow
  `packages/client/README.md` for wire schemas, 204 handling, `useApi`, auth
  keys, optimistic updates, and shared-schema form validation.
