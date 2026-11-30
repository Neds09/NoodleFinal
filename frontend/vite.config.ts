import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  // Kūrimo metu užklausos /api/... persiunčiamos NestJS serveriui
  server: { proxy: { "/api": "http://localhost:3000" } },
  resolve: {
    // leidžia rašyti import ... from "@/components/..."
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
