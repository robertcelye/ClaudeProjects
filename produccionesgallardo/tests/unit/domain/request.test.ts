import { describe, expect, it } from "vitest";
import { advancesOnAppointment, isStatus, planStatusChange, requestDetailsSchema, shortageWarning, statusAfterQuoteSent, statusLabel } from "@/models/domain/request";
import type { AvailabilityLine } from "@/models/domain/availability";

describe("ciclo de vida de la solicitud", () => {
  it("reconoce estados válidos", () => {
    expect(isStatus("CONFIRMADO")).toBe(true);
    expect(isStatus("INVENTADO")).toBe(false);
    expect(statusLabel("INVENTADO")).toBe("INVENTADO");
  });

  it("CONFIRMADO reserva inventario y pausa la IA", () => {
    expect(planStatusChange("CONFIRMADO")).toEqual({ reserveInventory: true, releaseInventory: false, pauseAi: true });
  });

  it("FINALIZADO conserva el bloqueo como histórico", () => {
    expect(planStatusChange("FINALIZADO")).toEqual({ reserveInventory: false, releaseInventory: false, pauseAi: false });
  });

  it("CANCELADO libera inventario y pausa la IA", () => {
    expect(planStatusChange("CANCELADO")).toEqual({ reserveInventory: false, releaseInventory: true, pauseAi: true });
  });

  it.each(["NUEVO", "IA_RESPONDIDO", "CITA_AGENDADA", "COTIZACION_ENVIADA"] as const)("%s libera inventario sin pausar la IA", (s) => {
    expect(planStatusChange(s)).toEqual({ reserveInventory: false, releaseInventory: true, pauseAi: false });
  });

  it("agendar una cita solo avanza leads tempranos", () => {
    expect(advancesOnAppointment("NUEVO")).toBe(true);
    expect(advancesOnAppointment("IA_RESPONDIDO")).toBe(true);
    expect(advancesOnAppointment("COTIZACION_ENVIADA")).toBe(false);
  });

  it("enviar cotización no retrocede un evento confirmado", () => {
    expect(statusAfterQuoteSent("CITA_AGENDADA")).toBe("COTIZACION_ENVIADA");
    expect(statusAfterQuoteSent("CONFIRMADO")).toBe("CONFIRMADO");
  });
});

describe("shortageWarning", () => {
  const line = (o: Partial<AvailabilityLine>): AvailabilityLine => ({ assetId: "a", name: "Line array", requested: 4, operational: 4, reserved: 0, available: 4, ok: true, ...o });

  it("no advierte si todo está disponible", () => {
    expect(shortageWarning([line({})])).toBeUndefined();
  });

  it("lista los equipos faltantes con su déficit", () => {
    expect(shortageWarning([line({}), line({ name: "Pantalla LED", requested: 10, available: 6, ok: false })])).toBe("Atención: sobre-reserva en Pantalla LED (faltan 4)");
  });
});

describe("requestDetailsSchema", () => {
  it("convierte el aforo a número y exige cantón y provincia", () => {
    const ok = requestDetailsSchema.safeParse({ setupDate: "2026-07-10T14:00", eventDate: "2026-07-10T20:00", locationType: "MACHALA", canton: "Machala", province: "El Oro", audience: "300" });
    expect(ok.success && ok.data.audience).toBe(300);
    expect(requestDetailsSchema.safeParse({ setupDate: "2026-07-10T14:00", eventDate: "2026-07-10T20:00", locationType: "MACHALA", canton: "", province: "El Oro" }).success).toBe(false);
  });
});
