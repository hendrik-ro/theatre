// Shared movie listing pieces, used by MoviesPage and WatchlistPage:
// the rated-movie table (name, year, runtime, genre, ratings) and the
// pagination footer. Both render the same MoviesPaginated shape the API
// returns for /movies and /users/watchlist.
import { Link } from "react-router-dom";
import type { ApiMovieRated } from "../../api/movies";

// Capitalize the genre enum values ("crime" → "Crime") for display.
export function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

export function MoviesTable({ movies }: { movies: ApiMovieRated[] }) {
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
