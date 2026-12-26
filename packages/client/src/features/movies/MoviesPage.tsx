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
import { Link, useSearchParams } from "react-router-dom";
import { fetchMovies, serializeMovieQuery } from "../../api/movies";
import { useApi } from "../../hooks/useApi";

// Capitalize the genre enum values ("crime" → "Crime") for display.
function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// Invalid manual URLs (e.g. ?page=abc) degrade to defaults instead of
// crashing the page.
function queryFromParams(params: URLSearchParams): MovieQuery {
  const parsed = movieQuerySchema.safeParse(Object.fromEntries(params));
  return parsed.success ? parsed.data : {};
}

type SortBy = NonNullable<MovieQuery["sortBy"]>;

const SORT_OPTIONS = [
  ["name", "Name"],
  ["year", "Year"],
  ["runtime", "Runtime"],
  ["genre", "Genre"],
  ["averageRating", "Average rating"],
  ["userRating", "Your rating"],
  ["createdAt", "Added"],
  ["updatedAt", "Updated"],
] as const satisfies ReadonlyArray<[SortBy, string]>;

export default function MoviesPage() {
  const [params, setParams] = useSearchParams();
  const query = queryFromParams(params);
  const { data, error, loading, reload } = useApi(
    () => fetchMovies(query),
    serializeMovieQuery(query),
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
          value={query.genre ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            // Safe: every option value is a member of the shared
            // `genres` array the options are rendered from.
            updateQuery({ genre: value === "" ? undefined : (value as Genre) });
          }}
        >
          <option value="">All genres</option>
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
        <select
          aria-label="Sort by"
          value={query.sortBy ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            // Safe: option values come from SORT_OPTIONS, typed as
            // members of the shared sortBy enum.
            updateQuery({
              sortBy: value === "" ? undefined : (value as SortBy),
            });
          }}
        >
          <option value="">No sorting</option>
          {SORT_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {query.sortBy && (
          <button
            type="button"
            onClick={() =>
              updateQuery({
                order: query.order === "desc" ? "asc" : "desc",
              })
            }
          >
            {query.order === "desc" ? "↓ Desc" : "↑ Asc"}
          </button>
        )}
        {hasFilters && (
          <button type="button" onClick={() => setParams("")}>
            Clear
          </button>
        )}
      </div>

      {error ? (
        <p>
          Could not load movies: {error.message}{" "}
          <button type="button" onClick={reload}>
            Retry
          </button>
        </p>
      ) : loading ? (
        <p>Loading…</p>
      ) : data && data.movies.length === 0 ? (
        <p>
          {data.total === 0 && !hasFilters
            ? "No movies in the library yet."
            : "No movies match the current filters."}
        </p>
      ) : data ? (
        <>
          <table className="moviesTable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Year</th>
                <th>Runtime</th>
                <th>Genre</th>
                <th>Rating</th>
                <th>Yours</th>
              </tr>
            </thead>
            <tbody>
              {data.movies.map((movie) => (
                <tr key={movie.id}>
                  <td>
                    <Link to={`/movies/${movie.id}`}>{movie.name}</Link>
                  </td>
                  <td>{movie.year ?? "—"}</td>
                  <td>
                    {movie.runtime != null ? `${movie.runtime} min` : "—"}
                  </td>
                  <td>{movie.genre ? genreLabel(movie.genre) : "—"}</td>
                  <td>
                    {movie.averageRating != null
                      ? `${movie.averageRating.toFixed(1)} (${movie.ratingCount})`
                      : "—"}
                  </td>
                  <td>{movie.userRating ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pagination">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => updateQuery({ page: data.page - 1 })}
            >
              ← Prev
            </button>
            <span>
              Page {data.page} of {data.totalPages} · {data.total} movies
            </span>
            <button
              type="button"
              disabled={data.page >= data.totalPages}
              onClick={() => updateQuery({ page: data.page + 1 })}
            >
              Next →
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
