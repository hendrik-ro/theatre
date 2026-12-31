# @theatre/server

Express/PostgreSQL REST API for [Theatre](../../README.md), a movie-tracking
application.

## Architecture

Request lifecycle:

```
helmet → cors → express.json
├─ GET /health (public)
└─ requestLogger
   ├─ GET /meta (public)
   └─ authenticateJWT → /admin | /users | /movies
      → controllers → queries → Drizzle ORM → PostgreSQL
```

`GET /health` is registered before the request logger and authentication.
`/meta` is public and registered before `authenticateJWT`; the middleware then
runs for `/admin`, `/users`, and `/movies`. Async handler rejections flow to
the central `errorHandler`.

Layered structure:

| Layer       | Path               | Responsibility                                          |
| ----------- | ------------------ | ------------------------------------------------------- |
| Routes      | `src/routes/`      | HTTP surface only: paths, methods, middleware           |
| Middleware  | `src/middleware/`  | Optional auth, per-route guards, central error handling |
| Controllers | `src/controllers/` | Request handling and status codes                       |
| Queries     | `src/db/queries/`  | All SQL; validation of identifiers                      |
| Schema      | `src/db/schema/`   | Table definitions (schema-as-code for Drizzle)          |

Layer rules:

- Controllers contain no SQL; they translate HTTP to query calls and back.
- Not-found is usually data: lookup queries return `undefined` and controllers
  map it to 404. Some existing user queries throw `HttpError` directly, and
  mutation queries may return `void`; new lookup code should prefer the
  controller-mapping pattern.
- Domain field validation happens in `@theatre/shared`; this package
  additionally validates configuration and route identifiers such as UUIDs.

### Authentication middleware

`authenticateJWT` is optional and runs for `/admin`, `/users`, and `/movies`.
A valid access token (Bearer header or cookie) resolves `req.user`. A missing,
invalid, or expired access token leaves the request unauthenticated; public
routes can therefore succeed anonymously, while per-route guards decide whether
authentication is required. Refresh tokens are verified separately by
`POST /users/refresh`.

| Guard          | Effect                                         |
| -------------- | ---------------------------------------------- |
| `requireAuth`  | 401 unless `req.user`                          |
| `requireAdmin` | 401 unauthenticated, 403 unless admin or super |
| `requireSuper` | 401 unauthenticated, 403 unless super          |

### Error handling

`asyncHandler` forwards async rejections to the central `errorHandler`, which
maps failures to JSON responses:

| Condition                                  | Status       |
| ------------------------------------------ | ------------ |
| Zod validation error, malformed JSON       | 400          |
| Postgres CHECK violation (23514)           | 400          |
| Refresh token required / invalid / expired | 401          |
| Authentication required by a route guard   | 401          |
| Role required                              | 403          |
| Resource not found                         | 404          |
| Postgres FK violation (23503)              | 404          |
| Postgres unique violation (23505)          | 409          |
| Body over 16 kB                            | 413          |
| Unhandled                                  | 500 (logged) |

Central-handler errors serialize as `{ "message": string }`; the directly
handled health failure instead returns `{ status, db }`. Database constraint
violations use constraint-specific text when registered in `CONSTRAINT_MESSAGES`
(`src/middleware/errorHandler.ts`) and a generic fallback otherwise. When a
schema adds or renames a constraint, register its name and message here.

## API

All bodies and responses are JSON. Mounted at `index.ts`. Shared row schemas
use `Date` objects internally; JSON responses serialize timestamps as ISO
strings, which is why the client derives separate wire schemas.

### Health

| Method + path | Auth   | Response                                      |
| ------------- | ------ | --------------------------------------------- |
| `GET /health` | public | 200 `{ status, db }`, 503 when DB unreachable |

### Metadata

| Method + path | Auth   | Response                                                                |
| ------------- | ------ | ----------------------------------------------------------------------- |
| `GET /meta`   | public | 200 `MetaData`: `{ movieCount, moviesPerYear, moviesPerGenre, genres }` |

The `year` or `genre` value within a bucket can be `null` for movies without
that field.

### Users

| Method + path                      | Auth           | Success                                                       |
| ---------------------------------- | -------------- | ------------------------------------------------------------- |
| `POST /users/register`             | public         | 201 `{ user }`, sets auth cookies                             |
| `POST /users/login`                | public         | 200 `{ user }`, sets auth cookies                             |
| `POST /users/refresh`              | refresh cookie | 200 `{ message }`, rotates token pair                         |
| `POST /users/logout`               | user           | 200 `{ message }`, revokes the calling device's refresh token |
| `POST /users/logout_all`           | user           | 204, revokes all of the user's refresh tokens                 |
| `PATCH /users`                     | user           | 200 `user` (self-update)                                      |
| `GET /users`                       | user           | 200 `{ user }` (self)                                         |
| `GET /users/watchlist`             | user           | 200 `MoviesPaginated`, self-scoped                            |
| `POST /users/watchlist/:movieId`   | user           | 204, idempotent                                               |
| `DELETE /users/watchlist/:movieId` | user           | 204, idempotent                                               |

`GET /users/watchlist` accepts the same query parameters as `GET /movies`,
including their authentication requirements.

### Movies

| Method + path                    | Auth           | Success                    |
| -------------------------------- | -------------- | -------------------------- |
| `GET /movies`                    | public         | 200 `MoviesPaginated`      |
| `POST /movies`                   | user           | 201 `Movie`                |
| `GET /movies/:movieId`           | public         | 200 `MovieRated`, 404      |
| `PATCH /movies/:movieId`         | user           | 200 `Movie`, 404           |
| `DELETE /movies/:movieId`        | admin or super | 204                        |
| `PUT /movies/:movieId/rating`    | user           | 200 `Rating` (upsert), 404 |
| `DELETE /movies/:movieId/rating` | user           | 204                        |

Movie list/detail responses always include `userRating` and `inWatchlist`.
Authenticated callers receive their own values; anonymous callers receive
`userRating: null` and `inWatchlist: false`. `GET /movies` supports:

| Parameter       | Type         | Notes                                                                                                        |
| --------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `page`, `limit` | int          | limit capped at 100, default 20                                                                              |
| `genre`         | enum or null | exact match against the genre list, or `null` for movies without a genre                                     |
| `year`          | int or null  | exact match, or `null` for movies without a year                                                             |
| `sortBy`        | enum         | name, year, runtime, genre, averageRating, userRating, createdAt, updatedAt; nullable columns sort null last |
| `order`         | enum         | asc (default) / desc; secondary sort on id keeps order deterministic                                         |
| `averageRating` | int          | minimum average, from 1 to 10                                                                                |
| `userRating`    | int          | exact rating, from 1 to 10; requires an authenticated user, 400 otherwise                                    |
| `search`        | string       | case-insensitive substring on name, max 100 chars                                                            |

`sortBy=userRating` also requires an authenticated user and answers 400
otherwise. The current query schema accepts `null` only for `genre` and `year`.

Paginated responses are `{ movies, page, limit, total, totalPages }`.

### Admin

Role model: super is bootstrap-only (first user) and permanent — no route
writes a super's role, and there is intentionally no recovery path for a lost
super account. Admins grow the admin set; only supers shrink it.

| Method + path                  | Auth           | Success                                                     |
| ------------------------------ | -------------- | ----------------------------------------------------------- |
| `PATCH /admin/promote/:userId` | admin or super | 200 `user` (role → admin), 400 already admin, 404           |
| `PATCH /admin/demote/:userId`  | super          | 200 `user` (role → user), 400 not an admin, 404             |
| `DELETE /admin/revoke/:userId` | admin or super | 204, revokes all of the target's refresh tokens, idempotent |

## Authentication scheme

- Password hashing: Argon2id (32 MB memory, time cost 3, parallelism 4).
- Token pair: access JWT (15 min) + refresh JWT (7 days), separate secrets,
  enforced token types. Access is accepted as cookie (`theatre.jwt`) or Bearer
  header; the refresh token travels only as cookie (`theatre.refresh`).
  Cookies are httpOnly, SameSite=Lax, Secure in production.
- Refresh tokens are stored as SHA-256 hashes, one per device/session, so a
  user can be logged in from several devices at once. Every login and refresh
  issues a new row; rotation revokes the presented token before the replacement
  is issued, and a sequential replay is rejected. Logout revokes only the
  calling device's token; `logout_all` (and a password change) revokes every
  token of the user. Outstanding access JWTs are stateless and stay valid until
  natural expiry.
- The first registered user becomes super (admin-tier) via an atomic bootstrap
  claim in the same transaction as the insert; no seed script exists. See
  [Admin](#admin) for the role model.

## Database

PostgreSQL, accessed through Drizzle ORM. Tables:

| Table            | Purpose                                                |
| ---------------- | ------------------------------------------------------ |
| `users`          | credentials, role (user/admin/super), timestamps       |
| `refresh_tokens` | active refresh tokens, one per device/session (hashed) |
| `movies`         | catalog entries incl. optional year, runtime, genre    |
| `movie_ratings`  | one rating (1–10) per user per movie, composite PK     |
| `watchlists`     | one row per user per movie, composite PK               |
| `bootstrap`      | first-admin claim flag                                 |

Integrity (unique keys, composite primary keys, CHECK constraints) is
enforced at the database level; relevant CHECK literals are derived from
`@theatre/shared` constants. Migrations are generated with
`drizzle-kit generate`, committed, and applied by `npm run db:migrate` (the
Docker deployment runs them as a one-shot container before the app starts).

## Development

Requires Node.js 24 and a reachable PostgreSQL instance.

```bash
npm install                 # from repo root: one install for all workspaces
cp .env.example .env        # then fill in the secrets
npm run dev                 # tsx watch, builds @theatre/shared first
```

### Configuration

Source: `src/config.ts` (Zod-validated, loaded from the repo-root `.env`).

| Variable                       | Required | Purpose                                       |
| ------------------------------ | -------- | --------------------------------------------- |
| `NODE_ENV`                     | yes      | development / production / test               |
| `SERVER_PORT`                  | yes      | HTTP port                                     |
| `ALLOWED_ORIGINS`              | yes      | comma-separated CORS allowlist                |
| `POSTGRES_USER/HOST/PORT/DB`   | no       | defaults to `postgres@localhost:5432/theatre` |
| `POSTGRES_PASSWORD`            | no       | defaults to `postgres`                        |
| `JWT_SECRET`, `REFRESH_SECRET` | yes      | ≥ 32 chars each                               |

### Scripts

| Command                       | Purpose                                          |
| ----------------------------- | ------------------------------------------------ |
| `npm run dev`                 | tsx watch (rebuilds shared first)                |
| `npm run build`               | tsc -b (includes shared via project reference)   |
| `npm run start`               | run built output (`dist/index.js`)               |
| `npm run test` / `test:watch` | Vitest suite                                     |
| `npm run typecheck`           | tsc --noEmit over main, node, and test tsconfigs |
| `npm run generate`            | drizzle-kit migration generation                 |
| `npm run migrate`             | drizzle-kit migration CLI                        |
| `npm run db:migrate`          | apply migrations through `src/db/migrate.ts`     |
| `npm run ci`                  | typecheck + test (local workspace aggregate)     |

## Testing

The suite runs against a real PostgreSQL instance in a dedicated database
(`theatre_test`). `globalSetup` drops, recreates, and migrates it once at
startup, with a refusal to target non-local hosts. Participating files truncate
tables in per-test hooks via `resetDB`; the database remains after the run until
the next setup. Development and production data are never touched.

```bash
npm test
```

Coverage spans the query layer (`tests/db/`) and HTTP surface (`tests/http/`),
with the latter running supertest against the exported `app`. It includes happy
paths, auth gates, and validation cases across the API, with focused coverage of
the auth cookie lifecycle (register, login, refresh rotation, logout revocation),
multi-device session isolation (per-device logout, logout-all, cross-user
isolation), and admin role management (promote/demote/revoke, including the
super invariants). It does not assert every validation case for every endpoint.

## Conventions

- ESM throughout: NodeNext module resolution, explicit `.js` extensions on
  relative imports.
- Adding a table: schema in `src/db/schema/`, migration via drizzle-kit, a
  barrel entry in `src/db/index.ts`, error-handler entries for new constraint
  names.
