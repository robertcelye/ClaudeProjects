import { describe, expect, it } from "vitest";
import { newUserSchema, normalizeEmail, validateUserChanges } from "@/models/domain/user";
import { parseAppointmentForm } from "@/models/domain/appointment";
import { parseLocal } from "@/lib/dates";

describe("usuarios del panel", () => {
  it("normaliza el correo a minúsculas y exige contraseña de 8+", () => {
    const ok = newUserSchema.safeParse({ name: "Ana Ruiz", email: "ANA@Example.com", role: "VENTAS", password: "secreta123" });
    expect(ok.success && ok.data.email).toBe("ana@example.com");
    expect(newUserSchema.safeParse({ name: "Ana Ruiz", email: "ana@example.com", role: "VENTAS", password: "corta" }).success).toBe(false);
    expect(newUserSchema.safeParse({ name: "Ana Ruiz", email: "ana@example.com", role: "ROOT", password: "secreta123" }).success).toBe(false);
  });

  it("un administrador no puede desactivarse ni quitarse el rol", () => {
    expect(validateUserChanges("u1", "u1", { active: false })).toMatch(/No puedes desactivarte/);
    expect(validateUserChanges("u1", "u1", { role: "VENTAS" })).toMatch(/No puedes/);
    expect(validateUserChanges("u1", "u1", { role: "ADMIN", password: "nuevaclave" })).toBeUndefined();
  });

  it("sí puede cambiar a otros usuarios, validando rol y contraseña", () => {
    expect(validateUserChanges("u1", "u2", { active: false, role: "LOGISTICA" })).toBeUndefined();
    expect(validateUserChanges("u1", "u2", { role: "ROOT" })).toBe("Rol inválido");
    expect(validateUserChanges("u1", "u2", { password: "123" })).toBe("Mínimo 8 caracteres");
  });

  it("normalizeEmail recorta y pasa a minúsculas", () => {
    expect(normalizeEmail("  Ana@PG.com ")).toBe("ana@pg.com");
  });
});

describe("parseAppointmentForm", () => {
  it("calcula el fin con la duración y usa VIRTUAL por defecto", () => {
    const r = parseAppointmentForm({ start: "2026-07-01T10:00", duration: "90" });
    expect("error" in r).toBe(false);
    if (!("error" in r)) {
      expect(r.start).toEqual(parseLocal("2026-07-01T10:00"));
      expect(r.end).toEqual(parseLocal("2026-07-01T11:30"));
      expect(r.mode).toBe("VIRTUAL");
    }
  });

  it("usa 45 minutos si no se indica duración", () => {
    const r = parseAppointmentForm({ start: "2026-07-01T10:00", mode: "PRESENCIAL" });
    expect(!("error" in r) && r.end).toEqual(parseLocal("2026-07-01T10:45"));
    expect(!("error" in r) && r.mode).toBe("PRESENCIAL");
  });

  it.each([
    [{ start: "" }, "Fecha inválida"],
    [{ start: "2026-07-01T10:00", duration: "10" }, "Duración inválida"],
    [{ start: "2026-07-01T10:00", duration: "600" }, "Duración inválida"],
    [{ start: "2026-07-01T10:00", duration: "abc" }, "Duración inválida"],
  ])("rechaza %o", (form, error) => {
    expect(parseAppointmentForm(form)).toEqual({ error });
  });

  it("recorta ubicación y notas a su longitud máxima", () => {
    const r = parseAppointmentForm({ start: "2026-07-01T10:00", location: "x".repeat(400), notes: "y".repeat(3000) });
    expect(!("error" in r) && r.location.length).toBe(300);
    expect(!("error" in r) && r.notes.length).toBe(2000);
  });
});
