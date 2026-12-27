// Contract-boundary tests for the movies API module. The canned
// responses mirror what the server actually emits (ISO date strings,
// inWatchlist always present) so a server contract change that breaks
// the client fails here with a parse error instead of at runtime —
// the exact failure mode observed when a stale container answered
// without inWatchlist.
import { afterEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { addMovie, fetchMovies, rateMovie } from "../src/api/movies.js";
import { stubFetch } from "./helpers.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

const ISO = "2026-12-26T12:00:00.000Z";

// Shaped exactly like a GET /movies row: Movie fields + rated fields.
const ratedRow = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Matrix",
  year: 1999,
  runtime: 136,
  genre: "action",
  createdAt: ISO,
  updatedAt: ISO,
  averageRating: 8.5,
  ratingCount: 2,
  userRating: null,
  inWatchlist: false,
};

const paginated = {
  movies: [ratedRow],
  page: 1,
  limit: 20,
  total: 1,
  totalPages: 1,
};

describe("fetchMovies", () => {
  it("parses the server's response shape", async () => {
    stubFetch([{ status: 200, body: paginated }]);
    const result = await fetchMovies({ page: 1 });
    expect(result.movies[0]).toMatchObject({
      id: ratedRow.id,
      name: "Matrix",
      averageRating: 8.5,
      userRating: null,
      inWatchlist: false,
    });
  });

  it("rejects a response missing inWatchlist (contract drift)", async () => {
    const { inWatchlist: _omitted, ...drifted } = ratedRow;
    stubFetch([{ status: 200, body: { ...paginated, movies: [drifted] } }]);
    await expect(fetchMovies()).rejects.toBeInstanceOf(ZodError);
  });

  it("rejects a non-ISO timestamp (the wire schema demands ISO)", async () => {
    stubFetch([
      {
        status: 200,
        body: {
          ...paginated,
          movies: [{ ...ratedRow, createdAt: "2026-12-26 12:00:00" }],
        },
      },
    ]);
    await expect(fetchMovies()).rejects.toBeInstanceOf(ZodError);
  });
});

describe("addMovie payload validation", () => {
  it("rejects invalid input before any request leaves the browser", async () => {
    const { requests } = stubFetch([{ status: 201, body: ratedRow }]);
    await expect(
      addMovie({ name: "Too New", year: 2999 }),
    ).rejects.toBeInstanceOf(ZodError);
    expect(requests).toHaveLength(0); // nothing was sent
  });

  it("sends the validated payload and parses the 201 response", async () => {
    const { requests } = stubFetch([
      { status: 201, body: { ...ratedRow, averageRating: undefined } },
    ]);
    const created = await addMovie({ name: "Matrix", year: 1999 });
    expect(created.name).toBe("Matrix");
    expect(requests).toHaveLength(1);
    const sent = JSON.parse(requests[0]?.body ?? "{}");
    expect(sent).toEqual({ name: "Matrix", year: 1999 });
    expect(requests[0]?.method).toBe("POST");
  });
});

describe("rateMovie", () => {
  it("PUTs the rating and parses the returned row", async () => {
    const { requests } = stubFetch([
      {
        status: 200,
        body: {
          userId: "22222222-2222-4222-8222-222222222222",
          movieId: ratedRow.id,
          rating: 9,
          createdAt: ISO,
          updatedAt: ISO,
        },
      },
    ]);
    const rating = await rateMovie(ratedRow.id, 9);
    expect(rating).toMatchObject({ rating: 9, movieId: ratedRow.id });
    expect(requests[0]?.method).toBe("PUT");
    expect(requests[0]?.url).toContain(`/movies/${ratedRow.id}/rating`);
  });

  it("rejects out-of-bounds ratings before sending", async () => {
    const { requests } = stubFetch([{ status: 200, body: {} }]);
    await expect(rateMovie(ratedRow.id, 11)).rejects.toBeInstanceOf(ZodError);
    expect(requests).toHaveLength(0);
  });
});
