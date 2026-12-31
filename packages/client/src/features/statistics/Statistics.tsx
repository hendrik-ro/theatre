import type { MetaData } from "@theatre/shared";
import { fetchMetaData } from "../../api/meta";
import { useApi } from "../../hooks/useApi";

interface Cell {
  label: string;
  count: number;
}

// Capitalize the genre enum values ("crime" → "Crime") for display.
function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// All known genres, including zero-count ones, ordered by count; the
// server's null-genre bucket (movies without a genre) goes last.
function genreCells(meta: MetaData): Cell[] {
  const countByGenre = new Map(
    meta.moviesPerGenre
      .filter((entry) => entry.genre !== null)
      .map((entry) => [entry.genre, entry.count]),
  );

  const cells = meta.genres.map((genre) => ({
    label: genreLabel(genre),
    count: countByGenre.get(genre) ?? 0,
  }));

  const noGenre = meta.moviesPerGenre.find((entry) => entry.genre === null);
  if (noGenre) {
    cells.push({ label: "No genre", count: noGenre.count });
  }
  return cells.sort((a, b) => b.count - a.count);
}

const HEAT_STEPS = 4;

// Zero-count genres get step 0 (neutral); otherwise 1..HEAT_STEPS by
// count/max. Counts stay visible in every cell, so color reinforces
// rather than solely encodes the value — no legend needed.
function heatStep(count: number, max: number): number {
  if (count === 0) return 0;
  return Math.max(1, Math.ceil((count / max) * HEAT_STEPS));
}

function GenreHeatmap({ title, cells }: { title: string; cells: Cell[] }) {
  const max = Math.max(...cells.map((cell) => cell.count), 1);
  return (
    <section className="statChart">
      <h3>{title}</h3>
      <ul className="genreHeat">
        {cells.map((cell) => (
          <li
            key={cell.label}
            className={`heatCell heat${heatStep(cell.count, max)}`}
            title={`${cell.label}: ${cell.count} movies`}
          >
            <span className="heatCount">{cell.count}</span>
            <span className="heatLabel">{cell.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Statistics() {
  const { data: meta, error, loading, reload } = useApi(fetchMetaData, "");

  if (error) {
    return (
      <section className="statistics" aria-label="Library statistics">
        <p>Could not load statistics: {error.message}</p>
        <button onClick={reload}>Retry</button>
      </section>
    );
  }

  if (loading || !meta) {
    return (
      <section className="statistics" aria-label="Library statistics">
        <p>Loading…</p>
      </section>
    );
  }

  if (meta.movieCount === 0) {
    return (
      <section className="statistics" aria-label="Library statistics">
        <p>
          No movies in the library yet — statistics will appear once movies are
          added.
        </p>
      </section>
    );
  }

  return (
    <section className="statistics" aria-label="Library statistics">
      <GenreHeatmap title="Movies per genre" cells={genreCells(meta)} />
      
      <p className="statTotal">
        Movies in library:{" "}
        <span className="statTotalValue">{meta.movieCount}</span>
      </p>
    </section>
  );
}
