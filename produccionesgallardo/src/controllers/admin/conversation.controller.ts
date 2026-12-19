import { activityRepository } from "@/models/repositories/activity.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { agentService } from "@/services/agent.service";
import { whatsappService } from "@/services/whatsapp.service";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

export const conversationController = {
  /** El asesor escribe al cliente: se envía por WhatsApp y la IA queda en pausa. */
  async sendHumanMessage(actor: Actor, requestId: string, text: string): Promise<ActionResult> {
    authorize(actor, "crm");
    const body = text.trim();
    if (!body) return fail();
    const r = await requestRepository.findWithClient(requestId);
    if (!r) return fail("Solicitud no encontrada");
    const sent = await whatsappService.sendText(r.client.whatsapp, body);
    await messageRepository.create({ requestId, role: "HUMAN", content: body, delivered: sent.delivered });
    if (r.aiActive) await requestRepository.update(requestId, { aiActive: false });
    await activityRepository.log(requestId, "NOTE", "Asesor tomó la conversación de WhatsApp", actor.name);
    return ok(sent.simulated ? "Mensaje registrado (WhatsApp en modo simulado)" : sent.delivered ? "Enviado" : `Error: ${sent.error}`);
  },

  async setAiActive(actor: Actor, requestId: string, active: boolean): Promise<ActionResult> {
    authorize(actor, "crm");
    await requestRepository.update(requestId, { aiActive: active });
    await activityRepository.log(requestId, "NOTE", active ? "Asistente IA reactivado" : "Asistente IA pausado", actor.name);
    return ok();
  },

  /** Simula un mensaje entrante del cliente (pruebas sin WhatsApp configurado). */
  async simulateClientMessage(actor: Actor, requestId: string, text: string): Promise<ActionResult> {
    authorize(actor, "configuracion");
    if (!text.trim()) return fail();
    await messageRepository.create({ requestId, role: "CLIENT", content: text.trim(), delivered: true });
    const res = await agentService.respond(requestId);
    return ok(res ? (res.simulated ? "Respuesta generada en modo de respaldo (sin API de IA)" : "El agente respondió") : "IA pausada para esta solicitud");
  },
};
