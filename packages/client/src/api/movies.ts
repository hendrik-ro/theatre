// Typed API client for the movies endpoints. List and detail are
// public; cookies still travel along, so authed users get their
// personal userRating filled in by the server.
import { z } from "zod";
import {
  movieRatedSchema,
  moviesPaginatedSchema,
  type MovieQuery,
} from "@theatre/shared";
import { apiFetch } from "./client.js";

// JSON serialization turns the shared schemas' Date fields into ISO
// strings; derive wire variants instead of weakening the shared
// contract (same approach as users.ts).
const isoDateTime = z.iso.datetime();

export const apiMovieRatedSchema = movieRatedSchema.extend({
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export const apiMoviesPaginatedSchema = moviesPaginatedSchema.extend({
  movies: z.array(apiMovieRatedSchema),
});

export type ApiMovieRated = z.infer<typeof apiMovieRatedSchema>;
export type ApiMoviesPaginated = z.infer<typeof apiMoviesPaginatedSchema>;

// Query values arrive URL-encoded; serialize skips null/undefined so
// unset filters simply vanish from the query string.
export function serializeMovieQuery(query: MovieQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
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
