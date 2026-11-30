import { and, eq, gt } from "drizzle-orm";
import { db } from "../index.js";
import { refreshTokens } from "../schema/refreshTokens.sql.js";
import { assertUUID, firstOrUndefined } from "./utils.js";

export async function createRefreshToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<void> {
  assertUUID(userId);
  await db.insert(refreshTokens).values({ userId, tokenHash, expiresAt });
}

// Returns the owning user id only while the token is active: revoked or
// expired rows never match, so a replayed stolen token refreshes nothing.
export async function getUserIdByRefreshToken(
  hash: string,
): Promise<string | undefined> {
  const result = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, hash),
        eq(refreshTokens.revoked, false),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    );
  return firstOrUndefined(result)?.userId;
}

export async function revokeAllRefreshTokens(userId: string): Promise<void> {
  assertUUID(userId);
  await db
    .update(refreshTokens)
    .set({ revoked: true })
    .where(eq(refreshTokens.userId, userId));
}

export async function revokeRefreshToken(
  userId: string,
  hash: string,
): Promise<void> {
  assertUUID(userId);
  await db
    .update(refreshTokens)
    .set({ revoked: true })
    .where(
      and(eq(refreshTokens.userId, userId), eq(refreshTokens.tokenHash, hash)),
    );
}

export async function getRefreshTokenHashesOf(
  userId: string,
): Promise<{ tokenHash: string; revoked: boolean }[]> {
  assertUUID(userId);
  const rows = await db
    .select({
      tokenHash: refreshTokens.tokenHash,
      revoked: refreshTokens.revoked,
    })
    .from(refreshTokens)
    .where(eq(refreshTokens.userId, userId));
  return rows;
}
