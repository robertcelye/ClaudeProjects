import { defineConfig } from "vitest/config";
import path from "node:path";

// Pruebas de integración contra PostgreSQL real (base de datos de pruebas aislada).
// Debe coincidir con tests/integration/test-db.ts (que además valida que el nombre contenga "test").
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://gallardo:gallardo@localhost:5432/gallardo_test?schema=public";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    env: { DATABASE_URL: TEST_DATABASE_URL, WHATSAPP_TOKEN: "", WHATSAPP_PHONE_NUMBER_ID: "", ANTHROPIC_API_KEY: "" },
    globalSetup: ["tests/integration/global-setup.ts"],
    setupFiles: ["tests/integration/setup.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
