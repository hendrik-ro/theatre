// Contract-boundary tests for the users and watchlists API modules:
// one happy-parse test each against canned server responses, plus the
// pre-send validation guarantee shared by the mutating modules.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSelf, login } from "../src/api/users.js";
import { fetchWatchlist } from "../src/api/watchlists.js";
import { stubFetch } from "./helpers.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

const ISO = "2026-12-26T12:00:00.000Z";

const apiUser = {
  id: "22222222-2222-4222-8222-222222222222",
  username: "matrix_fan",
  email: "neo@metacortex.com",
  emailVerifiedAt: null,
  role: "user",
  lastLoginAt: ISO,
  createdAt: ISO,
  updatedAt: ISO,
};

describe("users api", () => {
  it("fetchSelf parses the wire user (dates as ISO strings)", async () => {
    stubFetch([{ status: 200, body: { user: apiUser } }]);
    const user = await fetchSelf();
    expect(user).toMatchObject({ username: "matrix_fan", role: "user" });
    expect(user.lastLoginAt).toBe(ISO);
  });

  it("login validates the payload against the shared schema first", async () => {
    const { requests } = stubFetch([{ status: 200, body: { user: apiUser } }]);
    await expect(login({ username: "ab", password: "x" })).rejects.toThrow();
    expect(requests).toHaveLength(0);
  });
});

describe("watchlists api", () => {
  it("fetchWatchlist reuses the paginated movies wire schema", async () => {
    stubFetch([
      {
        status: 200,
        body: {
          movies: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              name: "Matrix",
              year: 1999,
              runtime: 136,
              genre: "action",
              createdAt: ISO,
              updatedAt: ISO,
              averageRating: 8.5,
              ratingCount: 2,
              userRating: 9,
              inWatchlist: true,
            },
          ],
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        },
      },
    ]);
    const result = await fetchWatchlist();
    expect(result.movies[0]).toMatchObject({
      name: "Matrix",
      inWatchlist: true,
      userRating: 9,
    });
  });
});
