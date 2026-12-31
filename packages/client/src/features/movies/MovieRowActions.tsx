// Row-level movie actions: the watchlist toggle ("Watch" / "Remove")
// and the "Rate" button that opens the rating popup. Rendered in the
// shared MoviesTable only when the parent supplies actions — pages do
// that for authenticated users, so anonymous visitors never see the
// column.
//
// The watchlist toggle is optimistic: its post-condition is
// deterministic (add ⇒ inWatchlist true, remove ⇒ false, both
// endpoints idempotent), so the row is patched in the cached page data
// immediately — no refetch, no table flash. A failed request falls
// back to onChanged() (a reload), which restores the authoritative
// state. Rating still reloads: the average is server-computed.
import { useState } from "react";
import { ApiError } from "../../api/client";
import type { ApiMovieRated } from "../../api/movies";
import { addToWatchlist, removeFromWatchlist } from "../../api/watchlists";
import RatePopup from "./RatePopup";

interface MovieRowActionsProps {
  movie: ApiMovieRated;
  onWatchlistChange: (movieId: string, inWatchlist: boolean) => void;
  onChanged: () => void;
}

export default function MovieRowActions({
  movie,
  onWatchlistChange,
  onChanged,
}: MovieRowActionsProps) {
  const [ratingOpen, setRatingOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleWatchlist() {
    const next = !movie.inWatchlist;
    setToggling(true);
    setError(null);
    onWatchlistChange(movie.id, next); // optimistic patch
    try {
      if (next) {
        await addToWatchlist(movie.id);
      } else {
        await removeFromWatchlist(movie.id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && next) {
        // Another tab added the movie first; the optimistic value
        // already matches the authoritative end state.
      } else {
        onChanged(); // refetch restores the authoritative state
        setError(
          err instanceof Error ? err.message : "Watchlist update failed",
        );
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="rowActions">
      <button
        type="button"
        disabled={toggling}
        className={movie.inWatchlist ? "watchlistActive" : ""}
        aria-pressed={movie.inWatchlist}
        title={movie.inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        onClick={() => void toggleWatchlist()}
      >
        {toggling ? "…" : movie.inWatchlist ? "✓ Watchlist" : "+ Watchlist"}
      </button>
      <button
        type="button"
        title="Rate this movie"
        onClick={() => setRatingOpen(true)}
      >
        Rate
      </button>
      {error && <span className="authError">{error}</span>}
      {ratingOpen && (
        <RatePopup
          movie={movie}
          onClose={() => setRatingOpen(false)}
          onRated={onChanged}
        />
      )}
    </div>
  );
}
