// Movie detail: read-only display this step; rating and watchlist
// actions arrive with the next feature. A 404 is data (the server
// answers "Movie <id> not found"), so it renders as a panel, not a
// route-level error.
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fetchMovie } from "../../api/movies";
import { useApi } from "../../hooks/useApi";

// Capitalize the genre enum values ("crime" → "Crime") for display.
function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

export default function MovieDetailPage() {
  const { movieId } = useParams();
  const {
    data: movie,
    error,
    loading,
    reload,
  } = useApi(() => fetchMovie(movieId ?? ""), movieId ?? "");

  if (loading) {
    return (
      <section className="movieDetail">
        <p>Loading…</p>
      </section>
    );
  }

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <section className="movieDetail">
        <p>
          {notFound
            ? "This movie does not exist (or was removed)."
            : `Could not load the movie: ${error.message}`}
        </p>
        {!notFound && (
          <button type="button" onClick={reload}>
            Retry
          </button>
        )}
        <p>
          <Link to="/movies">← Back to movies</Link>
        </p>
      </section>
    );
  }

  if (!movie) {
    return null;
  }

  return (
    <section className="movieDetail">
      <p>
        <Link to="/movies">← Back to movies</Link>
      </p>
      <h2>{movie.name}</h2>
      <dl className="movieFacts">
        <div>
          <dt>Year</dt>
          <dd>{movie.year ?? "—"}</dd>
        </div>
        <div>
          <dt>Runtime</dt>
          <dd>{movie.runtime != null ? `${movie.runtime} min` : "—"}</dd>
        </div>
        <div>
          <dt>Genre</dt>
          <dd>{movie.genre ? genreLabel(movie.genre) : "—"}</dd>
        </div>
        <div>
          <dt>Average rating</dt>
          <dd>
            {movie.averageRating != null
              ? `${movie.averageRating.toFixed(1)} / 10 (${movie.ratingCount} rating${movie.ratingCount === 1 ? "" : "s"})`
              : "Not rated yet"}
          </dd>
        </div>
        <div>
          <dt>Your rating</dt>
          <dd>{movie.userRating ?? "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
