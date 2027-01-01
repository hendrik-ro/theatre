# @theatre/shared

Single source of truth for the [Theatre](../../README.md) API contract: Zod
schemas and inferred TypeScript types consumed by both server and client.

## Contents

| Module                  | Exports                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `src/models/users.ts`   | Row and registration/login/self-update schemas, roles, public-user type                 |
| `src/models/movies.ts`  | Row/input/update/query schemas, paginated/rated shapes, separate `moviesMetaDataSchema` |
| `src/models/meta.ts`    | `metaDataSchema` and `MetaData` for `GET /meta`                                         |
| `src/models/genres.ts`  | Genre list and schema                                                                   |
| `src/models/ratings.ts` | `RATINGS` and row/input/query schemas                                                   |
| `src/index.ts`          | Public barrel; consumers import from `@theatre/shared`                                  |

The barrel is authoritative. For example, `ratingSchema` is not re-exported and
is unavailable to package consumers. The separate `moviesMetaDataSchema` is not
used by the current `/meta` endpoint or client.

`genres`, `userRoles`, `RATINGS`, `FIRST_MOVIE_YEAR`, and `MOVIE_RUNTIME` also
source relevant server CHECK literals. Other constants, including `MOVIE_NAME`,
are API-side constraints unless the database schema explicitly reuses them.

## Usage

```ts
import { movieQuerySchema, type Movie } from "@theatre/shared";
```

The package resolves to `dist/`, built with `tsc -b`: types come from
`dist/index.d.ts`, and runtime imports from `dist/index.js`. Shared row schemas
use `Date` objects; JSON serializes them as ISO strings, so consumers derive wire
schemas instead of expecting `z.date()` to match a response.

### Derivation pattern

Canonical field schemas hold constraints. Row schemas compose them; input,
update, and query schemas reuse them with suitable optionality/nullability.
Strict subsets and extensions use `pick` and `extend`:

```ts
// Canonical DB row; field schemas hold the actual constraints.
export const ratingSchema = z.object({
  userId,
  movieId,
  rating,
  createdAt,
  updatedAt,
});

// DB-write shape, then HTTP input (ids come from URL/token).
export const movieRatingSchema = ratingSchema.pick({
  userId: true,
  movieId: true,
  rating: true,
});
export const movieRatingInputSchema = movieRatingSchema.pick({ rating: true });
```

This derivation, consumer type checks, and wire-schema tests help prevent drift.

### Query strings

`movieQuerySchema` coerces numeric fields and validates enums. For `genre`,
`year`, and `averageRating`, `"null"` becomes `null` (match absent values) and
`""` becomes `undefined`. Other fields do not accept `"null"` as null. Invalid
declared values are rejected; unrecognized keys are stripped by the plain
`z.object`.

The server parses query strings with this schema. The client builds them from
`MovieQuery` with `serializeMovieQuery()` in `src/api/movies.ts`.

## Adding a Model

1. Declare field schemas with constraints but no optionality; compose
   row/input/update shapes with `optional`, `nullable`, and `pick`.
2. Name domain artifacts after their tables (`movieRatings`, future
   `episodeRatings`).
3. Export public schemas/types from `src/index.ts`.
4. Reuse relevant constants for server CHECK constraints and register new
   constraint names/messages with the error handler; see
   `packages/server/README.md`.

## Development

| Script      | Purpose                  |
| ----------- | ------------------------ |
| `build`     | `tsc -b` → `dist/`       |
| `typecheck` | `tsc -p tsconfig.json`   |
| `ci`        | Run the shared typecheck |

Consumers compile against `dist/`, not source. Server/client `predev`, client
`prebuild`, and root `typecheck` rebuild it automatically; otherwise run
`npm run build -w @theatre/shared` after changes.
