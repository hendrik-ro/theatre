import { defineConfig } from "vitest/config";

// Plain node environment: the suite tests the contract boundary, the
// API layer and pure helpers, which need no DOM. The one DOM-dependent
// file (the useApi hook tests) opts into jsdom per-file with the
// @vitest-environment comment instead of paying jsdom for every file.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    // Pinned so URL assertions in the api tests are deterministic.
    env: { VITE_API_URL: "http://test" },
  },
});
