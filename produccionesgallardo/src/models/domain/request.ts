// Ciclo de vida de una solicitud: reglas de cambio de estado y validación de datos logísticos.
import { z } from "zod";
import { STATUSES, type Status } from "./constants";
import type { AvailabilityLine } from "./availability";

export const isStatus = (s: string): s is Status => s in STATUSES;
export const statusLabel = (s: string) => STATUSES[s as Status] ?? s;

export interface StatusPlan {
  /** Calcular y guardar el bloqueo logístico (inventario reservado). */
  reserveInventory: boolean;
  /** Liberar el bloqueo existente. */
  releaseInventory: boolean;
  /** Pausar el asistente IA. */
  pauseAi: boolean;
}

/**
 * Efectos de pasar a `next`:
 * - CONFIRMADO reserva inventario y pausa la IA (ya hay trato cerrado).
 * - FINALIZADO conserva el bloqueo como histórico.
 * - Cualquier otro estado libera el inventario; CANCELADO además pausa la IA.
 */
export function planStatusChange(next: Status): StatusPlan {
  return {
    reserveInventory: next === "CONFIRMADO",
    releaseInventory: next !== "CONFIRMADO" && next !== "FINALIZADO",
    pauseAi: next === "CONFIRMADO" || next === "CANCELADO",
  };
}

/** Mensaje de advertencia si la confirmación deja equipos sobre-reservados. */
export function shortageWarning(lines: AvailabilityLine[]): string | undefined {
  const short = lines.filter((l) => !l.ok);
  if (!short.length) return undefined;
  return `Atención: sobre-reserva en ${short.map((l) => `${l.name} (faltan ${l.requested - l.available})`).join(", ")}`;
}

/** Estados en los que agendar una cita avanza el pipeline a "Cita agendada". */
export const advancesOnAppointment = (status: string) => status === "NUEVO" || status === "IA_RESPONDIDO";

/** Al enviar una cotización: pasa a "Cotización enviada" salvo que ya esté confirmada. */
export const statusAfterQuoteSent = (status: string) => (status === "CONFIRMADO" ? status : "COTIZACION_ENVIADA");

export const requestDetailsSchema = z
  .object({
    setupDate: z.string().min(16),
    eventDate: z.string().min(16),
    eventEndDate: z.string().optional(),
    locationType: z.string(),
    canton: z.string().min(1),
    province: z.string().min(1),
    audience: z.coerce.number().int().min(0).optional(),
  });
