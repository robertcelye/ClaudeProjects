// Construcción del contexto y mensajes del agente IA (núcleo puro, sin red ni BD).
import { CATEGORIES, EVENT_TYPES, LOCATION_TYPES, type Category } from "./constants";
import { fmtDateTime, toLocalInput } from "@/lib/dates";
import { listFromText, type Settings } from "./settings";

export interface AgentRequestView {
  id: string;
  ticket: string;
  status: string;
  aiActive: boolean;
  eventType: string;
  setupDate: Date;
  eventDate: Date;
  locationType: string;
  canton: string;
  province: string;
  audience: number | null;
  description: string;
  client: { name: string; whatsapp: string; email: string };
  items: { quantity: number; note: string; asset: { name: string; unit: string; category: string } }[];
  appointments: { start: Date; mode: string; status: string }[];
  messages: { role: string; content: string }[];
}

export type ChatMessage = { role: "user" | "assistant"; content: string };

export function requestSummary(r: AgentRequestView): string {
  const items = r.items.length
    ? r.items.map((i) => `- ${i.asset.name}: ${i.quantity} ${i.asset.unit} (${CATEGORIES[i.asset.category as Category]?.short ?? i.asset.category})${i.note ? ` — ${i.note}` : ""}`).join("\n")
    : "- (sin equipos marcados)";
  return [
    `Ticket: ${r.ticket}`,
    `Cliente: ${r.client.name} (${r.client.whatsapp}, ${r.client.email})`,
    `Tipo de evento: ${EVENT_TYPES[r.eventType as keyof typeof EVENT_TYPES] ?? r.eventType}`,
    `Montaje: ${fmtDateTime(r.setupDate)} · Inicio del evento: ${fmtDateTime(r.eventDate)}`,
    `Ubicación: ${r.canton}, ${r.province} (${LOCATION_TYPES[r.locationType as keyof typeof LOCATION_TYPES] ?? r.locationType})`,
    r.audience ? `Aforo aproximado: ${r.audience} personas` : null,
    `Equipamiento solicitado:\n${items}`,
    `Descripción del cliente: ${r.description || "(vacío)"}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildSystem(settings: Settings): string {
  const questions = listFromText(settings.aiQualificationQuestions);
  return [
    settings.aiSystemPrompt,
    questions.length ? `Preguntas de calificación (haz solo las que falten, de una en una):\n${questions.map((q) => `- ${q}`).join("\n")}` : "",
    settings.catalogLinks ? `Enlaces que puedes compartir:\n${settings.catalogLinks}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildContext(r: AgentRequestView, slots: { start: Date }[], now = new Date()): string {
  const booked = r.appointments.filter((a) => a.status === "PROGRAMADA");
  return [
    "<contexto_solicitud>",
    requestSummary(r),
    "</contexto_solicitud>",
    booked.length
      ? `Reunión ya agendada: ${booked.map((a) => `${fmtDateTime(a.start)} (${a.mode.toLowerCase()})`).join(", ")}. No agendes otra salvo que el cliente pida cambiarla.`
      : `Horarios disponibles para la reunión (hora de Ecuador):\n${slots.map((s) => `- ${toLocalInput(s.start)} (${fmtDateTime(s.start)})`).join("\n")}`,
    `Fecha y hora actual: ${fmtDateTime(now)}.`,
  ].join("\n");
}

/**
 * Historial de WhatsApp → mensajes de la API (fusiona turnos consecutivos del mismo rol).
 * El primer turno lleva el contexto actualizado de la solicitud y los horarios libres.
 */
export function toChatMessages(r: AgentRequestView, context: string): ChatMessage[] {
  const msgs: ChatMessage[] = [
    { role: "user", content: `[Nueva solicitud recibida desde la web]\n${context}\n\nEscribe el primer mensaje de WhatsApp para este cliente.` },
  ];
  for (const m of r.messages) {
    if (m.role === "SYSTEM") continue;
    const role = m.role === "CLIENT" ? "user" : "assistant";
    const content = m.role === "HUMAN" ? `[Mensaje del asesor humano] ${m.content}` : m.content;
    const last = msgs[msgs.length - 1];
    if (last.role === role) last.content = `${last.content}\n\n${content}`;
    else msgs.push({ role, content });
  }
  return msgs;
}

/** Respuesta de respaldo cuando la IA no está disponible. */
export function fallbackReply(r: Pick<AgentRequestView, "client" | "ticket">, slots: { start: Date }[], firstContact: boolean): string {
  const first = r.client.name.split(" ")[0];
  if (!firstContact) return `Gracias, ${first}. Un asesor de Producciones Gallardo revisará tu mensaje y te responderá en breve.`;
  const options = slots.slice(0, 3).map((s) => `• ${fmtDateTime(s.start)}`).join("\n");
  return `¡Hola ${first}! 👋 Recibimos tu solicitud ${r.ticket} en Producciones Gallardo. Para coordinar la reunión técnica te proponemos:\n${options}\n¿Cuál te queda mejor? ¿Prefieres virtual o presencial en Machala?`;
}

