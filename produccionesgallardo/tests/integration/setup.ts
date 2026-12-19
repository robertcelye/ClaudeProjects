import { afterAll, beforeEach } from "vitest";
import { prisma } from "@/lib/db";
import "./test-db";

if (!process.env.DATABASE_URL?.includes("test")) throw new Error("DATABASE_URL de integración no apunta a una base de pruebas");

// Cada prueba parte de una base de datos vacía.
beforeEach(async () => {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
});

afterAll(() => prisma.$disconnect());
