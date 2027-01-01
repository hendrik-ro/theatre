import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { hashToken } from "../../src/auth/hash.js";
import { db } from "../../src/db/index.js";
import {
  createRefreshToken,
  rotateRefreshToken,
} from "../../src/db/queries/refreshTokens.js";
import { refreshTokens } from "../../src/db/schema/refreshTokens.sql.js";
import { createTestUser, resetDB } from "../helpers.js";

const OLD_HASH = hashToken("old-token");
const NEW_HASH = hashToken("new-token");
const OTHER_HASH = hashToken("other-token");

const future = () => new Date(Date.now() + 60_000);
const replacement = (tokenHash: string) => ({
  tokenHash,
  expiresAt: future(),
});

async function findToken(hash: string) {
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hash));
  return row;
}

async function allTokens() {
  return db.select().from(refreshTokens);
}

beforeEach(async () => {
  await resetDB();
});

describe("rotateRefreshToken", () => {
  it("consumes the old token and inserts the replacement", async () => {
    const user = await createTestUser();
    const oldExpiry = future();
    const newExpiry = new Date(Date.now() + 120_000);
    await createRefreshToken(user.id, OLD_HASH, oldExpiry);

    await expect(
      rotateRefreshToken(OLD_HASH, user.id, {
        tokenHash: NEW_HASH,
        expiresAt: newExpiry,
      }),
    ).resolves.toBe(true);

    expect(await findToken(OLD_HASH)).toMatchObject({
      userId: user.id,
      tokenHash: OLD_HASH,
      expiresAt: oldExpiry,
      revoked: true,
    });
    expect(await findToken(NEW_HASH)).toMatchObject({
      userId: user.id,
      tokenHash: NEW_HASH,
      expiresAt: newExpiry,
      revoked: false,
    });
    expect(await allTokens()).toHaveLength(2);
  });

  it("rejects replay without inserting another replacement", async () => {
    const user = await createTestUser();
    await createRefreshToken(user.id, OLD_HASH, future());
    await rotateRefreshToken(OLD_HASH, user.id, replacement(NEW_HASH));

    await expect(
      rotateRefreshToken(OLD_HASH, user.id, replacement(OTHER_HASH)),
    ).resolves.toBe(false);

    expect(await findToken(OLD_HASH)).toMatchObject({ revoked: true });
    expect(await findToken(NEW_HASH)).toMatchObject({ revoked: false });
    expect(await findToken(OTHER_HASH)).toBeUndefined();
    expect(await allTokens()).toHaveLength(2);
  });

  it("rejects a mismatched expected user without consuming the token", async () => {
    const user = await createTestUser();
    const otherUser = await createTestUser("other", "other@test.com");
    await createRefreshToken(user.id, OLD_HASH, future());

    await expect(
      rotateRefreshToken(OLD_HASH, otherUser.id, replacement(NEW_HASH)),
    ).resolves.toBe(false);

    expect(await findToken(OLD_HASH)).toMatchObject({
      userId: user.id,
      revoked: false,
    });
    expect(await findToken(NEW_HASH)).toBeUndefined();
    expect(await allTokens()).toHaveLength(1);
  });

  it("rejects an expired token without inserting a replacement", async () => {
    const user = await createTestUser();
    await createRefreshToken(user.id, OLD_HASH, new Date(Date.now() - 60_000));

    await expect(
      rotateRefreshToken(OLD_HASH, user.id, replacement(NEW_HASH)),
    ).resolves.toBe(false);

    expect(await findToken(OLD_HASH)).toMatchObject({ revoked: false });
    expect(await findToken(NEW_HASH)).toBeUndefined();
    expect(await allTokens()).toHaveLength(1);
  });

  it("rejects a malformed expected user id", async () => {
    await expect(
      rotateRefreshToken(OLD_HASH, "malformed-user-id", replacement(NEW_HASH)),
    ).rejects.toMatchObject({
      message: "Invalid UUID",
      status: 400,
      name: "HttpError",
    });

    expect(await allTokens()).toHaveLength(0);
  });

  it("rolls back consumption when replacement insertion fails", async () => {
    const user = await createTestUser();
    await createRefreshToken(user.id, OLD_HASH, future());

    await expect(
      rotateRefreshToken(OLD_HASH, user.id, replacement(OLD_HASH)),
    ).rejects.toMatchObject({
      cause: { code: "23505" },
    });

    expect(await findToken(OLD_HASH)).toMatchObject({ revoked: false });
    expect(await allTokens()).toHaveLength(1);
  });

  it("allows only one concurrent rotation of the same token", async () => {
    const user = await createTestUser();
    await createRefreshToken(user.id, OLD_HASH, future());

    const results = await Promise.all([
      rotateRefreshToken(OLD_HASH, user.id, replacement(NEW_HASH)),
      rotateRefreshToken(OLD_HASH, user.id, replacement(OTHER_HASH)),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(results.filter((result) => !result)).toHaveLength(1);

    const rows = await allTokens();
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.tokenHash === OLD_HASH)?.revoked).toBe(true);

    const activeReplacements = rows.filter(
      (row) => row.tokenHash !== OLD_HASH && !row.revoked,
    );
    expect(activeReplacements).toHaveLength(1);
    expect([NEW_HASH, OTHER_HASH]).toContain(activeReplacements[0]?.tokenHash);
  });
});
