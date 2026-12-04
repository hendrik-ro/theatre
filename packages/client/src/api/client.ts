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

  return res.json() as Promise<T>;
}
