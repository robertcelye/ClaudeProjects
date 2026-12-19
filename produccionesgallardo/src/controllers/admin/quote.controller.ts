import { fmtDate, fmtMoney } from "@/lib/dates";
import { lineTotal, quoteItemsSchema, quoteTotals, type QuoteItemInput } from "@/models/domain/quote";
import { statusAfterQuoteSent } from "@/models/domain/request";
import { activityRepository } from "@/models/repositories/activity.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { whatsappService } from "@/services/whatsapp.service";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

export const quoteController = {
  /** Guarda el presupuesto (subtotal sin IVA) reemplazando el anterior. */
  async save(actor: Actor, requestId: string, items: QuoteItemInput[], notes: string): Promise<ActionResult> {
    authorize(actor, "presupuesto");
    const parsed = quoteItemsSchema.safeParse(items);
    if (!parsed.success) return fail("Ítems inválidos");
    const { subtotal } = quoteTotals(parsed.data);
    await requestRepository.replaceQuote(requestId, parsed.data, subtotal, notes.slice(0, 2000), {
      actor: actor.name,
      message: `Presupuesto guardado: ${fmtMoney(subtotal)} (${parsed.data.length} ítems)`,
    });
    return ok("Presupuesto guardado");
  },

  /** Marca la cotización como enviada y opcionalmente envía el resumen por WhatsApp. */
  async send(actor: Actor, requestId: string, viaWhatsApp: boolean): Promise<ActionResult> {
    authorize(actor, "presupuesto");
    const r = await requestRepository.findWithQuote(requestId);
    if (!r || !r.quoteItems.length) return fail("Primero guarda el presupuesto");
    let note = "";
    if (viaWhatsApp) {
      const lines = r.quoteItems.map(
        (i) => `• ${i.asset.name}: ${i.quantity} ${i.asset.unit}${i.days > 1 ? ` × ${i.days} días` : ""} — ${fmtMoney(lineTotal(i))}`,
      );
      const text = `Hola ${r.client.name.split(" ")[0]}, te compartimos la cotización tentativa de tu evento (${r.ticket}) del ${fmtDate(r.eventDate)}:\n\n${lines.join("\n")}\n\nTotal: ${fmtMoney(r.quoteTotal ?? 0)} + IVA${r.quoteNotes ? `\n\n${r.quoteNotes}` : ""}\n\nQuedamos atentos para confirmar. — ${actor.name}, Producciones Gallardo`;
      const sent = await whatsappService.sendText(r.client.whatsapp, text);
      await messageRepository.create({ requestId, role: "HUMAN", content: text, delivered: sent.delivered });
      note = sent.simulated ? " (WhatsApp simulado)" : sent.delivered ? " por WhatsApp" : ` (error WhatsApp: ${sent.error})`;
    }
    await requestRepository.update(requestId, { status: statusAfterQuoteSent(r.status) });
    await activityRepository.log(requestId, "QUOTE", `Cotización enviada${note}`, actor.name);
    return ok(`Cotización enviada${note}`);
  },
};
