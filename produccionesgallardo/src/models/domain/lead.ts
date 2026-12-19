// Solicitudes del portal público: validación, ticket y normalización de ubicación (núcleo puro).
import crypto from "node:crypto";
import { z } from "zod";
import { EVENT_TYPES, LOCATION_TYPES } from "./constants";
import { parseLocal } from "@/lib/dates";
import { normalizeEcPhone } from "@/lib/phone";

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Fecha inválida");

/** Construye el esquema con un "ahora" inyectable para poder probar fechas pasadas/futuras. */
export function makeLeadSchema(now: () => Date = () => new Date()) {
  return z
    .object({
      eventType: z.enum(Object.keys(EVENT_TYPES) as [string, ...string[]]),
      setupDate: localDateTime,
      eventDate: localDateTime,
      locationType: z.enum(Object.keys(LOCATION_TYPES) as [string, ...string[]]),
      canton: z.string().trim().max(80).default(""),
      province: z.string().trim().max(80).default(""),
      audience: z.coerce.number().int().min(0).max(500_000).optional(),
      items: z
        .array(z.object({ assetId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(10_000), note: z.string().max(200).default("") }))
        .max(50)
        .default([]),
      description: z.string().trim().max(3000).default(""),
      name: z.string().trim().min(3, "Ingresa tu nombre completo").max(120),
      email: z.email("Correo inválido").max(160),
      whatsapp: z.string().transform((v, ctx) => {
        const n = normalizeEcPhone(v);
        if (!n) ctx.addIssue({ code: "custom", message: "Número de WhatsApp inválido (formato +593 9X XXX XXXX)" });
        return n ?? "";
      }),
    })
    .superRefine((d, ctx) => {
      const setup = parseLocal(d.setupDate);
      const event = parseLocal(d.eventDate);
      if (setup > event) ctx.addIssue({ code: "custom", path: ["setupDate"], message: "El montaje debe ser antes del inicio del evento" });
      if (event < now()) ctx.addIssue({ code: "custom", path: ["eventDate"], message: "La fecha del evento ya pasó" });
      if (d.locationType === "CANTON_EL_ORO" && !d.canton) ctx.addIssue({ code: "custom", path: ["canton"], message: "Selecciona el cantón" });
      if (d.locationType === "OTRA_PROVINCIA" && !d.province) ctx.addIssue({ code: "custom", path: ["province"], message: "Indica la provincia" });
    });
}

export const leadSchema = makeLeadSchema();
export type LeadInput = z.input<typeof leadSchema>;
export type Lead = z.output<typeof leadSchema>;

/** Ticket legible: PG-AAMM-XXXX (sin caracteres ambiguos). */
export function newTicket(date = new Date(), random: (n: number) => Uint8Array = (n) => crypto.randomBytes(n)): string {
  const yymm = date.toISOString().slice(2, 7).replace("-", "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from(random(4), (b) => alphabet[b % alphabet.length]).join("");
  return `PG-${yymm}-${rand}`;
}

export const TICKET_PATTERN = /^PG-\d{4}-[A-HJ-NP-Z2-9]{4}$/;

/** Cantón y provincia normalizados según el tipo de ubicación elegido en el formulario. */
export function resolveLocation(input: Pick<Lead, "locationType" | "canton" | "province">) {
  if (input.locationType === "MACHALA") return { canton: "Machala", province: "El Oro" };
  if (input.locationType === "CANTON_EL_ORO") return { canton: input.canton, province: "El Oro" };
  return { canton: input.canton || input.province, province: input.province };
}

/** Primer mensaje de error por campo (para pintar el formulario). */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}
