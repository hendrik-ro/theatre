import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { metaGetData } from "../controllers/meta.js";

export const metaRouter = Router();

metaRouter.get("/", asyncHandler(metaGetData));

export default metaRouter;
