// Movie detail. Read-only display plus the watchlist toggle; rating
// actions arrive with a later feature. A 404 is data (the server
// answers "Movie <id> not found"), so it renders as a panel, not a
// route-level error.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { addToWatchlist, removeFromWatchlist } from "../../api/watchlists";
import { fetchMovie } from "../../api/movies";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../auth/AuthContext";
import { genreLabel } from "./MovieTable";

export default function MovieDetailPage() {
  const { movieId } = useParams();
  const { status } = useAuth();
  const {
    data: movie,
    error,
    loading,
    reload,
  } = useApi(
    () => fetchMovie(movieId ?? ""),
    // Status in the key: personal fields (userRating, inWatchlist) must
    // refetch when the session state changes.
    `${status}:${movieId ?? ""}`,
  );

  // Watchlist toggle: reload() re-reads the authoritative state from the
  // server instead of flipping a local flag. 409 ("already in watchlist")
  // happens when another tab added the movie first — treated as success.
  const [watchlistError, setWatchlistError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  async function toggleWatchlist() {
    if (!movie) return;
    setToggling(true);
    setWatchlistError(null);
    try {
      if (movie.inWatchlist) {
        await removeFromWatchlist(movie.id);
      } else {
        await addToWatchlist(movie.id);
      }
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        reload();
      } else {
        setWatchlistError(
          err instanceof Error ? err.message : "Watchlist update failed",
        );
      }
    } finally {
      setToggling(false);
    }
  }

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
      {status === "authenticated" && (
        <p>
          <Link to={`/movies/${movie.id}/edit`}>Edit</Link>
        </p>
      )}
      {status === "authenticated" ? (
        <div className="movieDetailWatchlist">
          <button type="button" disabled={toggling} onClick={toggleWatchlist}>
            {toggling
              ? "Saving…"
              : movie.inWatchlist
                ? "Remove from watchlist"
                : "Add to watchlist"}
          </button>
          {watchlistError && <p className="authError">{watchlistError}</p>}
        </div>
      ) : (
        <p>
          <Link to="/login">Log in</Link> to add this movie to your watchlist.
        </p>
      )}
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
