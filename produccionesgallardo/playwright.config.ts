import { defineConfig, devices } from "@playwright/test";

// E2E sobre el build de producción (`npm run build` antes) y una base de datos sembrada con SEED_MODE=demo.
const PORT = Number(process.env.E2E_PORT ?? 3300);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const E2E_DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://gallardo:gallardo@localhost:5432/gallardo_e2e?schema=public";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `${BASE_URL}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        env: {
          DATABASE_URL: E2E_DATABASE_URL,
          AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-secret-solo-para-pruebas-0123456789",
          ANTHROPIC_API_KEY: "",
          WHATSAPP_TOKEN: "",
          WHATSAPP_VERIFY_TOKEN: "e2e-verify",
        },
      },
});
