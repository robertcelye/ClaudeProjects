// Flujo automático tras recibir una solicitud: webhook externo, plantilla de WhatsApp y primer mensaje de la IA.
import { activityRepository } from "@/models/repositories/activity.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { agentService } from "./agent.service";
import { whatsappService } from "./whatsapp.service";

export const leadAutomationService = {
  async process(requestId: string, fetchImpl: typeof fetch = fetch) {
    const settings = await settingRepository.getAll();
    const r = await requestRepository.findWithRequestedAssets(requestId);
    if (!r) return;

    if (settings.leadWebhookUrl) {
      try {
        const res = await fetchImpl(settings.leadWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "lead.created", request: r }),
        });
        await activityRepository.log(requestId, "WEBHOOK", `Webhook externo disparado (${res.status})`);
      } catch (e) {
        await activityRepository.log(requestId, "WEBHOOK", `Webhook externo falló: ${String(e).slice(0, 200)}`);
      }
    }

    if (whatsappService.configured() && process.env.WHATSAPP_TEMPLATE_NAME) {
      const t = await whatsappService.sendTemplate(r.client.whatsapp, [r.client.name.split(" ")[0], r.ticket]);
      await activityRepository.log(requestId, "NOTE", t.delivered ? "Plantilla de bienvenida enviada" : `Plantilla no enviada: ${t.error ?? ""}`, "WhatsApp");
    }

    await agentService.respond(requestId, true);
  },
};
