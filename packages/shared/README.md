# @theatre/shared

Single source of truth for the [Theatre](../../README.md) API contract: Zod
schemas and the TypeScript types derived from them. The server and the client
both consume this package and never each other, so both compile against the
same definitions.

## Contents

| Module                  | Exports                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/models/users.ts`   | Row schema, registration/login/self-update schemas, role list (`user`/`admin`/`super`), public-view type |
| `src/models/movies.ts`  | Row/input/update/query schemas, paginated and rated list shapes, separate `moviesMetaDataSchema`         |
| `src/models/meta.ts`    | `metaDataSchema` and `MetaData` for `GET /meta`                                                          |
| `src/models/genres.ts`  | Genre enum list and schema                                                                               |
| `src/models/ratings.ts` | Rating bounds (`RATINGS`), row/input/query schemas                                                       |
| `src/index.ts`          | Public barrel — consumers import from `@theatre/shared` only                                             |

The barrel is authoritative: not every module-level export is re-exported from
the package root. For example, `ratingSchema` is not available to package
consumers. The separate `moviesMetaDataSchema` in `models/movies.ts` is not used
by the current `/meta` endpoint or client.

The relevant shared constants — `genres`, `userRoles`, `RATINGS`,
`FIRST_MOVIE_YEAR`, and `MOVIE_RUNTIME` — also source the server's SQL CHECK
constraint literals. Other validation constants, including `MOVIE_NAME`, are
API-side constraints unless the database schema explicitly reuses them.

## Usage

```ts
import { movieQuerySchema, type Movie } from "@theatre/shared";
```

Resolves to `dist/` (types via `index.d.ts`, runtime via `index.js`), built
with `tsc -b`. The server uses NodeNext resolution; the client bundles with
Vite (`bundler` resolution).

### Derivation pattern

Canonical field schemas hold the constraints. Row schemas compose those fields;
input, update, and query schemas reuse them with the appropriate optionality or
nullability. Where a shape is a strict subset or extension of a row, `pick` and
`extend` express that relationship directly:

```ts
// DB row
export const ratingSchema = z.object({
  userId,
  movieId,
  rating,
  createdAt,
  updatedAt,
});

// DB-write shape: exactly the insertable fields
export const movieRatingSchema = ratingSchema.pick({
  userId: true,
  movieId: true,
  rating: true,
});

// HTTP input: rating travels in the body, ids via URL/token
export const movieRatingInputSchema = movieRatingSchema.pick({ rating: true });
```

Deriving shapes this way helps prevent drift between client, server, and
database; consumer type checks and wire-schema tests provide additional
protection.

### Query strings

`movieQuerySchema` coerces numeric fields and validates enum values. For
`genre` and `year` only, the literal `"null"` becomes `null` (meaning "match
absent values") and an empty string becomes `undefined`. Other fields do not
accept `"null"` as a null value. Invalid values for declared fields are
rejected; unrecognized query keys are stripped by the plain `z.object`.

Parse request query strings with this schema on the server. The client builds
them from `MovieQuery` with `serializeMovieQuery()` in `src/api/movies.ts`.

## Adding a model

1. Declare field schemas with constraints only (bounds, formats) — no
   optionality; compose row, input, and update schemas from them (`optional`,
   `nullable`, `pick`).
2. Name domain-scoped artifacts after their table (`movieRatings`,
   `episodeRatings` for the future series model) so sibling domains stay
   parallel.
3. Export schemas and types from `src/index.ts`.
4. On the server side, reuse relevant constants for CHECK constraints and
   register new constraint names and messages with the error handler. See
   `packages/server/README.md`.

## Development

```bash
npm run build        # tsc -b → dist/
npm run typecheck
```

Consumers compile against `dist/`, not source — rebuild after changing files
here. The server/client `predev` scripts, the client `prebuild` script, and the
repo-root `typecheck` script handle this automatically.
