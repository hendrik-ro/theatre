# @theatre/server

Express/PostgreSQL REST API for [Theatre](../../README.md).

## Architecture

```text
helmet → cors → express.json
├─ GET /health (public)
└─ requestLogger
   ├─ GET /meta (public)
   └─ authenticateJWT → /admin | /users | /movies
      → controllers → queries → Drizzle ORM → PostgreSQL
```

| Layer       | Path               | Responsibility                           |
| ----------- | ------------------ | ---------------------------------------- |
| Routes      | `src/routes/`      | HTTP surface, paths, methods, middleware |
| Middleware  | `src/middleware/`  | Optional auth, guards, central errors    |
| Controllers | `src/controllers/` | Request handling and status codes        |
| Queries     | `src/db/queries/`  | SQL and identifier validation            |
| Schema      | `src/db/schema/`   | Drizzle table definitions                |

Controllers contain no SQL. New lookups return `undefined` for not-found so
controllers map it to 404; some existing user queries throw `HttpError` directly,
and mutations may return `void`.

Domain validation lives in `@theatre/shared`; the server also validates config
and route UUIDs. Async rejections flow to the central `errorHandler`.

### Authentication Middleware

`authenticateJWT` is optional and runs for `/admin`, `/users`, and `/movies`.
A valid Bearer/cookie access token resolves `req.user`. Missing, invalid, or
expired access tokens leave the request anonymous; public routes can succeed,
while guards decide whether authentication is required. Refresh tokens are
verified separately by `POST /users/refresh`.

| Guard          | Effect                                      |
| -------------- | ------------------------------------------- |
| `requireAuth`  | 401 unless `req.user`                       |
| `requireAdmin` | 401 unauthenticated; 403 unless admin/super |
| `requireSuper` | 401 unauthenticated; 403 unless super       |

### Error Handling

| Condition                                | Status       |
| ---------------------------------------- | ------------ |
| Zod validation error or malformed JSON   | 400          |
| Postgres CHECK violation (23514)         | 400          |
| Refresh token required/invalid/expired   | 401          |
| Authentication required by a route guard | 401          |
| Role required                            | 403          |
| Resource not found                       | 404          |
| Postgres FK violation (23503)            | 404          |
| Postgres unique violation (23505)        | 409          |
| Body over 16 kB                          | 413          |
| Unhandled                                | 500 (logged) |

Central-handler errors serialize as `{ "message": string }`; health's direct 503
returns `{ status, db }`. Registered constraints use specific messages from
`CONSTRAINT_MESSAGES`; others use a generic fallback. Register new or renamed
constraint names and messages there.

## API

All bodies and responses are JSON. Shared row schemas use `Date` internally;
JSON timestamps are ISO strings. See `packages/shared/README.md` for the
row-versus-wire contract.

### Utility Endpoints

| Method + path | Auth   | Response                                                                |
| ------------- | ------ | ----------------------------------------------------------------------- |
| `GET /health` | public | 200 `{ status, db }`; 503 when DB unreachable                           |
| `GET /meta`   | public | 200 `MetaData`: `{ movieCount, moviesPerYear, moviesPerGenre, genres }` |

Within metadata buckets, the `year` or `genre` value can be `null` for movies
without that field.

### Users

| Method + path                      | Auth           | Success                                                   |
| ---------------------------------- | -------------- | --------------------------------------------------------- |
| `POST /users/register`             | public         | 201 `{ user }`, sets auth cookies                         |
| `POST /users/login`                | public         | 200 `{ user }`, sets auth cookies                         |
| `POST /users/refresh`              | refresh cookie | 200 `{ message }`, rotates token pair                     |
| `POST /users/logout`               | user           | 200 `{ message }`, revokes calling device's refresh token |
| `POST /users/logout_all`           | user           | 204, revokes all user refresh tokens                      |
| `PATCH /users`                     | user           | 200 `user` (self-update)                                  |
| `GET /users`                       | user           | 200 `{ user }` (self)                                     |
| `GET /users/watchlist`             | user           | 200 `MoviesPaginated`, self-scoped                        |
| `POST /users/watchlist/:movieId`   | user           | 204, idempotent                                           |
| `DELETE /users/watchlist/:movieId` | user           | 204, idempotent                                           |

`GET /users/watchlist` accepts the same query parameters and their auth rules as
`GET /movies` (for example, `userRating`); the watchlist endpoint itself always
requires an authenticated user.

### Movies

| Method + path                    | Auth        | Success                    |
| -------------------------------- | ----------- | -------------------------- |
| `GET /movies`                    | public      | 200 `MoviesPaginated`      |
| `POST /movies`                   | user        | 201 `Movie`                |
| `GET /movies/:movieId`           | public      | 200 `MovieRated`, 404      |
| `PATCH /movies/:movieId`         | user        | 200 `Movie`, 404           |
| `DELETE /movies/:movieId`        | admin/super | 204                        |
| `PUT /movies/:movieId/rating`    | user        | 200 `Rating` (upsert), 404 |
| `DELETE /movies/:movieId/rating` | user        | 204                        |

Movie list/detail responses always include `userRating` and `inWatchlist`.
Authenticated callers receive their own values; anonymous callers receive
`userRating: null` and `inWatchlist: false`.

| Parameter       | Type         | Notes                                                                                                        |
| --------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `page`, `limit` | int          | Limit capped at 100; default 20                                                                              |
| `genre`         | enum or null | Exact genre, or `null` for no genre                                                                          |
| `year`          | int or null  | Exact year, or `null` for no year                                                                            |
| `sortBy`        | enum         | name, year, runtime, genre, averageRating, userRating, createdAt, updatedAt; nullable columns sort null last |
| `order`         | enum         | asc (default) / desc; id breaks ties deterministically                                                       |
| `averageRating` | int or null  | Minimum average, 1–10, or `null` for unrated movies                                                          |
| `userRating`    | int          | Exact rating, 1–10; auth required, otherwise 400                                                             |
| `search`        | string       | Case-insensitive name substring, max 100 chars                                                               |

`sortBy=userRating` also requires auth and answers 400 otherwise. The schema
accepts `null` for `genre`, `year`, and `averageRating`. Unrecognized query keys
are stripped; invalid values for declared fields are rejected. Paginated
responses are `{ movies, page, limit, total, totalPages }`.

### Admin

Super is bootstrap-only and permanent; no route writes a super's role or
recovers a lost super account. Admins grow the admin set; only supers shrink it.

| Method + path                  | Auth        | Success                                           |
| ------------------------------ | ----------- | ------------------------------------------------- |
| `PATCH /admin/promote/:userId` | admin/super | 200 `user` (role → admin), 400 already admin, 404 |
| `PATCH /admin/demote/:userId`  | super       | 200 `user` (role → user), 400 not admin, 404      |
| `DELETE /admin/revoke/:userId` | admin/super | 204, revokes target's refresh tokens idempotently |

## Authentication Scheme

- Passwords use Argon2id (32 MB memory, time cost 3, parallelism 4).
- Access JWTs last 15 minutes; refresh JWTs last 7 days, with separate secrets
  and enforced token types. Access arrives by `theatre.jwt` cookie or Bearer
  header; refresh uses only the `theatre.refresh` cookie. Cookies are httpOnly,
  SameSite=Lax, and Secure in production.
- Refresh tokens are SHA-256 hashes, one per device/session. Login and refresh
  issue new rows; rotation atomically consumes the presented token and inserts
  its replacement in one transaction, so sequential and concurrent replay are
  rejected. Logout revokes the calling device; `logout_all` and password change
  revoke all user tokens. Outstanding access JWTs remain valid until natural
  expiry.
- The first registered user becomes super through an atomic claim in the same
  transaction as the user insert. No seed script exists; see [Admin](#admin).

## Database

| Table            | Purpose                                            |
| ---------------- | -------------------------------------------------- |
| `users`          | Credentials, role, timestamps                      |
| `refresh_tokens` | Hashed active tokens, one per device/session       |
| `movies`         | Catalog entries with optional year, runtime, genre |
| `movie_ratings`  | One 1–10 rating per user/movie, composite PK       |
| `watchlists`     | One row per user/movie, composite PK               |
| `bootstrap`      | First-admin claim flag                             |

Unique keys, composite PKs, and CHECK constraints enforce integrity; relevant
CHECK literals reuse `@theatre/shared` constants. Migrations are generated with
`drizzle-kit generate`, committed, and applied with `npm run db:migrate`. Docker
deployment runs them as a one-shot container before the app.

## Development

Requires Node.js 24 and reachable PostgreSQL.

```bash
npm install
cp .env.example .env        # then fill in the secrets
npm run dev -w @theatre/server
```

`src/config.ts` validates the root `.env`:

| Variable                       | Required | Purpose                                       |
| ------------------------------ | -------- | --------------------------------------------- |
| `NODE_ENV`                     | yes      | development / production / test               |
| `SERVER_PORT`                  | yes      | HTTP port                                     |
| `ALLOWED_ORIGINS`              | yes      | Comma-separated CORS allowlist                |
| `POSTGRES_USER/HOST/PORT/DB`   | no       | Defaults to `postgres@localhost:5432/theatre` |
| `POSTGRES_PASSWORD`            | no       | Defaults to `postgres`                        |
| `JWT_SECRET`, `REFRESH_SECRET` | yes      | At least 32 chars each                        |

### Scripts

Run these with `npm run <script> -w @theatre/server` from the root:

| Script                | Purpose                                               |
| --------------------- | ----------------------------------------------------- |
| `dev`                 | tsx watch; predev builds shared                       |
| `build`               | `tsc -b`, including the shared project reference      |
| `start`               | Run built `dist/index.js`                             |
| `test` / `test:watch` | Run once / watch the Vitest suite                     |
| `typecheck`           | Check main, node, and test tsconfigs without emitting |
| `generate`            | Generate a drizzle-kit migration                      |
| `migrate`             | drizzle-kit migration CLI                             |
| `db:migrate`          | Apply migrations through `src/db/migrate.ts`          |
| `ci`                  | Local typecheck + test aggregate                      |

## Deployment

The multi-stage Dockerfile builds shared and server code from the repo root.
Compose runs migrations as a one-shot container before the app, sets
`NODE_ENV=production`, overrides `POSTGRES_HOST=db` and `POSTGRES_PORT=5432`,
publishes `SERVER_PORT`, and mounts the logs volume at `/app/data`. The root
README owns client and remote-deployment settings.

## Testing

Run with `npm test -w @theatre/server`. The suite uses dedicated database
`theatre_test`: `globalSetup` drops/recreates/migrates it once at startup and
refuses non-local hosts. Participating files truncate tables in per-test hooks
via `resetDB`; the database remains until the next setup. Dev/prod data is never
touched, and test commands must not run concurrently.

Coverage spans `tests/db/` and supertest HTTP tests in `tests/http/`: happy paths,
auth gates, and validation cases across the API. Focused suites cover the auth
cookie lifecycle (register, login, refresh rotation, logout revocation),
multi-device isolation (per-device logout, logout-all, cross-user isolation), and
admin role management (promote/demote/revoke and super invariants). It does not
assert every validation case for every endpoint.

## Conventions

See [AGENTS.md](../../AGENTS.md) for ESM, migration, constraint, and error-handler
rules. When adding a table, also add its schema, generated migration, and database
barrel entry.
