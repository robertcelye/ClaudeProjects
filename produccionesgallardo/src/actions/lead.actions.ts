"use server";
// Adaptador HTTP (Server Action) del formulario público → leadController.

import { after } from "next/server";
import { leadController } from "@/controllers/public/lead.controller";
import type { LeadInput } from "@/models/domain/lead";
import { leadAutomationService } from "@/services/lead-automation.service";

export type SubmitLeadResult = { ok: true; ticket: string } | { ok: false; errors: Record<string, string> };

export async function submitLead(input: LeadInput): Promise<SubmitLeadResult> {
  const res = await leadController.submit(input);
  if (!res.ok) return res;
  // Webhook + primer mensaje del agente IA, sin bloquear la respuesta al cliente.
  after(() => leadAutomationService.process(res.requestId).catch((e) => console.error("[lead] error en flujo automático", e)));
  return { ok: true, ticket: res.ticket };
}
