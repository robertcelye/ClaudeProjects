"use server";
// Adaptadores HTTP (Server Actions) del panel: resuelven la sesión, delegan en el controlador
// y revalidan las vistas afectadas. No contienen reglas de negocio.

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import type { Permission } from "@/models/domain/constants";
import type { QuoteItemInput } from "@/models/domain/quote";
import type { UserChanges } from "@/models/domain/user";
import { ForbiddenError, type Actor } from "@/controllers/core/authorize";
import { fail, type ActionResult } from "@/controllers/core/result";
import { appointmentController } from "@/controllers/admin/appointment.controller";
import { conversationController } from "@/controllers/admin/conversation.controller";
import { crmController } from "@/controllers/admin/crm.controller";
import { inventoryController } from "@/controllers/admin/inventory.controller";
import { quoteController } from "@/controllers/admin/quote.controller";
import { requestController } from "@/controllers/admin/request.controller";
import { settingsController } from "@/controllers/admin/settings.controller";

async function run(permission: Permission, fn: (actor: Actor) => Promise<ActionResult>): Promise<ActionResult> {
  const actor = await requireUser(permission);
  try {
    return await fn(actor);
  } catch (e) {
    if (e instanceof ForbiddenError) return fail("No tienes permiso para esta acción");
    throw e;
  }
}

const form = (fd: FormData) => Object.fromEntries(fd) as Record<string, unknown>;

function refreshRequest(id: string) {
  revalidatePath(`/admin/solicitudes/${id}`);
  revalidatePath("/admin/crm");
  revalidatePath("/admin");
  revalidatePath("/admin/calendario");
}

async function withRefresh(id: string, p: Promise<ActionResult>) {
  const r = await p;
  if (r.ok) refreshRequest(id);
  return r;
}

// ── Pipeline y expediente ──
export const changeStatus = async (id: string, status: string) => run("crm", (a) => withRefresh(id, crmController.changeStatus(a, id, status)));
export const updateDetails = async (id: string, fd: FormData) => run("crm", (a) => withRefresh(id, requestController.updateDetails(a, id, form(fd))));
export const addNote = async (id: string, text: string) => run("solicitudes", (a) => withRefresh(id, requestController.addNote(a, id, text)));

// ── Presupuesto ──
export const saveQuote = async (id: string, items: QuoteItemInput[], notes: string) =>
  run("presupuesto", (a) => withRefresh(id, quoteController.save(a, id, items, notes)));
export const sendQuote = async (id: string, viaWhatsApp: boolean) => run("presupuesto", (a) => withRefresh(id, quoteController.send(a, id, viaWhatsApp)));

// ── Citas ──
export const createAppointment = async (id: string, fd: FormData) => run("crm", (a) => withRefresh(id, appointmentController.create(a, id, form(fd))));
export const setAppointmentStatus = async (appointmentId: string, status: "REALIZADA" | "CANCELADA" | "PROGRAMADA") =>
  run("crm", async (a) => {
    const r = await appointmentController.setStatus(a, appointmentId, status);
    if (r.requestId) refreshRequest(r.requestId);
    return { ok: r.ok, message: r.message };
  });

// ── WhatsApp / IA ──
export const sendHumanMessage = async (id: string, text: string) => run("crm", (a) => withRefresh(id, conversationController.sendHumanMessage(a, id, text)));
export const setAiActive = async (id: string, active: boolean) => run("crm", (a) => withRefresh(id, conversationController.setAiActive(a, id, active)));
export const simulateClientMessage = async (id: string, text: string) =>
  run("configuracion", (a) => withRefresh(id, conversationController.simulateClientMessage(a, id, text)));

// ── Inventario ──
async function refreshInventory(p: Promise<ActionResult>) {
  const r = await p;
  if (r.ok) revalidatePath("/admin/inventario");
  return r;
}
export const saveAsset = async (fd: FormData) => run("inventarioEditar", (a) => refreshInventory(inventoryController.saveAsset(a, form(fd))));
export const toggleAsset = async (id: string, active: boolean) => run("inventarioEditar", (a) => refreshInventory(inventoryController.toggleAsset(a, id, active)));
export const saveTransferRule = async (fd: FormData) => run("inventarioEditar", (a) => refreshInventory(inventoryController.saveTransferRule(a, form(fd))));
export const deleteTransferRule = async (id: string) => run("inventarioEditar", (a) => refreshInventory(inventoryController.deleteTransferRule(a, id)));

// ── Configuración ──
export const updateSettings = async (fd: FormData) =>
  run("configuracion", async (a) => {
    const r = await settingsController.update(a, form(fd));
    if (r.ok) {
      revalidatePath("/admin/configuracion");
      revalidatePath("/", "layout");
    }
    return r;
  });
async function refreshSettings(p: Promise<ActionResult>) {
  const r = await p;
  if (r.ok) revalidatePath("/admin/configuracion");
  return r;
}
export const createUser = async (fd: FormData) => run("configuracion", (a) => refreshSettings(settingsController.createUser(a, form(fd))));
export const updateUser = async (id: string, changes: UserChanges) => run("configuracion", (a) => refreshSettings(settingsController.updateUser(a, id, changes)));
