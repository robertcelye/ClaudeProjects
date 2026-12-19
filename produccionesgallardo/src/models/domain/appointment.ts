// Citas de negociación: interpretación del formulario (núcleo puro).
import { addHours, parseLocal } from "@/lib/dates";

export type AppointmentMode = "VIRTUAL" | "PRESENCIAL";
export const APPOINTMENT_STATUSES = ["PROGRAMADA", "REALIZADA", "CANCELADA"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface AppointmentInput {
  start: Date;
  end: Date;
  mode: AppointmentMode;
  location: string;
  notes: string;
}

export function parseAppointmentForm(form: Record<string, unknown>): AppointmentInput | { error: string } {
  const start = parseLocal(String(form.start ?? ""));
  if (Number.isNaN(start.getTime())) return { error: "Fecha inválida" };
  const minutes = Number(form.duration ?? 45);
  if (!Number.isFinite(minutes) || minutes < 15 || minutes > 480) return { error: "Duración inválida" };
  return {
    start,
    end: addHours(start, minutes / 60),
    mode: form.mode === "PRESENCIAL" ? "PRESENCIAL" : "VIRTUAL",
    location: String(form.location ?? "").slice(0, 300),
    notes: String(form.notes ?? "").slice(0, 2000),
  };
}
