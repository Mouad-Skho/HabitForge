import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // dev only: forwards /api calls to your backend (adjust the port)
    proxy: { "/api": "http://localhost:8000" },
  },
});