// Movie detail: facts, the shared watchlist toggle, the personal
// rating control, and (for admin/super) edit + delete actions.
// A 404 is data (the server answers "Movie <id> not found"), so it
// renders as a panel, not a route-level error.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { RATINGS } from "@theatre/shared";
import { ApiError } from "../../api/client";
import {
  deleteMovie,
  fetchMovie,
  rateMovie,
  removeRating,
} from "../../api/movies";
import { useApi } from "../../hooks/useApi";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useAuth } from "../auth/AuthContext";
import { genreLabel } from "./MovieTable";
import WatchlistButton from "./WatchlistButton";

export default function MovieDetailPage() {
  const { movieId } = useParams();
  const navigate = useNavigate();
  const { status, user } = useAuth();
  // Mirrors the server's requireAdmin: admin or super may delete.
  const isAdmin = user?.role === "admin" || user?.role === "super";
  const {
    data: movie,
    error,
    loading,
    reload,
    updateData,
  } = useApi(
    () => fetchMovie(movieId ?? ""),
    // Status in the key: personal fields (userRating, inWatchlist) must
    // refetch when the session state changes.
    `${status}:${movieId ?? ""}`,
  );

  const [ratingPending, setRatingPending] = useState<number | null>(null);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Delete: confirm dialog → DELETE → back to the list (which refetches
  // on mount). On failure the dialog stays open with the error so the
  // action can be retried. Ratings and watchlist entries cascade on
  // the database side.
  async function confirmDelete() {
    if (!movie) return;
    setDeletePending(true);
    setDeleteError(null);
    try {
      await deleteMovie(movie.id);
      navigate("/movies");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Delete failed");
      setDeletePending(false);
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
      {status === "authenticated" ? (
        <div className="movieDetailActions">
          <Link className="editButton" to={`/movies/${movie.id}/edit`}>
            Edit
          </Link>
          <WatchlistButton
            movieId={movie.id}
            inWatchlist={movie.inWatchlist}
            onWatchlistChange={(_movieId, inWatchlist) =>
              updateData((current) => ({ ...current, inWatchlist }))
            }
            onChanged={reload}
          />
          {isAdmin && (
            <button
              type="button"
              className="deleteButton"
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </button>
          )}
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
      {confirmOpen && (
        <ConfirmDialog
          title={`Delete “${movie.name}”?`}
          message="This also removes its ratings and watchlist entries. This cannot be undone."
          confirmLabel="Delete"
          pendingLabel="Deleting…"
          pending={deletePending}
          error={deleteError}
          onConfirm={() => void confirmDelete()}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </section>
  );
}
