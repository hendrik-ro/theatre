// Rating popup: a native <dialog> (built-in focus trap, Esc to close,
// ::backdrop styling) opened from a movie row's "Rate" button. The
// server upserts on (userId, movieId), so first rating and re-rating
// are the same call; the average is never computed client-side — the
// parent reloads the list after a successful rating. Dialog plumbing
// comes from the shared useDialog hook.
import { useState } from "react";
import { RATINGS } from "@theatre/shared";
import { errorMessage } from "../../api/client";
import {
  RATING_VALUES,
  rateMovie,
  removeRating,
  type ApiMovieRated,
} from "../../api/movies";
import { useDialog } from "../../hooks/useDialog";

interface RatePopupProps {
  movie: ApiMovieRated;
  onClose: () => void;
  onRated: () => void;
}

export default function RatePopup({ movie, onClose, onRated }: RatePopupProps) {
  const { dialogRef, onBackdropClick, close } = useDialog(onClose);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(value: number) {
    setPending(value);
    setError(null);
    try {
      await rateMovie(movie.id, value);
      onRated();
      close();
    } catch (err) {
      setError(errorMessage(err, "Rating failed"));
    } finally {
      setPending(null);
    }
  }

  async function clear() {
    setPending(movie.userRating ?? 0);
    setError(null);
    try {
      await removeRating(movie.id);
      onRated();
      close();
    } catch (err) {
      setError(errorMessage(err, "Rating failed"));
    } finally {
      setPending(null);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialogPanel ratePopup"
      aria-label={`Rate ${movie.name}`}
      onClick={onBackdropClick}
    >
      <h3>Rate “{movie.name}”</h3>
      <div className="ratingControl">
        {RATING_VALUES.map((value) => (
          <button
            type="button"
            key={value}
            aria-label={`Rate ${value} out of ${RATINGS.max}`}
            aria-pressed={value === movie.userRating}
            className={`btn btn-sm${value === movie.userRating ? " ratingActive" : ""}`}
            disabled={pending !== null}
            onClick={() => void submit(value)}
          >
            {value}
          </button>
        ))}
      </div>
      {movie.userRating != null && (
        <p>
          <button
            type="button"
            className="btn btn-sm ratingRemove"
            disabled={pending !== null}
            onClick={() => void clear()}
          >
            Remove rating
          </button>
        </p>
      )}
      {error && <p className="authError">{error}</p>}
      <div className="ratePopupActions">
        <button type="button" className="btn btn-sm" onClick={close}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
