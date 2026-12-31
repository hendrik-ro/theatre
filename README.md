# Theatre

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](LICENSE.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-6DA55F?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Testing](https://github.com/hendrik-ro/theatre/actions/workflows/testing.yml/badge.svg)](https://github.com/hendrik-ro/theatre/actions/workflows/testing.yml)

Theatre is a movie-tracking app — a shared library where users add, browse, and
watchlist movies, rate them, and compare ratings. It is a backend-focused
portfolio project with a complete, deployable React front end demonstrating the
stack end to end.

The npm-workspaces monorepo keeps package documentation next to the code:

| Package           | Documentation                                            | Build                  | Contents                                        |
| ----------------- | -------------------------------------------------------- | ---------------------- | ----------------------------------------------- |
| `@theatre/server` | [`packages/server/README.md`](packages/server/README.md) | `tsc -b`; Node process | Express/PostgreSQL API, auth, database, testing |
| `@theatre/client` | [`packages/client/README.md`](packages/client/README.md) | Vite bundle; nginx     | React SPA features, structure, testing          |
| `@theatre/shared` | [`packages/shared/README.md`](packages/shared/README.md) | `tsc -b` → `dist/`     | Zod API contract and inferred types             |

## Portfolio Focus

The project demonstrates the engineering around the feature code:

- **Layered backend** — thin routes, controllers without SQL, a dedicated query
  layer, and centralized error handling.
- **Hand-built authentication** — Argon2, rotating JWT access/refresh tokens in
  httpOnly cookies, role-based authorization, hashed refresh tokens, and an
  atomic first-super bootstrap.
- **Data and contract integrity** — PostgreSQL/Drizzle migrations and constraints
  alongside a shared Zod contract; relevant database CHECK literals reuse shared
  constants.
- **Real testing** — server query and HTTP tests run against PostgreSQL. Client
  tests are deliberately minimal and focus on the contract, API layer, and hooks
  rather than exhaustive UI coverage because backend engineering is the portfolio
  focus.
- **Automated delivery** — husky/commitlint, semantic-release, Dockerfiles, and a
  root compose file for the local full stack.

## Tech Stack

All packages use TypeScript and ECMAScript modules. Root tooling covers npm
workspaces, oxlint, Prettier, husky/commitlint, and semantic-release.

- **Shared:** Zod schemas and inferred types for users, movies, ratings, genres,
  and metadata.
- **Server:** Express, PostgreSQL/Drizzle, Argon2, jsonwebtoken, Helmet, Vitest,
  and supertest.
- **Client:** React 19, Vite, React Router 7 (hash router), plain Context/hooks,
  typed runtime-validated API modules, and nginx for production.

## Architecture

```text
Browser (React SPA) ──REST/JSON──▶ Express API ──Drizzle ORM──▶ PostgreSQL
client ──────────────▶ @theatre/shared ◀────────────── server
```

Within the API, requests travel through routes → middleware → controllers →
queries → Drizzle. The client and server depend on the shared contract, never on
each other.

All packages are ECMAScript modules. The server uses NodeNext resolution with
explicit `.js` relative imports and runs compiled output directly on Node.js;
Vite uses bundler resolution for the client. Shared consumers compile against
`dist/`. See the package READMEs for implementation details.

## Development

```bash
npm install                          # one install for all workspaces
cp .env.example .env                 # then fill in the JWT secrets
podman compose up -d --build         # Postgres + migrations + API + client

# Or without containers (requires reachable PostgreSQL):
npm run dev -w @theatre/server
npm run dev -w @theatre/client
npm run test -w @theatre/server
```

Configuration lives in the root `.env`; see `.env.example`. Shared tooling
(oxlint, Prettier, commitlint/husky) lives at the root; Vitest, Drizzle Kit, and
Vite live in their owning packages. Server/client development builds shared
first.

Useful checks are `npm run format:check`, `npm run lint`, `npm run typecheck`,
and `npm test`. Package scripts and agent-specific safeguards are listed in
[AGENTS.md](AGENTS.md).

## Deployment

Each deployable has a Dockerfile built from the repo root so `@theatre/shared`
compiles into the image. Compose starts Postgres, one-shot migrations, the API,
and the nginx client; services can also be deployed independently.

Postgres has a healthcheck that gates migration and the API. Migration must
complete successfully before the API starts, and the client starts after the API.
The compose file also publishes the API and client on their configured host ports.

The supplied defaults target **localhost**, not a remote VPS. Remote deployment
must adjust the client build's `VITE_API_URL` to a publicly reachable API origin,
allow the client origin in `ALLOWED_ORIGINS`, and use HTTPS for Secure auth
cookies. See the client and server READMEs for image-specific details.

## CI/CD

- **Testing:** pull requests, pushes to `main`, and manual dispatches run format
  checking, lint, typecheck, and Vitest. Server tests use a PostgreSQL service;
  client tests need no database. Pull requests also run commitlint.
- **Dependency audit:** production dependencies are audited on pull requests and
  pushes to `main`.
- **Release:** pushes to `main` run semantic-release under a GitHub App token;
  manual dispatch is also available.

Root `npm run ci` is a local aggregate of workspace `ci` scripts, lint, and
commitlint—not an exact reproduction of GitHub Testing. Run
`npm run format:check` separately as well.

## Roadmap

| Stage            | Status                                                                  | Next                                                                                                      |
| ---------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1. Server core   | Done: auth, sessions, movies, ratings, watchlists, and query/HTTP tests | —                                                                                                         |
| 2. Shared models | Done: users, movies, ratings, genres, and metadata                      | Extend the contract with new domains                                                                      |
| 3. Admin tools   | Done: revoke, promote, and demote                                       | Govern movie create/edit; currently any authenticated user can do both, while delete requires admin/super |
| 4. New features  | Next                                                                    | Series, seasons, and episodes                                                                             |
| 5. Client        | Done: auth, browsing, statistics, watchlist, and write/rating flows     | Keep coverage minimal per the portfolio policy above                                                      |

The proposed Series model keeps TV programs separate from movies and structures
them into seasons and episodes. Episodes would be rateable individually; series
and season ratings would derive from episode averages rather than stored ratings.

## Versioning

Semantic Release uses Conventional Commits and maintains one **root release
version**, published through tags and GitHub Releases—no manual version bumps.
It updates `CHANGELOG.md`, `package.json`, and `package-lock.json`, then commits
with `[skip ci]`. Private workspace package versions are not independently
released. A dedicated GitHub App token pushes release commits to protected
`main`.

## Development Approach

- **Server:** implement by hand, then review and refine with AI in repeated
  design/review cycles.
- **Client:** implement with AI, then review and correct manually in repeated
  implementation/review cycles.

This keeps human control over backend design while using the client as the
counterpart AI-assisted implementation exercise.

## License

AGPL-3.0 — see [LICENSE.md](LICENSE.md) for details.
