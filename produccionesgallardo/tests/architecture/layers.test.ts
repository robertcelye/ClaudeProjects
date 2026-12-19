// Prueba de arquitectura: verifica la regla de dependencias del monolito MVC
// leyendo los imports de cada archivo de src/.
//
//   app (router) → views / actions / controllers
//   actions      → controllers (+ servicios para tareas en segundo plano)
//   controllers  → models (dominio + repositorios) / services
//   services     → models
//   repositories → lib/db + dominio
//   domain       → solo lib puras (fechas, teléfonos)
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(import.meta.dirname, "../../src");

interface ImportRef {
  file: string;
  spec: string;
  typeOnly: boolean;
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const IMPORT_RE = /^\s*(import|export)\s+(type\s+)?[^"';]*?from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm;

function importsOf(file: string): ImportRef[] {
  const code = fs.readFileSync(file, "utf8");
  const out: ImportRef[] = [];
  for (const m of code.matchAll(IMPORT_RE)) {
    let spec = m[3] ?? m[4];
    if (spec.startsWith(".")) spec = "@/" + path.relative(SRC, path.resolve(path.dirname(file), spec)).split(path.sep).join("/");
    out.push({ file: path.relative(SRC, file).split(path.sep).join("/"), spec, typeOnly: Boolean(m[2]) });
  }
  return out;
}

const all = walk(SRC).flatMap(importsOf);
const layer = (prefix: string) => all.filter((i) => i.file.startsWith(prefix));

function violations(refs: ImportRef[], forbidden: RegExp[], opts: { allowTypes?: boolean } = {}) {
  return refs.filter((r) => !(opts.allowTypes && r.typeOnly) && forbidden.some((f) => f.test(r.spec))).map((r) => `${r.file} → ${r.spec}`);
}

describe("arquitectura MVC (regla de dependencias)", () => {
  it("existen las capas esperadas", () => {
    for (const dir of ["app", "actions", "controllers", "models/domain", "models/repositories", "services", "views", "lib"]) {
      expect(fs.existsSync(path.join(SRC, dir)), dir).toBe(true);
    }
  });

  it("Modelo/dominio es puro: sin BD, framework ni capas superiores", () => {
    expect(violations(layer("models/domain/"), [/^@prisma\//, /^@\/lib\/db/, /^@\/lib\/auth/, /^next/, /^react/, /^@\/models\/repositories/, /^@\/services/, /^@\/controllers/, /^@\/views/, /^@\/actions/, /^@\/app/])).toEqual([]);
  });

  it("Repositorios solo dependen de la BD y del dominio", () => {
    expect(violations(layer("models/repositories/"), [/^next/, /^react/, /^@\/services/, /^@\/controllers/, /^@\/views/, /^@\/actions/, /^@\/app/])).toEqual([]);
  });

  it("Servicios no conocen controladores, vistas ni el framework web", () => {
    expect(violations(layer("services/"), [/^next/, /^react/, /^@\/controllers/, /^@\/views/, /^@\/actions/, /^@\/app/, /^@\/lib\/db/])).toEqual([]);
  });

  it("Controladores son independientes de Next.js y de la vista", () => {
    expect(violations(layer("controllers/"), [/^next/, /^react/, /^@\/views/, /^@\/actions/, /^@\/app/, /^@\/lib\/db/, /^@\/lib\/auth/])).toEqual([]);
  });

  it("Adaptadores (server actions) delegan en controladores, nunca en la BD", () => {
    expect(violations(layer("actions/"), [/^@\/lib\/db/, /^@prisma\//, /^@\/models\/repositories/, /^@\/views/, /^@\/app/])).toEqual([]);
  });

  it("Vistas no acceden a datos: solo tipos de los controladores", () => {
    expect(violations(layer("views/"), [/^@\/lib\/db/, /^@prisma\//, /^@\/lib\/auth/, /^@\/models\/repositories/, /^@\/services/, /^@\/controllers/, /^@\/app/], { allowTypes: true })).toEqual([]);
  });

  it("Las rutas de app/ son delgadas: sin BD, repositorios ni servicios", () => {
    expect(violations(layer("app/"), [/^@\/lib\/db/, /^@prisma\//, /^@\/models\/repositories/, /^@\/services/])).toEqual([]);
  });

  it("Infraestructura (lib) no depende de capas de la aplicación", () => {
    expect(violations(layer("lib/"), [/^@\/controllers/, /^@\/views/, /^@\/actions/, /^@\/services/, /^@\/models\/repositories/, /^@\/app/])).toEqual([]);
  });

  it("los componentes cliente no importan módulos solo de servidor", () => {
    const clientFiles = walk(SRC).filter((f) => /^["']use client["']/.test(fs.readFileSync(f, "utf8").trimStart()));
    const bad = clientFiles.flatMap(importsOf).filter((r) => !r.typeOnly && /^(@\/lib\/(db|auth)|@\/models\/repositories|@\/services|@\/controllers|server-only)/.test(r.spec));
    expect(bad.map((r) => `${r.file} → ${r.spec}`)).toEqual([]);
  });

  it("detecta imports (autoprueba del analizador)", () => {
    expect(all.length).toBeGreaterThan(100);
    expect(all.some((r) => r.file === "app/(public)/page.tsx" && r.spec === "@/controllers/public/home.controller")).toBe(true);
  });
});
