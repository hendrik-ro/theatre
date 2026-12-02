import { getMetaData } from "../db/queries/meta.js";
import type { AsyncRequestHandler } from "../utils/asyncHandler.js";

export const metaGetData: AsyncRequestHandler = async (_req, res) => {
  const meta = await getMetaData();
  res.status(200).json(meta);
};
