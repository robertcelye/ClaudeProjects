import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { crmController } from "@/controllers/admin/crm.controller";
import { quoteController } from "@/controllers/admin/quote.controller";
import { appointmentController } from "@/controllers/admin/appointment.controller";
import { inventoryController } from "@/controllers/admin/inventory.controller";
import { settingsController } from "@/controllers/admin/settings.controller";
import { dashboardController } from "@/controllers/admin/dashboard.controller";
import { requestController } from "@/controllers/admin/request.controller";
import { settingRepository } from "@/models/repositories/setting.repository";
import { parseLocal, toLocalInput } from "@/lib/dates";
import { admin, createAsset, createRequest } from "./factories";

describe("CRM: confirmar bloquea inventario con traslado y desmontaje", () => {
  it("calcula el bloqueo con la regla del cantón y advierte la sobre-reserva", async () => {
    await prisma.transferRule.create({ data: { canton: "Zaruma", province: "El Oro", extraHours: 3 } });
    await settingRepository.save({ teardownHours: "4" });
    const asset = await createAsset({ totalStock: 6, maintenanceUnits: 1 });
    await createRequest({ status: "CONFIRMADO", items: [{ assetId: asset.id, quantity: 3 }], blockStart: parseLocal("2026-07-10T00:00"), blockEnd: parseLocal("2026-07-12T00:00") });
    const r = await createRequest({ status: "COTIZACION_ENVIADA", canton: "Zaruma", locationType: "CANTON_EL_ORO", items: [{ assetId: asset.id, quantity: 4 }] });

    const res = await crmController.changeStatus(admin, r.id, "CONFIRMADO");
    expect(res).toEqual({ ok: true, message: "Atención: sobre-reserva en Line array (faltan 2)" });

    const saved = await prisma.request.findUniqueOrThrow({ where: { id: r.id }, include: { activities: true } });
    expect(saved.status).toBe("CONFIRMADO");
    expect(saved.aiActive).toBe(false);
    expect(toLocalInput(saved.blockStart!)).toBe("2026-07-10T11:00"); // montaje 14:00 − 3 h de traslado
    expect(toLocalInput(saved.blockEnd!)).toBe("2026-07-11T09:00"); // fin 20:00 + 6 h + 4 h desmontaje + 3 h
    expect(saved.activities[0].message).toMatch(/Confirmado · inventario bloqueado .* sobre-reserva/);

    await crmController.changeStatus(admin, r.id, "CANCELADO");
    const cancelled = await prisma.request.findUniqueOrThrow({ where: { id: r.id } });
    expect([cancelled.blockStart, cancelled.blockEnd]).toEqual([null, null]);
  });
});

describe("presupuesto, citas y expediente", () => {
  it("guardar reemplaza el presupuesto anterior en una transacción", async () => {
    const a = await createAsset();
    const b = await createAsset({ name: "Tarima" });
    const r = await createRequest();
    await quoteController.save(admin, r.id, [{ assetId: a.id, quantity: 1, unitPrice: 100, days: 1 }], "");
    await quoteController.save(admin, r.id, [{ assetId: b.id, quantity: 2, unitPrice: 80, days: 3 }], "Incluye montaje");

    const saved = await prisma.request.findUniqueOrThrow({ where: { id: r.id }, include: { quoteItems: true } });
    expect(saved.quoteItems.map((q) => q.assetId)).toEqual([b.id]);
    expect(saved.quoteTotal).toBe(480);
    expect(saved.quoteNotes).toBe("Incluye montaje");

    const print = await requestController.printableQuote(admin, r.id);
    expect(print?.totals.total).toBeCloseTo(552);

    expect(await quoteController.send(admin, r.id, true)).toEqual({ ok: true, message: "Cotización enviada (WhatsApp simulado)" });
    expect((await prisma.request.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("COTIZACION_ENVIADA");
    expect(await prisma.aiMessage.count({ where: { requestId: r.id, role: "HUMAN" } })).toBe(1);
  });

  it("agendar avanza el pipeline y detecta cruces entre clientes", async () => {
    const r1 = await createRequest({ status: "NUEVO" });
    const r2 = await createRequest({ status: "IA_RESPONDIDO" });
    expect((await appointmentController.create(admin, r1.id, { start: "2026-07-02T10:00", duration: "60" })).message).toBe("Cita creada");
    const res = await appointmentController.create(admin, r2.id, { start: "2026-07-02T10:30", duration: "45" });
    expect(res.message).toMatch(/se cruza con la cita de Cliente/);
    expect((await prisma.request.findUniqueOrThrow({ where: { id: r2.id } })).status).toBe("CITA_AGENDADA");
  });

  it("el expediente calcula disponibilidad excluyendo la propia solicitud", async () => {
    const asset = await createAsset({ totalStock: 5 });
    const r = await createRequest({ status: "CONFIRMADO", items: [{ assetId: asset.id, quantity: 5 }], blockStart: parseLocal("2026-07-10T00:00"), blockEnd: parseLocal("2026-07-12T00:00") });
    const vm = await requestController.show(admin, r.id, parseLocal("2026-06-01T09:00"));
    expect(vm?.availability).toEqual([expect.objectContaining({ requested: 5, reserved: 0, available: 5, ok: true })]);
    expect(vm?.permissions).toEqual({ crm: true, quote: true, simulate: true });
    expect(await requestController.show(admin, "no-existe")).toBeNull();
  });
});

describe("inventario, configuración y tablero", () => {
  it("crea y actualiza activos validando el mantenimiento", async () => {
    const form = { name: "Pantalla LED P3.9", category: "VIDEO_LED", unit: "m²", totalStock: "40", maintenanceUnits: "4", dailyRate: "35", publicVisible: "on" };
    expect(await inventoryController.saveAsset(admin, form)).toEqual({ ok: true, message: "Activo creado" });
    const created = await prisma.asset.findFirstOrThrow();
    expect(created).toMatchObject({ totalStock: 40, maintenanceUnits: 4, publicVisible: true, imageUrl: null });
    expect((await inventoryController.saveAsset(admin, { ...form, id: created.id, maintenanceUnits: "50" })).message).toBe("Las unidades en mantenimiento no pueden superar el stock total");
  });

  it("la configuración guardada se combina con los valores por defecto", async () => {
    expect(await settingsController.update(admin, { companyName: "PG Eventos", aiEnabledPresent: "1", desconocido: "x" })).toEqual({ ok: true, message: "Configuración guardada" });
    expect((await settingsController.update(admin, { bandFormats: "{no" })).ok).toBe(false);
    const s = await settingRepository.getAll();
    expect(s.companyName).toBe("PG Eventos");
    expect(s.aiEnabled).toBe("false");
    expect(s.teardownHours).toBeTruthy();
  });

  it("crea usuarios con correo único", async () => {
    const fd = { name: "Vera Ventas", email: "Vera@PG.ec", role: "VENTAS", password: "clave-segura" };
    expect((await settingsController.createUser(admin, fd)).ok).toBe(true);
    expect((await settingsController.createUser(admin, fd)).ok).toBe(false);
    expect((await prisma.user.findFirstOrThrow()).email).toBe("vera@pg.ec");
  });

  it("el tablero cuenta leads del mes y eventos del fin de semana", async () => {
    await createRequest({ status: "NUEVO" });
    await createRequest({ status: "CONFIRMADO", eventDate: "2026-12-19T20:00", setupDate: "2026-12-19T12:00" });
    const vm = await dashboardController.index(parseLocal("2026-12-17T10:00"));
    expect(vm.kpis.weekendEvents).toBe(1);
    expect(vm.unattended).toHaveLength(1);
    expect(vm.horizon).toBe(90);
  });
});
