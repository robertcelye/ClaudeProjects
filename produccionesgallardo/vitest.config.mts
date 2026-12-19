import { defineConfig } from "vitest/config";
import path from "node:path";

// Pruebas rápidas sin base de datos: dominio, controladores (con dobles) y arquitectura.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/architecture/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/models/**", "src/controllers/**", "src/services/**", "src/lib/**"],
      exclude: ["src/lib/db.ts", "src/lib/auth.ts"],
      reporter: ["text-summary", "html", "lcov"],
      // Los repositorios se cubren en la suite de integración; aquí se exige alto en el núcleo puro.
      thresholds: {
        "src/models/domain/**": { lines: 90, functions: 85, branches: 80 },
        "src/controllers/core/**": { lines: 100 },
      },
    },
  },
});
