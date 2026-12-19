import { afterEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import type { Actor } from "@/controllers/core/authorize";
import { quoteController } from "@/controllers/admin/quote.controller";
import { appointmentController } from "@/controllers/admin/appointment.controller";
import { settingsController } from "@/controllers/admin/settings.controller";
import { authController } from "@/controllers/admin/auth.controller";
import { requestRepository } from "@/models/repositories/request.repository";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { activityRepository } from "@/models/repositories/activity.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { userRepository } from "@/models/repositories/user.repository";
import { whatsappService } from "@/services/whatsapp.service";
import { parseLocal } from "@/lib/dates";

const admin: Actor = { id: "admin", name: "Ada Admin", role: "ADMIN" };
afterEach(() => vi.restoreAllMocks());

describe("quoteController", () => {
  it("guarda el subtotal sin IVA y registra la actividad", async () => {
    const replace = vi.spyOn(requestRepository, "replaceQuote").mockResolvedValue(undefined as never);
    const items = [
      { assetId: "a1", quantity: 2, unitPrice: 100, days: 2 },
      { assetId: "a2", quantity: 1, unitPrice: 50, days: 1 },
    ];
    expect(await quoteController.save(admin, "r1", items, "Incluye operador")).toEqual({ ok: true, message: "Presupuesto guardado" });
    const [id, saved, subtotal, notes, activity] = replace.mock.calls[0];
    expect([id, saved, subtotal, notes]).toEqual(["r1", items, 450, "Incluye operador"]);
    expect(activity.actor).toBe("Ada Admin");
  });

  it("rechaza ítems inválidos sin tocar la base de datos", async () => {
    const replace = vi.spyOn(requestRepository, "replaceQuote");
    expect(await quoteController.save(admin, "r1", [{ assetId: "a1", quantity: 0, unitPrice: 1, days: 1 }], "")).toEqual({ ok: false, message: "Ítems inválidos" });
    expect(replace).not.toHaveBeenCalled();
  });

  it("enviar exige un presupuesto guardado", async () => {
    vi.spyOn(requestRepository, "findWithQuote").mockResolvedValue({ quoteItems: [] } as never);
    expect(await quoteController.send(admin, "r1", false)).toEqual({ ok: false, message: "Primero guarda el presupuesto" });
  });

  it("enviar por WhatsApp registra el mensaje y avanza a Cotización enviada", async () => {
    vi.spyOn(requestRepository, "findWithQuote").mockResolvedValue({
      id: "r1",
      ticket: "PG-2607-AAAA",
      status: "CITA_AGENDADA",
      eventDate: parseLocal("2026-07-10T20:00"),
      quoteTotal: 450,
      quoteNotes: "",
      client: { name: "Ana Ruiz", whatsapp: "+593991234567" },
      quoteItems: [{ quantity: 2, unitPrice: 100, days: 2, asset: { name: "Line array", unit: "caja" } }],
    } as never);
    const sendText = vi.spyOn(whatsappService, "sendText").mockResolvedValue({ delivered: false, simulated: true });
    const create = vi.spyOn(messageRepository, "create").mockResolvedValue({} as never);
    const update = vi.spyOn(requestRepository, "update").mockResolvedValue({} as never);
    vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);

    const res = await quoteController.send(admin, "r1", true);
    expect(res).toEqual({ ok: true, message: "Cotización enviada (WhatsApp simulado)" });
    expect(sendText.mock.calls[0][1]).toContain("• Line array: 2 caja × 2 días");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ requestId: "r1", role: "HUMAN", delivered: false }));
    expect(update).toHaveBeenCalledWith("r1", { status: "COTIZACION_ENVIADA" });
  });
});

describe("appointmentController", () => {
  it("crea la cita, avanza el pipeline y advierte cruces", async () => {
    vi.spyOn(requestRepository, "findById").mockResolvedValue({ id: "r1", status: "IA_RESPONDIDO" } as never);
    vi.spyOn(appointmentRepository, "findClash").mockResolvedValue({ request: { client: { name: "Luis" } } } as never);
    const create = vi.spyOn(appointmentRepository, "create").mockResolvedValue({} as never);
    const update = vi.spyOn(requestRepository, "update").mockResolvedValue({} as never);
    vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);

    const res = await appointmentController.create(admin, "r1", { start: "2026-07-02T10:00", duration: "60", mode: "PRESENCIAL" });
    expect(res).toEqual({ ok: true, message: "Cita creada. Ojo: se cruza con la cita de Luis" });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ requestId: "r1", mode: "PRESENCIAL", end: parseLocal("2026-07-02T11:00") }));
    expect(update).toHaveBeenCalledWith("r1", { status: "CITA_AGENDADA" });
  });

  it("no retrocede solicitudes avanzadas y valida el formulario", async () => {
    vi.spyOn(requestRepository, "findById").mockResolvedValue({ id: "r1", status: "CONFIRMADO" } as never);
    vi.spyOn(appointmentRepository, "findClash").mockResolvedValue(null);
    vi.spyOn(appointmentRepository, "create").mockResolvedValue({} as never);
    const update = vi.spyOn(requestRepository, "update");
    vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);
    expect(await appointmentController.create(admin, "r1", { start: "2026-07-02T10:00" })).toEqual({ ok: true, message: "Cita creada" });
    expect(update).not.toHaveBeenCalled();
    expect(await appointmentController.create(admin, "r1", { start: "mañana" })).toEqual({ ok: false, message: "Fecha inválida" });
  });

  it("rechaza estados de cita desconocidos", async () => {
    expect(await appointmentController.setStatus(admin, "c1", "POSPUESTA")).toEqual({ ok: false, message: "Estado inválido" });
  });
});

describe("settingsController.updateUser", () => {
  it("impide que el administrador se desactive a sí mismo", async () => {
    const update = vi.spyOn(userRepository, "update");
    expect(await settingsController.updateUser(admin, "admin", { active: false })).toEqual({ ok: false, message: "No puedes desactivarte ni quitarte el rol de administrador" });
    expect(update).not.toHaveBeenCalled();
  });

  it("guarda la contraseña como hash bcrypt", async () => {
    const update = vi.spyOn(userRepository, "update").mockResolvedValue({} as never);
    expect((await settingsController.updateUser(admin, "u2", { password: "nuevaclave1" })).ok).toBe(true);
    const hash = update.mock.calls[0][1].passwordHash!;
    expect(hash).not.toBe("nuevaclave1");
    expect(await bcrypt.compare("nuevaclave1", hash)).toBe(true);
  });
});

describe("authController.login", () => {
  const user = async (o: object = {}) => ({ id: "u1", name: "Ana", email: "ana@pg.ec", role: "VENTAS", active: true, passwordHash: await bcrypt.hash("clave-segura", 4), ...o });

  it("acepta credenciales válidas sin distinguir mayúsculas en el correo", async () => {
    const find = vi.spyOn(userRepository, "findByEmail").mockResolvedValue((await user()) as never);
    expect(await authController.login("  ANA@pg.ec ", "clave-segura")).toEqual({ ok: true, user: { id: "u1", name: "Ana", email: "ana@pg.ec", role: "VENTAS" } });
    expect(find).toHaveBeenCalledWith("ana@pg.ec");
  });

  it.each([
    ["contraseña incorrecta", {}, "otra"],
    ["usuario inactivo", { active: false }, "clave-segura"],
  ])("rechaza %s con un mensaje genérico", async (_, o, password) => {
    vi.spyOn(userRepository, "findByEmail").mockResolvedValue((await user(o)) as never);
    expect(await authController.login("ana@pg.ec", password)).toEqual({ ok: false, error: "Credenciales inválidas" });
  });

  it("rechaza correos inexistentes", async () => {
    vi.spyOn(userRepository, "findByEmail").mockResolvedValue(null);
    expect(await authController.login("x@pg.ec", "x")).toEqual({ ok: false, error: "Credenciales inválidas" });
  });
});
