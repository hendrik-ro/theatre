// Pure helper tests: query serialization for the URL-backed list state
// and the shared form-error flattening.
import { describe, expect, it } from "vitest";
import { serializeMovieQuery } from "../src/api/movies.js";
import { firstFieldErrors } from "../src/features/auth/fieldErrors.js";

describe("serializeMovieQuery", () => {
  it("serializes set values and coerces numbers", () => {
    expect(serializeMovieQuery({ page: 2, genre: "action" })).toBe(
      "page=2&genre=action",
    );
  });

  it("omits undefined and round-trips null as the literal 'null'", () => {
    // null is a real filter value ("no year"/"no genre"), not "unset" —
    // the shared query schema maps the literal back to null on parse.
    expect(
      serializeMovieQuery({ genre: undefined, year: null, search: "neo" }),
    ).toBe("year=null&search=neo");
    expect(serializeMovieQuery({ genre: null })).toBe("genre=null");
  });

  it("returns an empty string for an empty query", () => {
    expect(serializeMovieQuery({})).toBe("");
  });
});

describe("firstFieldErrors", () => {
  it("keeps the first message per field", () => {
    expect(
      firstFieldErrors({
        name: ["too short", "second message"],
        year: undefined,
      }),
    ).toEqual({ name: "too short" });
  });

  it("returns an empty object for no errors", () => {
    expect(firstFieldErrors({})).toEqual({});
  });
});
