import { Router } from "express";
import { requireAdmin, requireSuper } from "../middleware/requireAdmin.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  adminDemoteUser,
  adminPromoteUser,
  adminRevokeRefreshTokens,
} from "../controllers/admin.js";

export const adminRouter = Router();

adminRouter.use(requireAdmin);

// Role model: super is bootstrap-only (first user) and permanent — no route
// writes a super's role, and there is intentionally no recovery path yet.
// Admins grow the admin set; only supers shrink it.
adminRouter.delete("/revoke/:userId", asyncHandler(adminRevokeRefreshTokens));
adminRouter.patch("/promote/:userId", asyncHandler(adminPromoteUser));
adminRouter.patch(
  "/demote/:userId",
  requireSuper,
  asyncHandler(adminDemoteUser),
);

export default adminRouter;
