import { describe, expect, it } from "vitest";
import { assetSchema, peakReserved, resolveTransferHours, transferRuleSchema } from "@/models/domain/inventory";
import { parseLocal } from "@/lib/dates";
import type { Reservation } from "@/models/domain/availability";

const assetForm = { name: "Line array L-Acoustics", category: "AUDIO", unit: "caja", totalStock: "12", maintenanceUnits: "2", dailyRate: "45.5" };

describe("assetSchema", () => {
  it("convierte números del formulario y la casilla de visibilidad", () => {
    const r = assetSchema.safeParse({ ...assetForm, publicVisible: "on" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ totalStock: 12, maintenanceUnits: 2, dailyRate: 45.5, publicVisible: true, description: "" });
  });

  it("una casilla sin marcar es false", () => {
    const r = assetSchema.safeParse(assetForm);
    expect(r.success && r.data.publicVisible).toBe(false);
  });

  it("no permite más unidades en mantenimiento que el stock total", () => {
    const r = assetSchema.safeParse({ ...assetForm, maintenanceUnits: "13" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]).toMatchObject({ path: ["maintenanceUnits"], message: "Las unidades en mantenimiento no pueden superar el stock total" });
  });

  it("rechaza categorías desconocidas y stock negativo", () => {
    expect(assetSchema.safeParse({ ...assetForm, category: "LUCES" }).success).toBe(false);
    expect(assetSchema.safeParse({ ...assetForm, totalStock: "-1", maintenanceUnits: "0" }).success).toBe(false);
  });
});

describe("transferRuleSchema", () => {
  it("convierte coordenadas vacías a null y valida rangos", () => {
    const r = transferRuleSchema.safeParse({ canton: "Pasaje", province: "El Oro", extraHours: "2", lat: "", lng: "-79.8", covered: "on" });
    expect(r.success && r.data).toMatchObject({ extraHours: 2, lat: null, lng: -79.8, covered: true });
    expect(transferRuleSchema.safeParse({ canton: "Pasaje", province: "El Oro", extraHours: "2", lat: "95" }).success).toBe(false);
    expect(transferRuleSchema.safeParse({ canton: "Pasaje", province: "El Oro", extraHours: "300" }).success).toBe(false);
  });
});

describe("peakReserved", () => {
  const res = (id: string, start: string, end: string, quantity: number): Reservation => ({
    requestId: id,
    start: parseLocal(start),
    end: parseLocal(end),
    items: [{ assetId: "a1", quantity }],
  });

  it("devuelve el máximo diario, no la suma de toda la ventana", () => {
    const reservations = [res("r1", "2026-07-01T08:00", "2026-07-02T08:00", 4), res("r2", "2026-07-05T08:00", "2026-07-06T02:00", 6), res("r3", "2026-07-05T10:00", "2026-07-05T23:00", 3)];
    expect(peakReserved("a1", reservations, parseLocal("2026-06-30T15:00"), 10)).toBe(9);
  });

  it("ignora reservas fuera de la ventana y otros activos", () => {
    const reservations = [res("r1", "2026-08-01T08:00", "2026-08-02T08:00", 4)];
    expect(peakReserved("a1", reservations, parseLocal("2026-07-01T00:00"), 10)).toBe(0);
    expect(peakReserved("otro", [res("r1", "2026-07-01T08:00", "2026-07-02T08:00", 4)], parseLocal("2026-07-01T00:00"), 10)).toBe(0);
  });
});

describe("resolveTransferHours", () => {
  it("usa la regla del cantón si existe", () => {
    expect(resolveTransferHours({ extraHours: 3 }, { extraHours: 30 }, "OTRA_PROVINCIA")).toBe(3);
  });
  it("fuera de El Oro usa la regla genérica o 24 h por defecto", () => {
    expect(resolveTransferHours(null, { extraHours: 30 }, "OTRA_PROVINCIA")).toBe(30);
    expect(resolveTransferHours(null, null, "OTRA_PROVINCIA")).toBe(24);
  });
  it("Machala sin regla no suma traslado", () => {
    expect(resolveTransferHours(null, { extraHours: 30 }, "MACHALA")).toBe(0);
  });
});
