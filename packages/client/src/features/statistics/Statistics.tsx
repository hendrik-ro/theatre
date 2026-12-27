import type { MetaData } from "@theatre/shared";
import { fetchMetaData } from "../../api/meta";
import { useApi } from "../../hooks/useApi";

interface Bar {
  label: string;
  count: number;
}

// Capitalize the genre enum values ("crime" → "Crime") for display.
function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// All known genres, including zero-count ones, ordered by count; the
// server's null-genre bucket (movies without a genre) goes last.
function genreBars(meta: MetaData): Bar[] {
  const countByGenre = new Map(
    meta.moviesPerGenre
      .filter((entry) => entry.genre !== null)
      .map((entry) => [entry.genre, entry.count]),
  );

  const bars = meta.genres.map((genre) => ({
    label: genreLabel(genre),
    count: countByGenre.get(genre) ?? 0,
  }));

  const noGenre = meta.moviesPerGenre.find((entry) => entry.genre === null);
  if (noGenre) {
    bars.push({ label: "No genre", count: noGenre.count });
  }
  return bars.sort((a, b) => b.count - a.count);
}

// The server delivers year buckets newest first, with the null bucket
// (movies without a year) sorted last; that order is kept as-is.
function yearBars(meta: MetaData): Bar[] {
  return meta.moviesPerYear.map((entry) => ({
    label: entry.year === null ? "Unknown year" : String(entry.year),
    count: entry.count,
  }));
}

function BarChart({ title, bars }: { title: string; bars: Bar[] }) {
  const max = Math.max(...bars.map((bar) => bar.count), 1);
  return (
    <section className="statChart">
      <h3>{title}</h3>
      <ul>
        {bars.map((bar) => (
          <li key={bar.label}>
            <span className="statBarLabel">{bar.label}</span>
            <span className="statBarTrack">
              <span
                className="statBarFill"
                style={{ width: `${(bar.count / max) * 100}%` }}
              />
            </span>
            <span className="statBarCount">{bar.count}</span>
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
      <section className="statistics">
        <h2>Statistics</h2>
        <p>Could not load statistics: {error.message}</p>
        <button onClick={reload}>Retry</button>
      </section>
    );
  }

  if (loading || !meta) {
    return (
      <section className="statistics">
        <h2>Statistics</h2>
        <p>Loading…</p>
      </section>
    );
  }

  if (meta.movieCount === 0) {
    return (
      <section className="statistics">
        <h2>Statistics</h2>
        <p>
          No movies in the library yet — statistics will appear once movies are
          added.
        </p>
      </section>
    );
  }

  return (
    <section className="statistics">
      <h2>Statistics</h2>
      <div className="statCards">
        <div className="statCard">
          <span className="statValue">{meta.movieCount}</span>
          <span className="statLabel">
            {meta.movieCount === 1 ? "movie" : "movies"} in the library
          </span>
        </div>
      </div>
      <BarChart title="Movies per year" bars={yearBars(meta)} />
      <BarChart title="Movies per genre" bars={genreBars(meta)} />
    </section>
  );
}
