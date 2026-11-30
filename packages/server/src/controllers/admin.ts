import { revokeAllRefreshTokens } from "../db/queries/refreshTokens.js";
import type { AsyncRequestHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/errors.js";
import { logEvent } from "../logger.js";
import { requestId } from "./helpers.js";
import { getUserById, updateUser } from "../db/queries/users.js";

export const adminRevokeRefreshTokens: AsyncRequestHandler = async (
  req,
  res,
) => {
  const { userId } = req.params;
  if (typeof userId !== "string") throw new HttpError(400, "Invalid user id");
  await revokeAllRefreshTokens(userId);
  logEvent("admin_refresh_token_revocation", {
    requestId: requestId(res),
    userId: req.user?.id,
    revokedUserId: userId,
  });
  res.sendStatus(204);
};

export const adminPromoteUser: AsyncRequestHandler = async (req, res) => {
  const { userId } = req.params;
  if (typeof userId !== "string") throw new HttpError(400, "Invalid user id");

  const user = await getUserById(userId);
  if (!user) throw new HttpError(404, "User not found");

  if (user.role === "user") {
    const updated = await updateUser(user.id, { role: "admin" });
    const { passwordHash: _hash, ...updatedUser } = updated;
    logEvent("admin_promotion", {
      requestId: requestId(res),
      userId: req.user?.id,
      promotedUserId: updatedUser.id,
    });
    res.status(200).json(updatedUser);
    return;
  }

  throw new HttpError(400, "User is already admin");
};

export const adminDemoteUser: AsyncRequestHandler = async (req, res) => {
  const { userId } = req.params;
  if (typeof userId !== "string") throw new HttpError(400, "Invalid user id");

  const user = await getUserById(userId);
  if (!user) throw new HttpError(404, "User not found");

  if (user.role === "admin") {
    const updated = await updateUser(user.id, { role: "user" });
    const { passwordHash: _hash, ...updatedUser } = updated;
    logEvent("admin_demotion", {
      requestId: requestId(res),
      userId: req.user?.id,
      demotedUserId: updatedUser.id,
    });
    res.status(200).json(updatedUser);
    return;
  }

  throw new HttpError(400, "User is not an admin");
};
