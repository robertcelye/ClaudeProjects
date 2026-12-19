import { parseLocal } from "@/lib/dates";
import { waLink } from "@/lib/phone";
import { fieldErrors, leadSchema, newTicket, resolveLocation, type LeadInput } from "@/models/domain/lead";
import { assetRepository } from "@/models/repositories/asset.repository";
import { clientRepository } from "@/models/repositories/client.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";

export type SubmitResult = { ok: true; ticket: string; requestId: string } | { ok: false; errors: Record<string, string> };

export const leadController = {
  /** Datos del formulario multi-paso (Vista 3). */
  async form(preselect?: string) {
    const [assets, cantons] = await Promise.all([assetRepository.listForQuoteForm(), transferRuleRepository.listElOroCantons()]);
    return { assets, cantons: cantons.map((c) => c.canton), preselect: assets.some((a) => a.id === preselect) ? preselect : undefined };
  },

  /** Valida y registra la solicitud. El flujo automático (IA/WhatsApp) lo dispara el adaptador. */
  async submit(input: LeadInput, schema = leadSchema): Promise<SubmitResult> {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error.issues) };
    const lead = parsed.data;

    const validIds = await assetRepository.publicIds(lead.items.map((i) => i.assetId));
    const client = await clientRepository.upsertByWhatsapp({ name: lead.name, email: lead.email, whatsapp: lead.whatsapp });
    const request = await requestRepository.create(
      {
        ticket: newTicket(),
        clientId: client.id,
        eventType: lead.eventType,
        setupDate: parseLocal(lead.setupDate),
        eventDate: parseLocal(lead.eventDate),
        locationType: lead.locationType,
        ...resolveLocation(lead),
        audience: lead.audience || null,
        description: lead.description,
        items: lead.items.filter((i) => validIds.has(i.assetId)),
      },
      () => newTicket(),
    );
    return { ok: true, ticket: request.ticket, requestId: request.id };
  },

  /** Pantalla de confirmación (Vista 4); `null` si el ticket no existe. */
  async confirmation(ticket: string) {
    const [request, settings] = await Promise.all([requestRepository.findByTicket(ticket), settingRepository.getAll()]);
    if (!request) return null;
    return {
      request,
      firstName: request.client.name.split(" ")[0],
      whatsappHref: waLink(
        settings.businessWhatsapp,
        `Hola, soy ${request.client.name}. Acabo de enviar la solicitud ${request.ticket} desde la web y quisiera coordinar la reunión.`,
      ),
    };
  },
};
export type LeadFormViewModel = Awaited<ReturnType<typeof leadController.form>>;
export type ConfirmationViewModel = NonNullable<Awaited<ReturnType<typeof leadController.confirmation>>>;
