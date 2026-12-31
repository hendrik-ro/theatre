// Row-level movie actions: the shared watchlist toggle and the "Rate"
// button that opens the rating popup. Rendered in the shared
// MoviesTable only when the parent supplies actions — pages do that
// for authenticated users, so anonymous visitors never see the column.
// Rating reloads after success: the average is server-computed.
import { useState } from "react";
import type { ApiMovieRated } from "../../api/movies";
import RatePopup from "./RatePopup";
import WatchlistButton from "./WatchlistButton";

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

  return (
    <div className="rowActions">
      <WatchlistButton
        movieId={movie.id}
        inWatchlist={movie.inWatchlist}
        onWatchlistChange={onWatchlistChange}
        onChanged={onChanged}
      />
      <button
        type="button"
        className="btn btn-sm"
        title="Rate this movie"
        onClick={() => setRatingOpen(true)}
      >
        Rate
      </button>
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
