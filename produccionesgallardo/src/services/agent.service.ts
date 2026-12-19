// Agente IA de calificación y agendamiento por WhatsApp (Claude API).
import Anthropic from "@anthropic-ai/sdk";
import { fmtDateTime, parseLocal } from "@/lib/dates";
import { buildContext, buildSystem, fallbackReply, toChatMessages } from "@/models/domain/agent-prompt";
import { freeSlots } from "@/models/domain/scheduling";
import type { Settings } from "@/models/domain/settings";
import { activityRepository } from "@/models/repositories/activity.repository";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { notificationService } from "./notification.service";
import { whatsappService } from "./whatsapp.service";

const MAX_TOOL_ROUNDS = 4;

function configured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "agendar_reunion",
    description:
      "Agenda la reunión técnica/comercial cuando el cliente ya eligió uno de los horarios disponibles listados en el contexto. Úsala solo con un horario exacto de esa lista.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        inicio: { type: "string", description: "Inicio en hora de Ecuador, formato YYYY-MM-DDTHH:MM, tomado de la lista de horarios." },
        modalidad: { type: "string", enum: ["VIRTUAL", "PRESENCIAL"] },
      },
      required: ["inicio", "modalidad"],
      additionalProperties: false,
    },
  },
  {
    name: "transferir_a_asesor",
    description:
      "Transfiere la conversación a un asesor humano. Úsala cuando el prospecto ya respondió las preguntas de calificación y tiene cita, cuando pida hablar con una persona, o ante temas que no puedes resolver (precios, descuentos, reclamos).",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        calificado: { type: "boolean", description: "true si es un prospecto con intención real y datos suficientes." },
        resumen: { type: "string", description: "Resumen para el asesor: necesidades, presupuesto, restricciones, nivel de interés." },
      },
      required: ["calificado", "resumen"],
      additionalProperties: false,
    },
  },
];

type FullRequest = NonNullable<Awaited<ReturnType<typeof requestRepository.findForAgent>>>;

async function availableSlots(settings: Settings, now = new Date()) {
  const busy = await appointmentRepository.busyFrom(now);
  return freeSlots({
    now,
    days: 5,
    hours: settings.meetingHours,
    durationMinutes: Number(settings.meetingDurationMinutes) || 45,
    busy,
    perDay: 3,
  });
}

/** Ejecuta una herramienta pedida por el modelo. Devuelve el texto que se le reporta. */
async function runTool(r: FullRequest, name: string, input: Record<string, unknown>, settings: Settings): Promise<string> {
  if (name === "agendar_reunion") {
    const start = parseLocal(String(input.inicio));
    if (Number.isNaN(start.getTime())) return "Error: formato de fecha inválido.";
    const slot = (await availableSlots(settings)).find((s) => s.start.getTime() === start.getTime());
    if (!slot) return "Error: ese horario ya no está disponible. Ofrece otro de la lista.";
    const mode = input.modalidad === "PRESENCIAL" ? "PRESENCIAL" : "VIRTUAL";
    await appointmentRepository.create({
      requestId: r.id,
      start: slot.start,
      end: slot.end,
      mode,
      location: mode === "PRESENCIAL" ? "Oficina Producciones Gallardo, Machala" : "Videollamada (enlace enviado por el asesor)",
      notes: "Agendada por el asistente IA",
    });
    await requestRepository.update(r.id, { status: "CITA_AGENDADA" });
    await activityRepository.log(r.id, "APPOINTMENT", `Cita ${mode.toLowerCase()} agendada para ${fmtDateTime(slot.start)}`, "Asistente IA");
    return `Reunión agendada para ${fmtDateTime(slot.start)} (${mode.toLowerCase()}).`;
  }
  if (name === "transferir_a_asesor") {
    const qualified = Boolean(input.calificado);
    const summary = String(input.resumen ?? "");
    await requestRepository.update(r.id, { aiActive: false });
    await messageRepository.create({ requestId: r.id, role: "SYSTEM", content: `Transferido a asesor humano. ${qualified ? "Prospecto CALIFICADO." : ""}\n${summary}` });
    await activityRepository.log(r.id, "NOTE", `Transferido al asesor${qualified ? " (calificado)" : ""}: ${summary}`, "Asistente IA");
    if (qualified) {
      await notificationService.notifyTeam(settings, `🔔 Cliente calificado: ${r.client.name} (${r.ticket})\n${summary}\nWhatsApp: ${r.client.whatsapp}`);
    }
    return "Conversación transferida. Despídete indicando que un asesor continuará la atención en breve.";
  }
  return `Herramienta desconocida: ${name}`;
}

async function callClaude(r: FullRequest, settings: Settings, messages: Anthropic.Beta.BetaMessageParam[]): Promise<string> {
  const client = new Anthropic();
  const texts: string[] = [];
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await client.beta.messages.create({
      model: settings.aiModel || "claude-opus-5-5",
      max_tokens: 4000,
      system: buildSystem(settings),
      messages,
      tools: TOOLS,
      tool_choice: { type: "auto" },
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      // Si los filtros de seguridad rechazan la solicitud, la API reintenta con el modelo de respaldo recomendado.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    if (response.stop_reason === "refusal") break;
    for (const b of response.content) if (b.type === "text" && b.text.trim()) texts.push(b.text.trim());
    if (response.stop_reason !== "tool_use") break;

    const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const t of toolUses) {
      const content = await runTool(r, t.name, (t.input ?? {}) as Record<string, unknown>, settings);
      results.push({ type: "tool_result", tool_use_id: t.id, content, is_error: content.startsWith("Error") });
    }
    messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
    messages.push({ role: "user", content: results });
  }
  return texts.join("\n\n");
}

export interface AgentResult {
  reply: string;
  simulated: boolean;
}

/**
 * Genera (y envía por WhatsApp) la siguiente respuesta del agente para una solicitud.
 * `firstContact` = mensaje inicial tras recibir el formulario.
 * Sin API configurada usa una respuesta de respaldo determinista.
 */
async function respond(requestId: string, firstContact = false): Promise<AgentResult | null> {
  const settings = await settingRepository.getAll();
  let r = await requestRepository.findForAgent(requestId);
  if (!r || (!r.aiActive && !firstContact)) return null;
  const slots = await availableSlots(settings);

  let reply = "";
  if (settings.aiEnabled === "true" && configured()) {
    try {
      reply = await callClaude(r, settings, toChatMessages(r, buildContext(r, slots)));
    } catch (e) {
      console.error("[agente] error de la API", e);
      await activityRepository.log(requestId, "NOTE", `Error del agente IA: ${String(e).slice(0, 300)}`, "Asistente IA");
    }
  }
  const simulated = !reply;
  if (!reply) reply = fallbackReply(r, slots, firstContact);

  r = (await requestRepository.findForAgent(requestId))!;
  const sent = await whatsappService.sendText(r.client.whatsapp, reply);
  await messageRepository.create({ requestId, role: "AGENT", content: reply, delivered: sent.delivered });
  if (sent.error) await activityRepository.log(requestId, "NOTE", `No se pudo entregar el mensaje: ${sent.error.slice(0, 300)}`, "WhatsApp");
  if (r.status === "NUEVO") {
    await requestRepository.update(requestId, { status: "IA_RESPONDIDO" });
    await activityRepository.log(requestId, "STATUS", "Primer contacto automático por WhatsApp → IA Respondido", "Asistente IA");
  }
  return { reply, simulated };
}

export const agentService = { configured, respond };
