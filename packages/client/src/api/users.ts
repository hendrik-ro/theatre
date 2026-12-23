// Typed API client for the users/auth endpoints. Login and register
// validate their payload against the shared schemas before sending, so
// invalid input never leaves the browser. Responses are runtime-checked
// against a wire variant of the shared user schema (see below), matching
// the pattern in meta.ts.
import { z } from "zod";
import {
  publicUserSchema,
  userLoginSchema,
  userRegistrationSchema,
} from "@theatre/shared";
import { apiFetch, authFetch } from "./client.js";

// JSON serialization turns the shared schema's Date fields into ISO
// strings, so publicUserSchema cannot parse API responses directly.
// The wire variant is derived from the shared schema — the contract
// still lives in @theatre/shared; only the transport mapping is here.
const isoDateTime = z.iso.datetime();

export const apiUserSchema = publicUserSchema.extend({
  emailVerifiedAt: isoDateTime.nullable(),
  lastLoginAt: isoDateTime.nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export type ApiUser = z.infer<typeof apiUserSchema>;

function jsonInit(method: string, payload: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}

export async function login(input: unknown): Promise<ApiUser> {
  const payload = userLoginSchema.parse(input);
  const { user } = await apiFetch<{ user: unknown }>(
    "/users/login",
    jsonInit("POST", payload),
  );
  return apiUserSchema.parse(user);
}

// The server logs the new user in on register (201 { user } + cookies).
export async function register(input: unknown): Promise<ApiUser> {
  const payload = userRegistrationSchema.parse(input);
  const { user } = await apiFetch<{ user: unknown }>(
    "/users/register",
    jsonInit("POST", payload),
  );
  return apiUserSchema.parse(user);
}

// Session probe: GET /users requires auth, and authFetch transparently
// refreshes an expired access token once before giving up.
export function fetchSelf(): Promise<ApiUser> {
  return authFetch<{ user: unknown }>("/users").then(({ user }) =>
    apiUserSchema.parse(user),
  );
}

// Requires a valid access token; authFetch refreshes first if it has
// expired. Callers clear local session state regardless of the outcome.
export function logout(): Promise<void> {
  return authFetch<{ message: string }>("/users/logout", {
    method: "POST",
  }).then(() => undefined);
}
