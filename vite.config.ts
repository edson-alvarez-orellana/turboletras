import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import { MANIFIESTO } from "./scripts/pwa/manifiesto";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // El usuario decide cuándo actualizar: nunca se recarga sola en medio de una lectura.
      registerType: "prompt",
      manifest: MANIFIESTO,
      // Los íconos y las fuentes ya están en public/; se guardan para el uso sin conexión.
      includeAssets: ["icons/*.png", "fonts/*.woff2"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,woff2,webmanifest}"],
        navigateFallback: "/index.html",
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: "es2022" },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
