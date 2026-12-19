// Aplica las migraciones pendientes sobre la base de datos de pruebas antes de la suite.
// `migrate deploy` no borra datos; el aislamiento entre pruebas lo da el TRUNCATE de setup.ts.
import { execSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./test-db";

export default function setup() {
  execSync("npx prisma migrate deploy", { stdio: "inherit", env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL } });
}
