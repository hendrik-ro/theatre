// Movies list: the URL query string is the single source of truth for
// filters, sort and page, so list state survives refresh, works with
// back/forward, and is shareable.
import { useRef, useState } from "react";
import {
  genres,
  movieQuerySchema,
  type Genre,
  type MovieQuery,
} from "@theatre/shared";
import { useSearchParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { fetchMovies, serializeMovieQuery } from "../../api/movies";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../auth/AuthContext";
import {
  MoviesPagination,
  MoviesTable,
  withWatchlistFlag,
  type MovieSortKey,
} from "./MovieTable";
import { genreLabel } from "../../utils/format";

// Invalid manual URLs (e.g. ?page=abc) degrade to defaults instead of
// crashing the page.
function queryFromParams(params: URLSearchParams): MovieQuery {
  const parsed = movieQuerySchema.safeParse(Object.fromEntries(params));
  return parsed.success ? parsed.data : {};
}

// createdAt/updatedAt have no table column, so they get these buttons
// in the filter bar. Default direction: newest first (desc), flipping
// on repeat clicks — same interaction as the column headers.
const DATE_SORTS: Array<{ label: string; sortBy: MovieSortKey }> = [
  { label: "last added", sortBy: "createdAt" },
  { label: "last updated", sortBy: "updatedAt" },
];

export default function MoviesPage() {
  const [params, setParams] = useSearchParams();
  const query = queryFromParams(params);
  // The key includes the session status: personal fields on the rows
  // (userRating, inWatchlist) change with login/logout, so the list must
  // refetch when auth state flips. The one cost is a second fetch on
  // first load when the session probe resolves after the page mounts.
  const { status } = useAuth();
  const { data, error, loading, reload, updateData } = useApi(
    () => fetchMovies(query),
    `${status}:${serializeMovieQuery(query)}`,
  );

  // Any filter change resets to page 1 (patch.page wins when paging).
  function updateQuery(patch: Partial<MovieQuery>) {
    const parsed = movieQuerySchema.safeParse({ ...query, page: 1, ...patch });
    if (parsed.success) {
      setParams(serializeMovieQuery(parsed.data));
    }
  }

  // Debounced search: fire 300 ms after the last keystroke. The timer
  // lives in a ref and is reset in the event handler, so no timer
  // state ends up in an effect.
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [search, setSearch] = useState(query.search ?? "");
  function onSearchChange(value: string) {
    setSearch(value);
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    searchTimer.current = setTimeout(() => {
      updateQuery({ search: value || undefined });
    }, 300);
  }

  const hasFilters =
    query.search !== undefined ||
    query.genre !== undefined ||
    query.year !== undefined ||
    query.sortBy !== undefined;

  return (
    <section className="moviesPage">
      <h2>Movies</h2>

      {status === "authenticated" && (
        <div>
          <Link to="/movies/new" className="btn btn-lg">
            Add a movie
          </Link>
        </div>
      )}

      <div className="movieFilters">
        <input
          type="search"
          placeholder="Search by name…"
          aria-label="Search by name"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select
          aria-label="Filter by genre"
          value={query.genre === null ? "null" : (query.genre ?? "")}
          onChange={(e) => {
            const value = e.target.value;
            // "" clears the filter, "null" filters movies without a
            // genre; anything else is a member of the shared `genres`
            // array the options are rendered from.
            updateQuery({
              genre:
                value === ""
                  ? undefined
                  : value === "null"
                    ? null
                    : (value as Genre),
            });
          }}
        >
          <option value="">All genres</option>
          <option value="null">No genre</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>
              {genreLabel(genre)}
            </option>
          ))}
        </select>
        {/* Uncontrolled: commits on blur/Enter; key remounts it when the
            URL's year changes (e.g. back navigation). */}
        <input
          type="number"
          key={query.year ?? ""}
          placeholder="Year"
          aria-label="Filter by year"
          defaultValue={query.year ?? ""}
          onBlur={(e) =>
            updateQuery({
              year: e.target.value === "" ? undefined : Number(e.target.value),
            })
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span className="sortByLabel">Sort by:</span>
        {DATE_SORTS.map(({ label, sortBy }) => {
          const active = query.sortBy === sortBy;
          // Effective order falls back to the server default (asc).
          const order = query.order ?? "asc";
          return (
            <button
              key={sortBy}
              type="button"
              className={active ? "btn btn-active" : "btn"}
              aria-pressed={active}
              title={`Sort by ${label}`}
              onClick={() =>
                updateQuery({
                  sortBy,
                  order: active ? (order === "asc" ? "desc" : "asc") : "desc",
                })
              }
            >
              {label}
              {active && (order === "asc" ? " ↑" : " ↓")}
            </button>
          );
        })}
        {hasFilters && (
          <button type="button" className="btn" onClick={() => setParams("")}>
            Clear
          </button>
        )}
      </div>

      {error ? (
        <p>
          Could not load movies: {error.message}{" "}
          <button type="button" className="btn" onClick={reload}>
            Retry
          </button>
        </p>
      ) : loading ? (
        <p>Loading…</p>
      ) : data ? (
        data.movies.length === 0 ? (
          <p>
            {data.total === 0 && !hasFilters
              ? "No movies in the library yet."
              : "No movies match the current filters."}
          </p>
        ) : (
          <>
            <MoviesTable
              movies={data.movies}
              sort={{ by: query.sortBy, order: query.order }}
              onSort={(by, order) => updateQuery({ sortBy: by, order })}
              actions={
                status === "authenticated"
                  ? {
                      // Optimistic row patch — no refetch on toggle.
                      onWatchlistChange: (movieId, inWatchlist) =>
                        updateData((page) =>
                          withWatchlistFlag(page, movieId, inWatchlist),
                        ),
                      // Rating reloads: the average is server-computed.
                      onChanged: reload,
                    }
                  : undefined
              }
            />
            <MoviesPagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPage={(page) => updateQuery({ page })}
            />
          </>
        )
      ) : null}
    </section>
  );
}
