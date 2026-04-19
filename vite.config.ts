import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  cacheDir: ".vite-cache",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
