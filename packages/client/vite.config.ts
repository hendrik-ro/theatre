import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// No dev proxy is configured: the API server enables CORS for the dev
// origin (see ALLOWED_ORIGINS in .env.example), and the typed API client
// will call the API origin directly in both dev and production.
export default defineConfig({
  plugins: [react()],
});
