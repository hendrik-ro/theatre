// Shared watchlist toggle button: "+ Watchlist" / "✓ Watchlist" with a
// subtle active tint. Used by the movie table rows and the detail page
// so both get identical behavior by construction.
//
// Optimistic: the post-condition is deterministic (add ⇒ inWatchlist
// true, remove ⇒ false, both endpoints idempotent), so the parent's
// cached data is patched immediately — no refetch, no loading flash.
// A failed request falls back to onChanged() (a reload), which
// restores the authoritative state.
import { useState } from "react";
import { ApiError, errorMessage } from "../../api/client";
import { addToWatchlist, removeFromWatchlist } from "../../api/watchlists";

interface WatchlistButtonProps {
  movieId: string;
  inWatchlist: boolean;
  onWatchlistChange: (movieId: string, inWatchlist: boolean) => void;
  onChanged: () => void;
  /** sm for table rows (default), lg for the detail page action row. */
  size?: "sm" | "lg";
}

export default function WatchlistButton({
  movieId,
  inWatchlist,
  onWatchlistChange,
  onChanged,
  size = "sm",
}: WatchlistButtonProps) {
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const next = !inWatchlist;
    setToggling(true);
    setError(null);
    onWatchlistChange(movieId, next); // optimistic patch
    try {
      if (next) {
        await addToWatchlist(movieId);
      } else {
        await removeFromWatchlist(movieId);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && next) {
        // Another tab added the movie first; the optimistic value
        // already matches the authoritative end state.
      } else {
        onChanged(); // refetch restores the authoritative state
        setError(errorMessage(err, "Watchlist update failed"));
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`btn ${size === "lg" ? "btn-lg" : "btn-sm"}${inWatchlist ? " btn-active" : ""}`}
        disabled={toggling}
        aria-pressed={inWatchlist}
        title={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        onClick={() => void toggle()}
      >
        {toggling ? "…" : inWatchlist ? "✓ Watchlist" : "+ Watchlist"}
      </button>
      {error && <span className="authError">{error}</span>}
    </>
  );
}
