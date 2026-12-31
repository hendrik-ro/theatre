// Rating popup: a native <dialog> (built-in focus trap, Esc to close,
// ::backdrop styling) opened from a movie row's "Rate" button. The
// server upserts on (userId, movieId), so first rating and re-rating
// are the same call; the average is never computed client-side — the
// parent reloads the list after a successful rating.
import { useEffect, useRef, useState } from "react";
import { RATINGS } from "@theatre/shared";
import { rateMovie, removeRating, type ApiMovieRated } from "../../api/movies";

interface RatePopupProps {
  movie: ApiMovieRated;
  onClose: () => void;
  onRated: () => void;
}

export default function RatePopup({ movie, onClose, onRated }: RatePopupProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Latest-ref for onClose: the parent passes an inline closure, and
  // re-running the dialog effect on every render would call showModal
  // on an already-open dialog.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // StrictMode re-runs effects on mount; showModal() on an
    // already-open dialog throws, so guard on the open state.
    if (!dialog.open) {
      dialog.showModal();
    }
    // Esc and the Cancel button both close the dialog natively; the
    // close event funnels every exit path back to the parent.
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  const ratingValues = Array.from(
    { length: RATINGS.max - RATINGS.min + 1 },
    (_, i) => i + RATINGS.min,
  );

  async function submit(value: number) {
    setPending(value);
    setError(null);
    try {
      await rateMovie(movie.id, value);
      onRated();
      ref.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rating failed");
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
      ref.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rating failed");
    } finally {
      setPending(null);
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialogPanel ratePopup"
      aria-label={`Rate ${movie.name}`}
      onClick={(event) => {
        // Clicks on the backdrop target the dialog element itself.
        if (event.target === ref.current) {
          ref.current?.close();
        }
      }}
    >
      <h3>Rate “{movie.name}”</h3>
      <div className="ratingControl">
        {ratingValues.map((value) => (
          <button
            type="button"
            key={value}
            aria-label={`Rate ${value} out of ${RATINGS.max}`}
            aria-pressed={value === movie.userRating}
            className={value === movie.userRating ? "ratingActive" : ""}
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
            className="ratingRemove"
            disabled={pending !== null}
            onClick={() => void clear()}
          >
            Remove rating
          </button>
        </p>
      )}
      {error && <p className="authError">{error}</p>}
      <div className="ratePopupActions">
        <button type="button" onClick={() => ref.current?.close()}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
