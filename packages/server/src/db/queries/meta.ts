import { count, sql } from "drizzle-orm";
import { db } from "../index.js";
import { movies } from "../schema/movies.sql.js";
import { genres, type MetaData } from "@theatre/shared";

// The movies.genre CHECK constraint already restricts values to the
// shared genre list, so the grouped rows are valid Genre entries; a
// null bucket holds the movies with no genre set (same for year).
// Ordered deterministically (year desc, genre asc, nulls last) so the
// client gets a stable shape across calls.
export async function getMetaData(): Promise<MetaData> {
  const [total, moviesPerYear, moviesPerGenre] = await Promise.all([
    db.select({ movieCount: count() }).from(movies),
    db
      .select({ year: movies.year, count: count() })
      .from(movies)
      .groupBy(movies.year)
      .orderBy(sql`${movies.year} desc nulls last`),
    db
      .select({ genre: movies.genre, count: count() })
      .from(movies)
      .groupBy(movies.genre)
      .orderBy(sql`${movies.genre} asc nulls last`),
  ]);

  return {
    movieCount: total[0]?.movieCount ?? 0,
    moviesPerYear,
    moviesPerGenre,
    genres: [...genres],
  };
}
