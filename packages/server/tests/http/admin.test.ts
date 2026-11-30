import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/index.js";
import { createSession, type SessionUser, type TestAgent } from "./helpers.js";
import { resetDB, ZERO_UUID } from "../helpers.js";
import { getRefreshTokenHashesOf } from "../../src/db/queries/refreshTokens.js";
import { getUserById } from "../../src/db/queries/users.js";

let superAgent: TestAgent;
let superUser: SessionUser;
let userAgent: TestAgent;
let normalUser: SessionUser;

describe("/admin", () => {
  beforeEach(async () => {
    await resetDB();
    ({ agent: superAgent, user: superUser } =
      await createSession("superAgent"));
    ({ agent: userAgent, user: normalUser } = await createSession("userAgent"));
  });

  describe("PATCH /admin/promote/:userId", () => {
    it("requires authentication", async () => {
      const res = await request(app).patch(`/admin/promote/${ZERO_UUID}`);

      expect(res.status).toBe(401);
    });

    it("requires authorization", async () => {
      const res = await userAgent.patch(`/admin/promote/${ZERO_UUID}`);

      expect(res.status).toBe(403);
    });

    it("responds 404 for unknown user ids", async () => {
      const res = await superAgent.patch(`/admin/promote/${ZERO_UUID}`);

      expect(res.status).toBe(404);
    });

    it("promotes a user to admin", async () => {
      const res = await superAgent.patch(`/admin/promote/${normalUser.id}`);

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("admin");
      expect(await getUserById(normalUser.id)).toMatchObject({ role: "admin" });
    });

    it("throws when promoting a non-user", async () => {
      await superAgent.patch(`/admin/promote/${normalUser.id}`);
      const res = await superAgent.patch(`/admin/promote/${normalUser.id}`);

      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /admin/demote/:userId", () => {
    it("requires authentication", async () => {
      const res = await request(app).patch(`/admin/demote/${ZERO_UUID}`);

      expect(res.status).toBe(401);
    });

    it("requires authorization", async () => {
      await superAgent.patch(`/admin/promote/${normalUser.id}`); // requireSuper
      const res = await userAgent.patch(`/admin/demote/${ZERO_UUID}`);

      expect(res.status).toBe(403);
    });

    it("responds 404 for unknown user ids", async () => {
      const res = await superAgent.patch(`/admin/demote/${ZERO_UUID}`);

      expect(res.status).toBe(404);
    });

    it("demotes an admin to user", async () => {
      await superAgent.patch(`/admin/promote/${normalUser.id}`);
      expect(await getUserById(normalUser.id)).toMatchObject({ role: "admin" });
      const res = await superAgent.patch(`/admin/demote/${normalUser.id}`);

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("user");
      expect(await getUserById(normalUser.id)).toMatchObject({ role: "user" });
    });

    it("throws when demoting a non-admin user", async () => {
      const res = await superAgent.patch(`/admin/demote/${normalUser.id}`);

      expect(res.status).toBe(400);
    });

    it("responds 400 when demoting a super user", async () => {
      const res = await superAgent.patch(`/admin/demote/${superUser.id}`);

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /admin/revoke/:userId", () => {
    it("revokes all of a user's refresh tokens", async () => {
      const res = await superAgent.delete(`/admin/revoke/${normalUser.id}`);
      expect(res.status).toBe(204);

      const tokenHashes = await getRefreshTokenHashesOf(normalUser.id);
      expect(tokenHashes.every((hash) => hash.revoked)).toBe(true);
    });

    it("requires authentication", async () => {
      const res = await request(app).delete(`/admin/revoke/${ZERO_UUID}`);

      expect(res.status).toBe(401);
    });

    it("requires authorization", async () => {
      const res = await userAgent.delete(`/admin/revoke/${ZERO_UUID}`);

      expect(res.status).toBe(403);
    });

    it("responds 204 for unknown ids", async () => {
      const res = await superAgent.delete(`/admin/revoke/${ZERO_UUID}`);

      expect(res.status).toBe(204);
    });
  });
});
