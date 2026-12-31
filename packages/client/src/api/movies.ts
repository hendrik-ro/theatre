// Typed API client for the movies endpoints. List and detail are
// public; cookies still travel along, so authed users get their
// personal userRating filled in by the server.
import { z } from "zod";
import {
  RATINGS,
  movieInputSchema,
  movieRatedSchema,
  movieRatingInputSchema,
  movieSchema,
  movieUpdateSchema,
  moviesPaginatedSchema,
  movieRatingSchema,
  type MovieQuery,
  type RatingValue,
} from "@theatre/shared";
import { apiFetch, authFetch } from "./client.js";

// All selectable rating values, derived once from the shared bounds.
// Used by every rating UI (row popup, detail page) so the control can
// never drift from the contract.
export const RATING_VALUES: number[] = Array.from(
  { length: RATINGS.max - RATINGS.min + 1 },
  (_, i) => i + RATINGS.min,
);

// JSON serialization turns the shared schemas' Date fields into ISO
// strings; derive wire variants instead of weakening the shared
// contract (same approach as users.ts).
const isoDateTime = z.iso.datetime();

// Plain movie, as returned by POST/PATCH.
export const apiMovieSchema = movieSchema.extend({
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

// Rated movie (list rows, detail): derives from the plain wire schema,
// mirroring how movieRatedSchema extends movieSchema in the contract.
export const apiMovieRatedSchema = movieRatedSchema.extend({
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export const apiMoviesPaginatedSchema = moviesPaginatedSchema.extend({
  movies: z.array(apiMovieRatedSchema),
});

// Rating row, as returned by PUT /movies/:movieId/rating: the identity
// fields from movieRatingSchema plus the row's ISO timestamps.
export const apiRatingSchema = movieRatingSchema.extend({
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export type ApiMovie = z.infer<typeof apiMovieSchema>;
export type ApiMovieRated = z.infer<typeof apiMovieRatedSchema>;
export type ApiMoviesPaginated = z.infer<typeof apiMoviesPaginatedSchema>;
export type ApiRating = z.infer<typeof apiRatingSchema>;

// Query values arrive URL-encoded. Undefined means "unset" and is
// skipped; null is a real filter value ("no genre"/"no year") and
// round-trips as the literal "null", which the shared query schema
// maps back to null on parse.
export function serializeMovieQuery(query: MovieQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    params.set(key, value === null ? "null" : String(value));
  }
  return params.toString();
}

export function fetchMovies(
  query: MovieQuery = {},
): Promise<ApiMoviesPaginated> {
  const qs = serializeMovieQuery(query);
  return apiFetch<unknown>(qs ? `/movies?${qs}` : "/movies").then((data) =>
    apiMoviesPaginatedSchema.parse(data),
  );
}

export function fetchMovie(movieId: string): Promise<ApiMovieRated> {
  return apiFetch<unknown>(`/movies/${movieId}`).then((data) =>
    apiMovieRatedSchema.parse(data),
  );
}

// Create/update require an authenticated user; authFetch transparently
// refreshes an expired access token once before giving up. The
// functions are async so payload-validation failures reject like any
// other error (matching users.ts); payloads are validated with the
// shared input schemas so invalid data never leaves the browser — the
// forms convention.
export async function addMovie(input: unknown): Promise<ApiMovie> {
  const payload = movieInputSchema.parse(input);
  return authFetch<unknown>("/movies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((data) => apiMovieSchema.parse(data));
}

export async function updateMovie(
  movieId: string,
  update: unknown,
): Promise<ApiMovie> {
  z.uuid().parse(movieId);
  const payload = movieUpdateSchema.parse(update);
  return authFetch<unknown>(`/movies/${movieId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((data) => apiMovieSchema.parse(data));
}

// Rate a movie: the server upserts on (userId, movieId), so first rating
// and changing the rating are the same call. The rating is validated
// against the shared bounds before sending.
export async function rateMovie(
  movieId: string,
  rating: RatingValue["rating"],
): Promise<ApiRating> {
  z.uuid().parse(movieId);
  const payload = movieRatingInputSchema.parse({ rating });
  return authFetch<unknown>(`/movies/${movieId}/rating`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((data) => apiRatingSchema.parse(data));
}

// Remove the caller's rating; the server delete is idempotent (204 even
// when no rating existed), so no client-side existence check is needed.
export async function removeRating(movieId: string): Promise<void> {
  z.uuid().parse(movieId);
  await authFetch(`/movies/${movieId}/rating`, {
    method: "DELETE",
  });
}

// Delete a movie; requires an admin or super role server-side
// (requireAdmin), and the UI only offers the button to those roles.
// Ratings and watchlist entries cascade on the database side. Answers
// 204, which apiFetch resolves to undefined.
export async function deleteMovie(movieId: string): Promise<void> {
  z.uuid().parse(movieId);
  await authFetch(`/movies/${movieId}`, { method: "DELETE" });
}
