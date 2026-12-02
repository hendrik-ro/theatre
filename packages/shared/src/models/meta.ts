import z from "zod";
import { genreSchema } from "./genres.js";

export const metaDataSchema = z.object({
  movieCount: z.int(),
  moviesPerYear: z.array(
    z.object({ year: z.int().nullable(), count: z.int() }),
  ),
  moviesPerGenre: z.array(
    z.object({ genre: genreSchema.nullable(), count: z.int() }),
  ),
  genres: genreSchema.array(),
});
export type MetaData = z.infer<typeof metaDataSchema>;
