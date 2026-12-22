import { defineConfig, devices } from "@playwright/test";

const direccion = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // En CI, además, cada falla queda como anotación del check (legible sin abrir el registro).
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: { baseURL: direccion },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Se prueba la versión compilada (`dist/`), la misma que se publicará.
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: direccion,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
