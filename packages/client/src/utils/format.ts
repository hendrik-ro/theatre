// Shared display-formatting helpers, single home for values rendered
// in more than one feature.

// Capitalize the genre enum values ("crime" → "Crime") for display.
export function genreLabel(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}
