import request from "supertest";
import { describe, expect, it } from "vitest";
import { genres } from "@theatre/shared";
import { app } from "../../src/index.js";

describe("GET /meta", () => {
  it("is public - no authentication required", async () => {
    const res = await request(app).get("/meta");

    expect(res.status).toEqual(200);
    expect(res.body).toEqual({
      movieCount: 0,
      moviesPerYear: [],
      moviesPerGenre: [],
      genres: [...genres],
    });
  });
});
