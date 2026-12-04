import { metaDataSchema, type MetaData } from "@theatre/shared";
import { apiFetch } from "./client.js";

// Runtime-validate the response against the shared contract: a schema
// change on the server fails here with a clear error instead of
// surfacing as a rendering bug.
export function fetchMetaData(): Promise<MetaData> {
  return apiFetch<unknown>("/meta").then((data) => metaDataSchema.parse(data));
}
