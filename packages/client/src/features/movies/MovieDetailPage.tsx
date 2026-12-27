// Movie detail: read-only facts plus the watchlist toggle and the
// personal rating control. A 404 is data (the server answers
// "Movie <id> not found"), so it renders as a panel, not a route-level
// error.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { RATINGS } from "@theatre/shared";
import { ApiError } from "../../api/client";
import { addToWatchlist, removeFromWatchlist } from "../../api/watchlists";
import { fetchMovie, rateMovie, removeRating } from "../../api/movies";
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
  const [ratingPending, setRatingPending] = useState<number | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);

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

  // Rating: the server upserts, so rating and re-rating are the same
  // call. reload() re-reads the authoritative state, including the SQL
  // AVG — the average is never computed client-side. ratingPending holds
  // the value in flight so the whole control reads as busy.
  const ratingValues = Array.from(
    { length: RATINGS.max - RATINGS.min + 1 },
    (_, i) => i + RATINGS.min,
  );

  async function setRating(value: number) {
    if (!movie) return;
    setRatingPending(value);
    setRatingError(null);
    try {
      await rateMovie(movie.id, value);
      reload();
    } catch (err) {
      setRatingError(err instanceof Error ? err.message : "Rating failed");
    } finally {
      setRatingPending(null);
    }
  }

  async function clearRating() {
    if (!movie) return;
    setRatingPending(movie.userRating ?? 0);
    setRatingError(null);
    try {
      await removeRating(movie.id);
      reload();
    } catch (err) {
      setRatingError(err instanceof Error ? err.message : "Rating failed");
    } finally {
      setRatingPending(null);
    }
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
          <dd>
            {status === "authenticated" ? (
              <span className="ratingControl">
                {ratingValues.map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-label={`Rate ${value} out of ${RATINGS.max}`}
                    aria-pressed={value === movie.userRating}
                    className={value === movie.userRating ? "ratingActive" : ""}
                    disabled={ratingPending !== null}
                    onClick={() => void setRating(value)}
                  >
                    {value}
                  </button>
                ))}
                {movie.userRating != null && (
                  <button
                    type="button"
                    className="ratingRemove"
                    disabled={ratingPending !== null}
                    onClick={() => void clearRating()}
                  >
                    Remove
                  </button>
                )}
                {ratingError && (
                  <span className="authError">{ratingError}</span>
                )}
              </span>
            ) : (
              (movie.userRating ?? "—")
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
