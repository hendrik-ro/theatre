// Tests for the shared fetch wrapper (src/api/client.ts): 204 handling,
// the authFetch refresh-once-then-replay policy, and single-flight
// refresh. These behaviors back every authenticated call in the app.
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch, authFetch, refreshSession } from "../src/api/client.js";
import { stubFetch } from "./helpers.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiFetch", () => {
  it("parses JSON responses", async () => {
    stubFetch([{ status: 200, body: { hello: "world" } }]);
    await expect(apiFetch("/test")).resolves.toEqual({ hello: "world" });
  });

  // The mutation endpoints (watchlist add/remove, rating remove) answer
  // 204 No Content; res.json() would throw on the empty body.
  it("resolves undefined on 204 without parsing a body", async () => {
    const { requests } = stubFetch([{ status: 204 }]);
    await expect(
      apiFetch("/test", { method: "DELETE" }),
    ).resolves.toBeUndefined();
    expect(requests).toHaveLength(1);
  });

  it("throws ApiError carrying the server's message", async () => {
    stubFetch([{ status: 404, body: { message: "Movie x not found" } }]);
    const promise = apiFetch("/test");
    await expect(promise).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "Movie x not found",
    });
  });

  it("falls back to the status text when the error body is not JSON", async () => {
    stubFetch([
      { status: 500, statusText: "Internal Server Error", body: undefined },
    ]);
    await expect(apiFetch("/test")).rejects.toMatchObject({
      status: 500,
      message: "Internal Server Error",
    });
  });
});

describe("authFetch", () => {
  it("replays once after a successful refresh", async () => {
    const { requests } = stubFetch([
      { status: 401, body: { message: "Token expired" } }, // original call
      { status: 200, body: { message: "Token refreshed" } }, // POST /users/refresh
      { status: 200, body: { ok: true } }, // replay
    ]);
    await expect(authFetch("/protected")).resolves.toEqual({ ok: true });
    expect(requests.map((r) => r.url)).toEqual([
      "http://test/protected",
      "http://test/users/refresh",
      "http://test/protected",
    ]);
    expect(requests[2]?.method).toBe("GET");
  });

  it("does not replay when the refresh fails", async () => {
    stubFetch([
      { status: 401, body: { message: "Token expired" } },
      { status: 401, body: { message: "Refresh token required" } },
    ]);
    await expect(authFetch("/protected")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
  });

  it("propagates non-401 errors without attempting a refresh", async () => {
    const { requests } = stubFetch([
      { status: 404, body: { message: "not found" } },
    ]);
    await expect(authFetch("/missing")).rejects.toMatchObject({ status: 404 });
    expect(requests).toHaveLength(1);
  });
});

describe("refreshSession single-flight", () => {
  it("shares one in-flight refresh between concurrent callers", async () => {
    // The server rotates the refresh cookie per call, so parallel
    // refreshes would revoke each other; concurrent callers must share
    // one POST /users/refresh.
    const { requests } = stubFetch([
      { status: 200, body: { message: "Token refreshed" } },
    ]);
    await Promise.all([refreshSession(), refreshSession(), refreshSession()]);
    const refreshCalls = requests.filter((r) =>
      r.url.endsWith("/users/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("issues a new refresh after the previous one completed", async () => {
    const { requests } = stubFetch([
      { status: 200, body: { message: "Token refreshed" } },
      { status: 200, body: { message: "Token refreshed" } },
    ]);
    await refreshSession();
    await refreshSession();
    expect(requests).toHaveLength(2);
  });
});
