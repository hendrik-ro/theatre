import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../../src/index.js";
import { db } from "../../src/db/index.js";
import { refreshTokens } from "../../src/db/schema/refreshTokens.sql.js";
import { resetDB } from "../helpers.js";
import { refreshCookieOf } from "./helpers.js";

const registerInput = {
  username: "user",
  email: "user@test.com",
  password: "password123",
};

// Two independent sessions for the same user: device 1 registers (its auth
// cookies live in agent1's jar), device 2 is a plain second login. Both raw
// refresh cookies are captured so tests can replay them against the API —
// a jar-based attempt after logout would only prove the cookie was cleared
// ("Refresh token required"), not that the row was revoked ("Invalid
// refresh token").
async function createTwoSessions() {
  const agent1 = request.agent(app);
  const register = await agent1.post("/users/register").send(registerInput);
  if (register.status !== 201) {
    throw new Error(`test setup: register failed with ${register.status}`);
  }
  const login = await request(app).post("/users/login").send({
    username: registerInput.username,
    password: registerInput.password,
  });
  if (login.status !== 200) {
    throw new Error(`test setup: login failed with ${login.status}`);
  }
  return { agent1, c1: refreshCookieOf(register), c2: refreshCookieOf(login) };
}

describe("multi-device sessions", () => {
  beforeEach(async () => {
    await resetDB();
  });

  describe("POST /users/logout", () => {
    it("logout on one device keeps other devices' refresh tokens active", async () => {
      const { agent1, c1, c2 } = await createTwoSessions();

      const logout = await agent1.post("/users/logout");
      expect(logout.status).toBe(200);

      // exactly one row revoked: device 1's, not device 2's
      const rows = await db.select().from(refreshTokens);
      expect(rows.filter((row) => row.revoked)).toHaveLength(1);
      expect(rows.filter((row) => !row.revoked)).toHaveLength(1);

      // device 2 refreshes with its ORIGINAL raw cookie: still valid, and
      // rotation issues a fresh token
      const refreshed = await request(app)
        .post("/users/refresh")
        .set("Cookie", c2);
      expect(refreshed.status).toBe(200);
      expect(refreshed.headers["set-cookie"]).toBeDefined();

      // device 1's revoked token cannot refresh — asserted as the
      // revocation 401 ("Invalid refresh token"), not the missing-cookie 401
      const replay = await request(app)
        .post("/users/refresh")
        .set("Cookie", c1);
      expect(replay.status).toBe(401);
      expect(replay.body.message).toBe("Invalid refresh token");
    });

    it("logout on one device does not touch other devices' access tokens", async () => {
      const agent1 = request.agent(app);
      await agent1.post("/users/register").send(registerInput);

      // device 2 holds its own JWT in the agent jar
      const agent2 = request.agent(app);
      const login = await agent2.post("/users/login").send({
        username: registerInput.username,
        password: registerInput.password,
      });
      expect(login.status).toBe(200);

      const logout = await agent1.post("/users/logout");
      expect(logout.status).toBe(200);

      // access JWTs are stateless: they stay valid until natural expiry;
      // revocation happens at the refresh token only
      const me = await agent2.get("/users");
      expect(me.status).toBe(200);
      expect(me.body.user.username).toBe(registerInput.username);
    });
  });

  describe("POST /users/logout_all", () => {
    it("requires authentication", async () => {
      const res = await request(app).post("/users/logout_all");

      expect(res.status).toBe(401);
    });

    it("revokes every session of the user", async () => {
      const { agent1, c1, c2 } = await createTwoSessions();

      const res = await agent1.post("/users/logout_all");
      expect(res.status).toBe(204);

      const rows = await db.select().from(refreshTokens);
      expect(rows.filter((row) => row.revoked)).toHaveLength(2);

      for (const cookie of [c1, c2]) {
        const replay = await request(app)
          .post("/users/refresh")
          .set("Cookie", cookie);
        expect(replay.status).toBe(401);
        expect(replay.body.message).toBe("Invalid refresh token");
      }
    });

    it("clears the calling agent's auth cookies", async () => {
      const { agent1 } = await createTwoSessions();

      const res = await agent1.post("/users/logout_all");
      expect(res.status).toBe(204);

      // the jar lost both cookies, so the next authenticated call fails
      const me = await agent1.get("/users");
      expect(me.status).toBe(401);
    });

    it("leaves other users' sessions alone", async () => {
      const { agent1, c1 } = await createTwoSessions();

      const other = await request(app)
        .post("/users/register")
        .send({ ...registerInput, username: "other", email: "other@test.com" });
      expect(other.status).toBe(201);
      const otherCookie = refreshCookieOf(other);

      const res = await agent1.post("/users/logout_all");
      expect(res.status).toBe(204);

      // the other user's session still refreshes
      const refreshed = await request(app)
        .post("/users/refresh")
        .set("Cookie", otherCookie);
      expect(refreshed.status).toBe(200);

      // ...while every session of the calling user is revoked
      const ownReplay = await request(app)
        .post("/users/refresh")
        .set("Cookie", c1);
      expect(ownReplay.status).toBe(401);
    });
  });
});
