// Shared movie listing pieces, used by MoviesPage and WatchlistPage:
// the rated-movie table (name, year, runtime, genre, ratings) and the
// pagination footer. Both render the same MoviesPaginated shape the API
// returns for /movies and /users/watchlist.
import { Link } from "react-router-dom";
import type { ApiMovieRated, ApiMoviesPaginated } from "../../api/movies";
import MovieRowActions from "./MovieRowActions";

// Row-level actions, supplied by the pages that can perform them
// (authenticated users). Presence of this object enables the
// far-right Actions column; anonymous visitors get the plain table.
export interface MovieTableActions {
  // Optimistic watchlist patch: applied to the cached page data
  // without a refetch (the toggle's post-condition is deterministic).
  onWatchlistChange: (movieId: string, inWatchlist: boolean) => void;
  // Full reload: used after rating (the average is server-computed)
  // and to restore authoritative state after a failed mutation.
  onChanged: () => void;
}

// Patch one row's watchlist flag in a cached page, leaving every
// other row and the pagination metadata untouched.
export function withWatchlistFlag(
  page: ApiMoviesPaginated,
  movieId: string,
  inWatchlist: boolean,
): ApiMoviesPaginated {
  return {
    ...page,
    movies: page.movies.map((movie) =>
      movie.id === movieId ? { ...movie, inWatchlist } : movie,
    ),
  };
}

// Capitalize the genre enum values ("crime" → "Crime") for display.
export function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// `actions` enables the far-right Actions column (watchlist toggle +
// rating popup per row). Pages pass it only for authenticated users,
// so anonymous visitors see the plain table.
export function MoviesTable({
  movies,
  actions,
}: {
  movies: ApiMovieRated[];
  actions?: MovieTableActions;
}) {
  return (
    <table className="moviesTable">
      <thead>
        <tr>
          <th>Name</th>
          <th>Year</th>
          <th>Runtime</th>
          <th>Genre</th>
          <th>Rating</th>
          <th>Yours</th>
          {actions && <th className="actionsHead">Actions</th>}
        </tr>
      </thead>
      <tbody>
        {movies.map((movie) => (
          <tr key={movie.id}>
            <td>
              <Link to={`/movies/${movie.id}`}>{movie.name}</Link>
            </td>
            <td>{movie.year ?? "—"}</td>
            <td>{movie.runtime != null ? `${movie.runtime} min` : "—"}</td>
            <td>{movie.genre ? genreLabel(movie.genre) : "—"}</td>
            <td>
              {movie.averageRating != null
                ? `${movie.averageRating.toFixed(1)} (${movie.ratingCount})`
                : "—"}
            </td>
            <td>{movie.userRating ?? "—"}</td>
            {actions && (
              <td className="actionsCell">
                <MovieRowActions
                  movie={movie}
                  onWatchlistChange={actions.onWatchlistChange}
                  onChanged={actions.onChanged}
                />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MoviesPagination(props: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const { page, totalPages, total, onPage } = props;
  return (
    <div className="pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        ← Prev
      </button>
      <span>
        Page {page} of {totalPages} · {total} movies
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        Next →
      </button>
    </div>
  );
}
