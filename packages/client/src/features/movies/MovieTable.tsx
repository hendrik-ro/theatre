// Shared movie listing pieces, used by MoviesPage and WatchlistPage:
// the rated-movie table (name, year, runtime, genre, ratings) and the
// pagination footer. Both render the same MoviesPaginated shape the API
// returns for /movies and /users/watchlist.
import { Link } from "react-router-dom";
import type { MovieQuery } from "@theatre/shared";
import type { ApiMovieRated, ApiMoviesPaginated } from "../../api/movies";
import MovieRowActions from "./MovieRowActions";

export type MovieSortKey = NonNullable<MovieQuery["sortBy"]>;
export type SortOrder = "asc" | "desc";

export interface MovieTableSort {
  by?: MovieQuery["sortBy"];
  order?: SortOrder;
}

// Sortable columns with their first-click default direction: text and
// number columns start ascending, ratings start descending (highest
// first). createdAt/updatedAt have no column — pages sort by them via
// extra buttons.
const COLUMNS: Array<{
  label: string;
  sortBy: MovieSortKey;
  defaultOrder: SortOrder;
}> = [
  { label: "Name", sortBy: "name", defaultOrder: "asc" },
  { label: "Year", sortBy: "year", defaultOrder: "asc" },
  { label: "Runtime", sortBy: "runtime", defaultOrder: "asc" },
  { label: "Genre", sortBy: "genre", defaultOrder: "asc" },
  { label: "Rating", sortBy: "averageRating", defaultOrder: "desc" },
  { label: "Yours", sortBy: "userRating", defaultOrder: "desc" },
];

// Header cell: a sort button when the page supplies onSort, plain text
// otherwise. First click applies the column's default direction,
// clicking the active column flips it. The effective order falls back
// to "asc" (the server default) for hand-written URLs without order.
function SortableHeader({
  column,
  sort,
  onSort,
}: {
  column: (typeof COLUMNS)[number];
  sort?: MovieTableSort;
  onSort?: (by: MovieSortKey, order: SortOrder) => void;
}) {
  if (!onSort) {
    return <th>{column.label}</th>;
  }
  const active = sort?.by === column.sortBy;
  const order = sort?.order ?? "asc";
  return (
    <th
      aria-sort={
        active ? (order === "asc" ? "ascending" : "descending") : undefined
      }
    >
      <button
        type="button"
        className={active ? "sortActive" : ""}
        onClick={() =>
          onSort(
            column.sortBy,
            active ? (order === "asc" ? "desc" : "asc") : column.defaultOrder,
          )
        }
      >
        {column.label}
        {active && (order === "asc" ? " ↑" : " ↓")}
      </button>
    </th>
  );
}

// Row-level actions, supplied by the pages that can perform them
// (authenticated users). Presence of this object enables the
// far-right Actions column; anonymous visitors get the plain table.
export interface MovieTableActions {
  // Optimistic watchlist patch: applied to the cached page data
  // without a refetch (the toggle's post-condition is deterministic).
  onWatchlistChange: (movieId: string, inWatchlist: boolean) => void;
  // Full reload: used after rating (the average is server-computed)
  // and to restore authoritative state after a failed mutation.
  onChanged: () => void;
}

// Patch one row's watchlist flag in a cached page, leaving every
// other row and the pagination metadata untouched.
export function withWatchlistFlag(
  page: ApiMoviesPaginated,
  movieId: string,
  inWatchlist: boolean,
): ApiMoviesPaginated {
  return {
    ...page,
    movies: page.movies.map((movie) =>
      movie.id === movieId ? { ...movie, inWatchlist } : movie,
    ),
  };
}

// Capitalize the genre enum values ("crime" → "Crime") for display.
export function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// `actions` enables the far-right Actions column (watchlist toggle +
// rating popup per row). Pages pass it only for authenticated users,
// so anonymous visitors see the plain table. `sort`/`onSort` make the
// column headers interactive; without onSort they render as plain text.
export function MoviesTable({
  movies,
  actions,
  sort,
  onSort,
}: {
  movies: ApiMovieRated[];
  actions?: MovieTableActions;
  sort?: MovieTableSort;
  onSort?: (by: MovieSortKey, order: SortOrder) => void;
}) {
  return (
    <div className="moviesTableScroll">
      <table className="moviesTable">
        <colgroup>
          {/* Name takes the remaining width; the rest are fixed so
              content never moves the columns (table-layout: fixed) */}
          <col />
          <col className="colYear" />
          <col className="colRuntime" />
          <col className="colGenre" />
          <col className="colRating" />
          <col className="colYours" />
          {actions && <col className="colActions" />}
        </colgroup>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <SortableHeader
                key={column.sortBy}
                column={column}
                sort={sort}
                onSort={onSort}
              />
            ))}
            {actions && <th className="actionsHead">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {movies.map((movie) => (
            <tr key={movie.id}>
              <td>
                <Link to={`/movies/${movie.id}`} title={movie.name}>
                  {movie.name}
                </Link>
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
              {actions && (
                <td className="actionsCell">
                  <MovieRowActions
                    movie={movie}
                    onWatchlistChange={actions.onWatchlistChange}
                    onChanged={actions.onChanged}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
