// Fetch stubbing for the API-layer tests. Uses the real Response class
// so apiFetch exercises genuine res.ok/status/json behavior. Canned
// responses are consumed in order; each entry records the request so
// tests can assert on call counts, URLs and payloads.
import { vi } from "vitest";

export interface StubEntry {
  status: number;
  body?: unknown;
  // Constructed Responses carry an empty statusText; browsers populate
  // it, so tests that exercise the statusText fallback set it here.
  statusText?: string;
}

export interface RecordedRequest {
  url: string;
  method: string;
  body: string | null;
}

export function stubFetch(entries: StubEntry[]): {
  requests: RecordedRequest[];
} {
  const requests: RecordedRequest[] = [];
  let index = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      // Empty entry lists are a test-authoring bug: fail loudly instead
      // of silently replaying the last canned response forever.
      const entry = entries[index];
      if (!entry) throw new Error(`stubFetch: no canned response #${index}`);
      index += 1;
      requests.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? init.body : null,
      });
      return Promise.resolve(
        new Response(
          entry.body === undefined ? null : JSON.stringify(entry.body),
          {
            status: entry.status,
            statusText: entry.statusText ?? "",
            headers:
              entry.body === undefined
                ? undefined
                : { "Content-Type": "application/json" },
          },
        ),
      );
    }),
  );
  return { requests };
}
