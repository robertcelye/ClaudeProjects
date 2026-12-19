import { clientRepository } from "@/models/repositories/client.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { agentService } from "@/services/agent.service";
import { whatsappService } from "@/services/whatsapp.service";

export interface HttpReply {
  status: number;
  body: string;
}

export const whatsappWebhookController = {
  /** Verificación del webhook por Meta (GET). */
  verify(params: URLSearchParams, verifyToken = process.env.WHATSAPP_VERIFY_TOKEN): HttpReply {
    const token = params.get("hub.verify_token");
    if (params.get("hub.mode") === "subscribe" && token && verifyToken && token === verifyToken) {
      return { status: 200, body: params.get("hub.challenge") ?? "" };
    }
    return { status: 403, body: "Forbidden" };
  },

  /**
   * Registra mensajes entrantes de clientes conocidos (POST).
   * Devuelve las solicitudes cuyo agente debe responder; el adaptador las procesa tras responder 200.
   */
  async receive(raw: string, signature: string | null): Promise<HttpReply & { toReply: string[] }> {
    if (!whatsappService.verifySignature(raw, signature)) return { status: 401, body: "Firma inválida", toReply: [] };
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      return { status: 400, body: "JSON inválido", toReply: [] };
    }
    const toReply = new Set<string>();
    for (const m of whatsappService.parseInbound(payload)) {
      const client = await clientRepository.findByWhatsapp(m.from);
      if (!client) continue; // número desconocido: no es un lead del portal
      const request = await requestRepository.latestOpenForClient(client.id);
      if (!request) continue;
      await messageRepository.create({ requestId: request.id, role: "CLIENT", content: m.text, delivered: true });
      if (request.aiActive) toReply.add(request.id);
    }
    return { status: 200, body: JSON.stringify({ ok: true }), toReply: [...toReply] };
  },

  async replyAll(requestIds: string[]) {
    for (const id of requestIds) await agentService.respond(id).catch((e) => console.error("[webhook] agente", e));
  },
};
