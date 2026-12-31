// Shared fetch wrapper for the typed API client modules.
// The server's error handler always answers non-2xx with JSON of the
// shape { message: string } (see server errorHandler.ts), so every
// failure surfaces here as an ApiError carrying that message.

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Uniform mutation-error text for catch blocks: ApiError (and any
// Error) contributes its message, anything else gets the caller's
// fallback. Replaces the repeated `err instanceof Error ? … : …`
// ternaries across the feature components.
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const API_URL = import.meta.env.VITE_API_URL;

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    // The API uses cookie-based refresh tokens; include credentials so
    // authenticated calls work without per-call configuration.
    credentials: "include",
    ...init,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw new ApiError(res.status, body?.message ?? res.statusText);
  }

  // 204 No Content has no body; res.json() would throw on it. Mutations
  // like the watchlist endpoints answer 204, so they resolve to undefined.
  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

// Single-flight refresh: concurrent 401s share one POST /users/refresh.
// The server rotates the refresh cookie on every call (it revokes the
// presented token before issuing a new one), so parallel refreshes
// would invalidate each other and effectively log the user out.
let refreshInFlight: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = apiFetch("/users/refresh", { method: "POST" })
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

// For authenticated calls: on 401, try one refresh and replay the
// request once — the rotated access cookie is sent automatically.
// If the refresh also fails, the original 401 propagates.
export async function authFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  try {
    return await apiFetch<T>(path, init);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      (await refreshSession())
    ) {
      return apiFetch<T>(path, init);
    }
    throw error;
  }
}
