import { afterEach, describe, expect, it, vi } from "vitest";
import { crmController } from "@/controllers/admin/crm.controller";
import { ForbiddenError, type Actor } from "@/controllers/core/authorize";
import { requestRepository } from "@/models/repositories/request.repository";
import { assetRepository } from "@/models/repositories/asset.repository";
import { activityRepository } from "@/models/repositories/activity.repository";
import { logisticsService } from "@/services/logistics.service";
import { parseLocal } from "@/lib/dates";

const ventas: Actor = { id: "u1", name: "Vera Ventas", role: "VENTAS" };
const block = { start: parseLocal("2026-07-10T06:00"), end: parseLocal("2026-07-11T10:00"), transferHours: 2 };
const request = (o: object = {}) =>
  ({ id: "r1", status: "COTIZACION_ENVIADA", items: [{ assetId: "a1", quantity: 4 }], quoteItems: [], ...o }) as never;

function setup(o: object = {}) {
  vi.spyOn(requestRepository, "findWithItems").mockResolvedValue(request(o));
  const update = vi.spyOn(requestRepository, "update").mockResolvedValue({} as never);
  const log = vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);
  vi.spyOn(logisticsService, "blockFor").mockResolvedValue(block as never);
  vi.spyOn(assetRepository, "listActive").mockResolvedValue([{ id: "a1", name: "Line array", totalStock: 6, maintenanceUnits: 1 }] as never);
  const reservations = vi.spyOn(requestRepository, "reservations").mockResolvedValue([]);
  return { update, log, reservations };
}

afterEach(() => vi.restoreAllMocks());

describe("crmController.changeStatus", () => {
  it("al confirmar reserva el inventario, pausa la IA y registra la actividad", async () => {
    const { update, log } = setup();
    const res = await crmController.changeStatus(ventas, "r1", "CONFIRMADO");
    expect(res).toEqual({ ok: true, message: undefined });
    expect(update).toHaveBeenCalledWith("r1", { status: "CONFIRMADO", blockStart: block.start, blockEnd: block.end, aiActive: false });
    expect(log.mock.calls[0][2]).toMatch(/Cotización Enviada → Confirmado · inventario bloqueado/);
    expect(log.mock.calls[0][3]).toBe("Vera Ventas");
  });

  it("advierte si la confirmación deja equipos sobre-reservados", async () => {
    const { reservations } = setup();
    reservations.mockResolvedValue([{ requestId: "otro", start: block.start, end: block.end, items: [{ assetId: "a1", quantity: 3 }] }]);
    const res = await crmController.changeStatus(ventas, "r1", "CONFIRMADO");
    expect(res.ok).toBe(true);
    expect(res.message).toBe("Atención: sobre-reserva en Line array (faltan 2)");
  });

  it("usa los ítems del presupuesto si existen", async () => {
    const { reservations } = setup({ quoteItems: [{ assetId: "a1", quantity: 1 }] });
    reservations.mockResolvedValue([{ requestId: "otro", start: block.start, end: block.end, items: [{ assetId: "a1", quantity: 3 }] }]);
    expect((await crmController.changeStatus(ventas, "r1", "CONFIRMADO")).message).toBeUndefined();
  });

  it("al cancelar libera el bloqueo", async () => {
    const { update } = setup({ status: "CONFIRMADO" });
    await crmController.changeStatus(ventas, "r1", "CANCELADO");
    expect(update).toHaveBeenCalledWith("r1", { status: "CANCELADO", blockStart: null, blockEnd: null, aiActive: false });
  });

  it("no hace nada si el estado no cambia", async () => {
    const { update } = setup({ status: "CONFIRMADO" });
    expect(await crmController.changeStatus(ventas, "r1", "CONFIRMADO")).toEqual({ ok: true });
    expect(update).not.toHaveBeenCalled();
  });

  it("rechaza estados inválidos y solicitudes inexistentes", async () => {
    setup();
    expect(await crmController.changeStatus(ventas, "r1", "PERDIDO")).toEqual({ ok: false, message: "Estado inválido" });
    vi.mocked(requestRepository.findWithItems).mockResolvedValue(null);
    expect(await crmController.changeStatus(ventas, "x", "CONFIRMADO")).toEqual({ ok: false, message: "Solicitud no encontrada" });
  });

  it("Logística no puede mover el pipeline (defensa en profundidad)", async () => {
    const { update } = setup();
    await expect(crmController.changeStatus({ id: "u3", name: "Leo", role: "LOGISTICA" }, "r1", "CONFIRMADO")).rejects.toBeInstanceOf(ForbiddenError);
    expect(update).not.toHaveBeenCalled();
  });
});
