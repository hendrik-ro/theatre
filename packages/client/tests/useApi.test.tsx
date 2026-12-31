// @vitest-environment jsdom
// Tests for the useApi hook: latest-request-wins, refetch on key
// change, manual reload, error capture. This is the one DOM-dependent
// file — renderHook needs it — hence the per-file jsdom environment.
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useApi } from "../src/hooks/useApi.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useApi", () => {
  it("refetches when the key changes", async () => {
    const fetcher = vi.fn(() => Promise.resolve("first"));
    const { result, rerender } = renderHook(
      ({ key }) => useApi(() => fetcher(), key),
      { initialProps: { key: "a" } },
    );
    await act(async () => {});
    expect(result.current.data).toBe("first");

    fetcher.mockReturnValue(Promise.resolve("second"));
    await act(async () => {
      rerender({ key: "b" });
    });
    expect(result.current.data).toBe("second");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("never lets a slow earlier response overwrite a newer one", async () => {
    const slow = deferred<string>();
    const fetcher = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(Promise.resolve("fresh"));
    const { result, rerender } = renderHook(
      ({ key }) => useApi(() => fetcher(), key),
      { initialProps: { key: "a" } },
    );
    await act(async () => {}); // slow request in flight

    await act(async () => {
      rerender({ key: "b" }); // newer request answers first
    });
    expect(result.current.data).toBe("fresh");

    await act(async () => {
      slow.resolve("stale"); // the slow response lands late
    });
    expect(result.current.data).toBe("fresh"); // and must not win
  });

  it("reload() refetches with the same key", async () => {
    const fetcher = vi.fn(() => Promise.resolve("data"));
    const { result } = renderHook(() => useApi(() => fetcher(), "key"));
    await act(async () => {});
    await act(async () => {
      result.current.reload();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBe("data");
  });

  it("captures fetch errors as error state instead of throwing", async () => {
    const fetcher = vi.fn(() => Promise.reject(new Error("boom")));
    const { result } = renderHook(() => useApi(() => fetcher(), "key"));
    await act(async () => {});
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe("boom");
    expect(result.current.data).toBeNull();
  });

  it("updateData patches cached data without refetching", async () => {
    const fetcher = vi.fn(() => Promise.resolve({ count: 1 }));
    const { result } = renderHook(() => useApi(() => fetcher(), "key"));
    await act(async () => {});

    await act(async () => {
      result.current.updateData((data) => ({ count: data.count + 1 }));
    });
    expect(result.current.data).toEqual({ count: 2 });
    expect(fetcher).toHaveBeenCalledTimes(1); // no refetch
  });

  it("updateData is a no-op before the first response arrives", async () => {
    const slow = deferred<string>();
    const { result } = renderHook(() => useApi(() => slow.promise, "key"));

    await act(async () => {
      result.current.updateData((data) => data + "!");
    });
    expect(result.current.data).toBeNull();

    await act(async () => {
      slow.resolve("late");
    });
    expect(result.current.data).toBe("late"); // response wins, unpatched
  });
});
