import { addHours, parseLocal, toLocalInput } from "@/lib/dates";
import { waLink } from "@/lib/phone";
import { checkAvailability, operationalStock, reservedUnits } from "@/models/domain/availability";
import { can } from "@/models/domain/constants";
import { initialQuoteItems, quoteTotals } from "@/models/domain/quote";
import { requestDetailsSchema } from "@/models/domain/request";
import { activityRepository } from "@/models/repositories/activity.repository";
import { assetRepository } from "@/models/repositories/asset.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";
import { logisticsService } from "@/services/logistics.service";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

/** Próxima hora en punto, mañana (sugerencia para agendar). */
export function suggestedStart(now = new Date()) {
  return toLocalInput(addHours(new Date(Math.ceil(now.getTime() / 3_600_000) * 3_600_000), 24));
}

export const requestController = {
  /** Vista 8: expediente completo con disponibilidad real para el bloqueo logístico. */
  async show(actor: Actor, id: string, now = new Date()) {
    authorize(actor, "solicitudes");
    const r = await requestRepository.findDetail(id);
    if (!r) return null;
    const [block, assets, cantons] = await Promise.all([logisticsService.blockFor(r), assetRepository.listActive(), transferRuleRepository.listCantonNames()]);
    const reservations = await requestRepository.reservations({ from: block.start, to: block.end });
    return {
      request: r,
      block,
      cantons,
      whatsappHref: waLink(r.client.whatsapp),
      suggestedStart: suggestedStart(now),
      availability: checkAvailability(r.items.map((i) => ({ assetId: i.assetId, quantity: i.quantity })), assets, block, reservations, r.id),
      quoteAssets: assets.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        unit: a.unit,
        dailyRate: a.dailyRate,
        available: Math.max(0, operationalStock(a) - reservedUnits(a.id, block.start, block.end, reservations, r.id)),
      })),
      initialQuote: initialQuoteItems(r.quoteItems, r.items),
      permissions: { crm: can(actor.role, "crm"), quote: can(actor.role, "presupuesto"), simulate: can(actor.role, "configuracion") },
    };
  },

  async updateDetails(actor: Actor, id: string, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "crm");
    const parsed = requestDetailsSchema.safeParse(form);
    if (!parsed.success) return fail("Datos inválidos");
    const d = parsed.data;
    const setupDate = parseLocal(d.setupDate);
    const eventDate = parseLocal(d.eventDate);
    const eventEndDate = d.eventEndDate ? parseLocal(d.eventEndDate) : null;
    if ([setupDate, eventDate, eventEndDate].some((x) => x && Number.isNaN(x.getTime()))) return fail("Datos inválidos");
    if (setupDate > eventDate || (eventEndDate && eventEndDate < eventDate)) return fail("Revisa el orden de las fechas");
    const r = await requestRepository.update(id, {
      setupDate,
      eventDate,
      eventEndDate,
      locationType: d.locationType,
      canton: d.canton,
      province: d.province,
      audience: d.audience || null,
    });
    if (r.status === "CONFIRMADO") {
      const block = await logisticsService.blockFor(r);
      await requestRepository.update(id, { blockStart: block.start, blockEnd: block.end });
    }
    await activityRepository.log(id, "NOTE", "Datos logísticos actualizados", actor.name);
    return ok("Guardado");
  },

  async addNote(actor: Actor, id: string, text: string): Promise<ActionResult> {
    authorize(actor, "solicitudes");
    const body = text.trim();
    if (!body) return fail();
    await activityRepository.log(id, "NOTE", body.slice(0, 2000), actor.name);
    return ok();
  },

  /** Cotización imprimible / PDF. */
  async printableQuote(actor: Actor, id: string) {
    authorize(actor, "presupuesto");
    const [r, s] = await Promise.all([requestRepository.findWithQuote(id), settingRepository.getAll()]);
    if (!r) return null;
    return {
      request: r,
      totals: quoteTotals(r.quoteItems),
      company: { name: s.companyName, whatsapp: s.businessWhatsapp, email: s.contactEmail },
    };
  },
};
export type RequestDetailViewModel = NonNullable<Awaited<ReturnType<typeof requestController.show>>>;
export type QuotePrintViewModel = NonNullable<Awaited<ReturnType<typeof requestController.printableQuote>>>;
