// The logged-in user's watchlist: same MoviesPaginated shape as the
// movies list, so it shares the table and pagination pieces. Page and
// sort state live in the URL, like MoviesPage. Reached only when
// authenticated (RequireAuth), and the API answers 401 otherwise.
import { movieQuerySchema } from "@theatre/shared";
import { Link, useSearchParams } from "react-router-dom";
import { serializeMovieQuery } from "../../api/movies";
import { fetchWatchlist } from "../../api/watchlists";
import { useApi } from "../../hooks/useApi";
import {
  MoviesPagination,
  MoviesTable,
  withWatchlistFlag,
  type MovieSortKey,
  type SortOrder,
} from "./MovieTable";

export default function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const parsed = movieQuerySchema.safeParse(Object.fromEntries(params));
  const query = parsed.success ? parsed.data : {};
  // The key is the full serialized query: page AND sort changes must
  // refetch, and personal fields change with the session (RequireAuth
  // guarantees authenticated here, so status is constant).
  const { data, error, loading, reload, updateData } = useApi(
    () => fetchWatchlist(query),
    serializeMovieQuery(query),
  );

  function updatePage(next: number) {
    params.set("page", String(next));
    setParams(params);
  }

  function updateSort(by: MovieSortKey, order: SortOrder) {
    const next = movieQuerySchema.safeParse({
      ...query,
      sortBy: by,
      order,
      page: 1,
    });
    if (next.success) {
      setParams(serializeMovieQuery(next.data));
    }
  }

  return (
    <section className="moviesPage">
      <h2>Watchlist</h2>
      {error ? (
        <p>
          Could not load your watchlist: {error.message}{" "}
          <button type="button" className="btn" onClick={reload}>
            Retry
          </button>
        </p>
      ) : loading ? (
        <p>Loading…</p>
      ) : data ? (
        data.movies.length === 0 ? (
          <p>
            Your watchlist is empty. Add movies from{" "}
            <Link to="/movies">the movies list</Link>.
          </p>
        ) : (
          <>
            <MoviesTable
              movies={data.movies}
              sort={{ by: query.sortBy, order: query.order }}
              onSort={updateSort}
              actions={{
                onWatchlistChange: (movieId, inWatchlist) =>
                  updateData((current) => {
                    if (inWatchlist) {
                      return withWatchlistFlag(current, movieId, true);
                    }
                    // Removing from the watchlist also drops the row
                    // (and its total) — no refetch. A failed request
                    // reloads, restoring the authoritative list.
                    const total = Math.max(0, current.total - 1);
                    return {
                      ...current,
                      movies: current.movies.filter(
                        (movie) => movie.id !== movieId,
                      ),
                      total,
                      totalPages: Math.ceil(total / current.limit),
                    };
                  }),
                onChanged: reload,
              }}
            />
            <MoviesPagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPage={updatePage}
            />
          </>
        )
      ) : null}
    </section>
  );
}
