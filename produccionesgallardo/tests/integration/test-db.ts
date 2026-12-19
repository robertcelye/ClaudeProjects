export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://gallardo:gallardo@localhost:5432/gallardo_test?schema=public";

// Salvaguarda: la suite trunca tablas, así que nunca debe apuntar a una base que no sea de pruebas.
if (!/test/i.test(new URL(TEST_DATABASE_URL).pathname)) {
  throw new Error(`La base de datos de integración debe llamarse *test*: ${TEST_DATABASE_URL}`);
}
