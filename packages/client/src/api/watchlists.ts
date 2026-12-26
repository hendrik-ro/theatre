// Typed API client for the watchlist endpoints. All routes require
// auth; authFetch transparently refreshes an expired access token once
// before giving up. The list response is the same MoviesPaginated shape
// the movies endpoints return, so its wire schema is reused — the
// contract lives in @theatre/shared either way.
import { z } from "zod";
import type { MovieQuery } from "@theatre/shared";
import { authFetch } from "./client.js";
import {
  apiMoviesPaginatedSchema,
  serializeMovieQuery,
  type ApiMoviesPaginated,
} from "./movies.js";

export function fetchWatchlist(
  query: MovieQuery = {},
): Promise<ApiMoviesPaginated> {
  const qs = serializeMovieQuery(query);
  return authFetch<unknown>(
    qs ? `/users/watchlist?${qs}` : "/users/watchlist",
  ).then((data) => apiMoviesPaginatedSchema.parse(data));
}

export function addToWatchlist(movieId: string): Promise<void> {
  z.uuid().parse(movieId); // ids come from parsed API data, but guard anyway
  return authFetch(`/users/watchlist/${movieId}`, {
    method: "POST",
  }).then(() => undefined);
}

export function removeFromWatchlist(movieId: string): Promise<void> {
  z.uuid().parse(movieId);
  return authFetch(`/users/watchlist/${movieId}`, {
    method: "DELETE",
  }).then(() => undefined);
}
