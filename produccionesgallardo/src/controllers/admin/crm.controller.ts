import { addDays, fmtDateTime } from "@/lib/dates";
import { checkAvailability } from "@/models/domain/availability";
import { EVENT_TYPES } from "@/models/domain/constants";
import { isStatus, planStatusChange, shortageWarning, statusLabel } from "@/models/domain/request";
import { activityRepository } from "@/models/repositories/activity.repository";
import { assetRepository } from "@/models/repositories/asset.repository";
import { requestRepository, type RequestPatch } from "@/models/repositories/request.repository";
import { logisticsService } from "@/services/logistics.service";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

export interface KanbanCard {
  id: string;
  ticket: string;
  client: string;
  eventType: string;
  eventDate: string;
  canton: string;
  status: string;
  quoteTotal: number | null;
  aiActive: boolean;
  nextAppointment: string | null;
  itemsCount: number;
}

export const crmController = {
  /** Vista 7: tarjetas del pipeline. */
  async board(now = new Date()): Promise<KanbanCard[]> {
    const rows = await requestRepository.board(now, addDays(now, -60));
    return rows.map((r) => ({
      id: r.id,
      ticket: r.ticket,
      client: r.client.name,
      eventType: EVENT_TYPES[r.eventType as keyof typeof EVENT_TYPES] ?? r.eventType,
      eventDate: fmtDateTime(r.eventDate),
      canton: r.canton,
      status: r.status,
      quoteTotal: r.quoteTotal,
      aiActive: r.aiActive,
      nextAppointment: r.appointments[0] ? fmtDateTime(r.appointments[0].start) : null,
      itemsCount: r._count.items,
    }));
  },

  /** Cambia el estado. Al confirmar calcula el bloqueo logístico, reserva inventario y advierte sobre-reservas. */
  async changeStatus(actor: Actor, requestId: string, status: string): Promise<ActionResult> {
    authorize(actor, "crm");
    if (!isStatus(status)) return fail("Estado inválido");
    const r = await requestRepository.findWithItems(requestId);
    if (!r) return fail("Solicitud no encontrada");
    if (r.status === status) return ok();

    const plan = planStatusChange(status);
    const patch: RequestPatch = { status };
    let warning: string | undefined;
    let blockText = "";
    if (plan.reserveInventory) {
      const block = await logisticsService.blockFor(r);
      patch.blockStart = block.start;
      patch.blockEnd = block.end;
      const [assets, reservations] = await Promise.all([assetRepository.listActive(), requestRepository.reservations({ from: block.start, to: block.end })]);
      const lines = checkAvailability(
        (r.quoteItems.length ? r.quoteItems : r.items).map((i) => ({ assetId: i.assetId, quantity: i.quantity })),
        assets,
        block,
        reservations,
        r.id,
      );
      warning = shortageWarning(lines);
      blockText = ` · inventario bloqueado ${fmtDateTime(block.start)} – ${fmtDateTime(block.end)}`;
    }
    if (plan.releaseInventory) {
      patch.blockStart = null;
      patch.blockEnd = null;
    }
    if (plan.pauseAi) patch.aiActive = false;

    await requestRepository.update(requestId, patch);
    await activityRepository.log(requestId, "STATUS", `Estado: ${statusLabel(r.status)} → ${statusLabel(status)}${blockText}${warning ? ` · ${warning}` : ""}`, actor.name);
    return { ok: true, message: warning };
  },
};
