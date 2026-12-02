import { beforeEach, describe, expect, it } from "vitest";
import { populateTestData, resetDB } from "../helpers.js";
import { getMetaData } from "../../src/db/queries/meta.js";
import { genres } from "@theatre/shared";

beforeEach(async () => {
  await resetDB();
});

describe("getMetaData", () => {
  it("returns meta data", async () => {
    await populateTestData();
    const result = await getMetaData();

    expect(result).toEqual({
      movieCount: 22,
      moviesPerYear: expect.arrayContaining([
        { year: null, count: 2 },
        { year: 1999, count: 1 },
        { year: 2001, count: 2 },
        { year: 2014, count: 2 },
      ]),
      moviesPerGenre: expect.arrayContaining([
        { genre: "action", count: 2 },
        { genre: "drama", count: 3 },
        { genre: "horror", count: 2 },
      ]),
      genres: [...genres],
    });
  });

  it("returns empty table", async () => {
    const result = await getMetaData();

    expect(result).toEqual({
      movieCount: 0,
      moviesPerYear: [],
      moviesPerGenre: [],
      genres: [...genres],
    });
  });
});
