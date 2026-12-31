# Theatre

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](LICENSE.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-6DA55F?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Testing](https://github.com/hendrik-ro/theatre/actions/workflows/testing.yml/badge.svg)](https://github.com/hendrik-ro/theatre/actions/workflows/testing.yml)

Theatre is a movie-tracking app — a shared library where users add, browse, and
watchlist movies, rate them, and compare their ratings with others. It is built
as a portfolio project: the focus is on backend engineering, with the client
providing a complete, deployable front end so the whole stack can be shown end
to end.

The code is organized as an npm-workspaces monorepo, with each package owning
its own focused documentation:

| Package           | Path                                   | Build                                   | Contents                                                                           |
| ----------------- | -------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| `@theatre/server` | [`packages/server/`](packages/server/) | `tsc -b`, runs as a Node process        | Express/PostgreSQL REST API — endpoints, architecture, auth scheme, testing, setup |
| `@theatre/client` | [`packages/client/`](packages/client/) | Vite bundle served by nginx             | React SPA — features, structure, setup                                             |
| `@theatre/shared` | [`packages/shared/`](packages/shared/) | consumed at build time by both packages | Zod schemas and inferred TypeScript models — the API contract used by both sides   |

## Why a Portfolio Project

The project demonstrates the full life of a production-minded web service — not
just feature code, but the surrounding engineering:

- **Deliberate backend design** — a layered REST API with thin routes,
  controllers free of SQL, a dedicated query layer, and a central error handler
  mapping every failure mode to consistent JSON responses
- **Authentication from scratch** — Argon2 password hashing, a JWT
  access/refresh token pair with rotation in HTTP-only cookies, enforced token
  types, refresh tokens stored only as hashes (one per device/session, revoked
  per device or all at once), role-based authorization (user / admin / super),
  and a race-free first-admin bootstrap claimed in the same
  transaction as the first user record — no seed script, no auth framework;
  the scheme is implemented by hand
- **Real data integrity** — PostgreSQL with Drizzle ORM, schema-as-code,
  generated and reviewable SQL migrations, and API validation working alongside
  database constraints (unique keys, composite primary keys, CHECK constraints)
- **A single source of truth for the API contract** — Zod schemas in the shared
  package define users, movies, ratings, genres, and metadata. Client and server
  derive types and runtime validation from them, and the database schema reuses
  relevant shared constants for CHECK constraints, keeping the layers aligned
- **Testing against a real database** — a comprehensive server integration
  and unit test suite (Vitest + supertest) exercising the API surface end to
  end against a live PostgreSQL instance in CI — complemented by a
  deliberately minimal client suite (Vitest + Testing Library) pinning
  wire-contract parsing, the API layer's refresh/replay behavior, and the
  data-loading hook without needing a database. Client tests stay focused on
  the backend contract rather than exhaustive component coverage because
  this is a backend-focused portfolio project
- **Automated releases** — Conventional Commits enforced by husky and
  commitlint; semantic-release cuts versions, updates the changelog, and
  publishes GitHub releases with no manual version bumps
- **Containerized** — each deployable ships its own Dockerfile (built from the
  repo root, so the shared contract compiles in); a root docker-compose file
  orchestrates Postgres, one-shot migrations, the API, and the client for local
  full-stack use. Remote deployment requires public API, CORS, and TLS
  configuration rather than the supplied localhost defaults

## Tech Stack

All packages are written in TypeScript as ECMAScript modules and share the same
workspace-level tooling conventions: npm workspaces, oxlint for linting,
Prettier for formatting, husky + commitlint for commit discipline, and
semantic-release for versioning.

**Shared** (the API contract)

- Zod schemas with inferred TypeScript types (users, movies, ratings, genres, and metadata)

**Server** (the focus)

- Express.js on Node.js
- PostgreSQL with Drizzle ORM and drizzle-kit migrations
- Zod for env config and request validation
- argon2 + jsonwebtoken for auth
- Vitest + supertest for integration tests
- helmet security headers

**Client**

- React 19 + Vite, React Router 7 (hash router)
- Plain React Context + hooks — no state-management or data-fetching library
- Cookie-based auth with transparent refresh-on-401 and focus/visibility
  keep-alive, single-flighted
- Typed API client modules that runtime-validate responses against
  `@theatre/shared` wire schemas
- List request state (filters, sort, page) held in the URL
- Deliberately minimal Vitest + Testing Library suite: contract parsing, API
  layer, and hook tests
- Production image served by nginx with SPA fallback

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                           Browser                            │
│  ┌──────────────────────────────┐                              │
│  │  React SPA (Context + hooks) │── REST/JSON ────┐            │
│  └──────────────────────────────┘                              │
└─────────────────────────────────────────────────│────────────┘
                                                  ▼
┌──────────────────────────────────────────────────────────────┐
│ Express API server                                           │
│ routes → middleware (JWT auth) → controllers → queries       │
│                                                           │  │
│                                                           ▼  │
│                                     Drizzle ORM ──► Postgres │
└──────────────────────────────────────────────────────────────┘
```

### Workspace layout

```
theatre/
├── package.json         # workspaces + shared tooling
├── tsconfig.base.json   # shared compiler settings
└── packages/
    ├── server/
    ├── client/
    └── shared/
```

### Dependency direction

Shared code — the API contract — lives in `@theatre/shared`. The client and
server packages both depend on it and never on each other:

```
client ──▶ shared ◀── server
```

Both sides therefore compile against the same type and schema definitions,
keeping the client and server consistent through the shared package.

### Module system

All packages are ECMAScript modules (`"type": "module"`).

- **server**: compiled with TypeScript's `NodeNext` resolution; relative
  imports carry explicit `.js` extensions, and the output runs directly on
  Node.js.
- **client**: bundled by Vite, which resolves imports at bundling time
  (`bundler` resolution).

## Development

```bash
npm install                          # one install for all workspaces
cp .env.example .env                 # then fill in the JWT secrets
podman compose up -d --build         # Postgres + migrations + API + client

# or without containers (needs a reachable PostgreSQL instance):
npm run dev -w @theatre/server
npm run dev -w @theatre/client
npm run test -w @theatre/server
```

Shared tooling lives at the root (oxlint, Prettier, commitlint + husky);
package-specific tooling (Vitest, Drizzle Kit, Vite) lives in the owning
package. Environment configuration lives in a root-level `.env`; see
`.env.example` for the expected variables.

## Deployment

Client and server are separate deployables built from the same repo. One
root-level `docker-compose.yml` orchestrates the stack locally; each
deployable's `Dockerfile` builds from the repo root (`build.context: .`),
which is what lets the server image compile `@theatre/shared` alongside
itself. Services can also be deployed independently.

- **server** — multi-stage Docker build; migrations run as a separate one-shot
  container before the app starts.
- **client** — Vite production build served by nginx.
- **postgres** — managed by the compose file, with a healthcheck gating the
  migrate and app services.

The supplied compose defaults target localhost. A remote deployment must adjust
the client build's `VITE_API_URL` to a publicly reachable API origin, allow the
client origin in `ALLOWED_ORIGINS`, and use HTTPS so the Secure auth cookies work.

## CI/CD

- **Testing** — on pull requests, pushes to main, and manual dispatches:
  format check, lint, typecheck, and the Vitest suites — the server's against a
  real PostgreSQL service, the client's deliberately minimal suite
  (contract parsing, API layer, hooks) database-free. Pull requests also run
  commitlint
- **Dependency audit** — `npm audit` against production dependencies, on pull
  requests and pushes to main
- **Release** — on push to main: Semantic Release under a GitHub App token
  (see Versioning); manual re-runs via `workflow_dispatch`

Root `npm run ci` is a local aggregate of workspace `ci` scripts, lint, and
commitlint, not an exact reproduction of GitHub Testing; run
`npm run format:check` separately as well.

## Roadmap

The rebuild of the project in this monorepo is ongoing and broken into stages:

1. **Server development** — rebuilt in small logical steps; work is done
   mostly by hand:
   - users & authentication — done, covered by the test suites
   - session management — done: one refresh token per device/session, revoked
     per device (logout), all at once (logout from all devices), and on
     password change; rotation revokes the presented token before replacement,
     and sequential replay rejection is covered by tests
   - movies — done: schema, queries, pagination/filtering/sorting, and CRUD
     routes
   - ratings — movie ratings done as a `movies` sub-resource
     (`PUT|DELETE /movies/:movieId/rating`); see the domain-scoped ratings
     model in `@theatre/shared`
   - HTTP end-to-end test suite (supertest) — done
   - watchlists — done as a self-scoped slice of the movies query
     (`GET|POST|DELETE /users/watchlist[/:movieId]`)
2. **Shared models** — declaring the API contract as Zod schemas, by hand;
   users, movies, ratings, genres, and metadata are in place
3. **Admin tools** — done: revoke a user's refresh tokens, promote a user to
   admin, demote an admin to user (super only); remaining: govern movie writes
   (currently any authenticated user may create and edit movies, only admins
   delete — to be finalized with the roles rework)
4. **New features** — once parity with the previous implementation is
   reached, starting with a Series data model — TV programs, separate from
   movies, structured into seasons and episodes. Episodes are rateable
   individually (`episode_ratings`, mirroring `movie_ratings`); series and
   season ratings are derived as the average of their episodes' ratings, not
   stored or settable
5. **Client development** — done: the React SPA rebuilt on top of the finished
   server and shared contract (AI-driven implementation with manual review) —
   typed API client, cookie-based auth (register/login/logout with transparent
   refresh and focus/visibility keep-alive), movies browsing (list with
   URL-backed filters/sort/pagination, sortable headers, detail page),
   landing-page statistics with a clickable genre heat map, watchlist
   (authenticated `/watchlist` page and optimistic add/remove toggles in list
   rows and on the detail page), movie write flows (add/edit form validated
   against the shared schemas; admin/super delete with confirmation), rating
   (1–10 controls in a row popup and on the detail page, backed by the ratings
   sub-resource), and a deliberately minimal client test suite (contract
   parsing, API layer, useApi hook, helpers). Client component coverage is
   intentionally minimal for this backend-focused portfolio. The new-features
   stage (4) is next

## Versioning

Semantic Release on Conventional Commits: the project carries a single root
release version, published as tags and GitHub Releases, with `CHANGELOG.md`
updated and committed with `[skip ci]` — no manual version bumps. Private
workspace package versions are not independently released. The release commit
is pushed by a dedicated GitHub App token, which is also what allows writing
to the protected main branch.

## Development Approach

The two main components are deliberately built with opposite AI-assisted
workflows:

- **Server** — implement by hand, review with AI: each feature is designed and
  written manually, then reviewed by an AI assistant for bugs, edge cases, and
  improvements, and refined in a repeated cycle
- **Client** — AI implements, review by hand: each feature is implemented by an
  AI assistant, then reviewed and corrected manually, and refined in a repeated
  cycle

The backend is the heart of the project, so it is built with full human control
over the design and implementation; the client is supporting infrastructure for
demonstrating the backend, so it serves as the counterpart exercise in
AI-driven implementation.

## License

AGPL-3.0 — see [LICENSE.md](LICENSE.md) for details.
