// Generic data-loading hook for GET-style requests: loading, error and
// data state plus a manual reload. Extracted from the pattern first
// written inline in Statistics so every feature shares one policy.
import { useEffect, useRef, useState } from "react";

export interface UseApiResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  reload: () => void;
  updateData: (updater: (data: T) => T) => void;
}

interface ApiState<T> {
  key: string;
  data: T | null;
  error: Error | null;
}

// `key` identifies the request: when it changes (new filters, new id),
// the effect refetches and data/error read as null until the fresh
// response lands — "latest request wins", so a slow earlier response
// can never overwrite a newer one. reload() bumps the key to retry.
// The fetcher is intentionally not a dependency: the effect only runs
// when the key changes, and the closure captured then is current.
export function useApi<T>(
  fetcher: () => Promise<T>,
  key: string,
): UseApiResult<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ApiState<T>>({
    key: "",
    data: null,
    error: null,
  });
  const requestId = useRef(0);

  // Latest-ref pattern: callers pass an inline closure (e.g. capturing
  // the current filters); this keeps the effect's view of it current
  // without making the closure a dependency, which would re-trigger
  // the fetch on every render. Effects run in declaration order, so
  // the ref is fresh before the fetch effect sees it.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const effectiveKey = attempt > 0 ? `${key}#${attempt}` : key;
  const loading = state.key !== effectiveKey;

  useEffect(() => {
    const id = ++requestId.current;
    fetcherRef
      .current()
      .then((data) => {
        if (requestId.current === id) {
          setState({ key: effectiveKey, data, error: null });
        }
      })
      .catch((err: unknown) => {
        if (requestId.current === id) {
          setState({
            key: effectiveKey,
            data: null,
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      });
    // oxlint react-hooks/exhaustive-deps: fetcher is intentionally
    // excluded — it is read through fetcherRef, which tracks the
    // latest closure; see the comment above.
  }, [effectiveKey]);

  return {
    data: loading ? null : state.data,
    error: loading ? null : state.error,
    loading,
    reload: () => setAttempt((a) => a + 1),
    // Patch the cached data without refetching — for mutations whose
    // post-condition is deterministic (e.g. a watchlist toggle: add ⇒
    // inWatchlist true, remove ⇒ false). No-op while a fetch is in
    // flight (data reads null then); the in-flight response brings
    // fresh state anyway. Failures are the caller's job: revert via
    // another updateData or reload() for authoritative state.
    updateData: (updater) =>
      setState((current) =>
        current.data === null
          ? current
          : { ...current, data: updater(current.data) },
      ),
  };
}
