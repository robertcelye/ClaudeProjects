import { fmtDateTime } from "@/lib/dates";
import { APPOINTMENT_STATUSES, parseAppointmentForm, type AppointmentStatus } from "@/models/domain/appointment";
import { advancesOnAppointment } from "@/models/domain/request";
import { activityRepository } from "@/models/repositories/activity.repository";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

export const appointmentController = {
  /** Agenda una cita; avanza el pipeline y advierte si se cruza con otra. */
  async create(actor: Actor, requestId: string, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "crm");
    const input = parseAppointmentForm(form);
    if ("error" in input) return fail(input.error);
    const r = await requestRepository.findById(requestId);
    if (!r) return fail("Solicitud no encontrada");
    const clash = await appointmentRepository.findClash(input.start, input.end);
    await appointmentRepository.create({ requestId, ...input });
    if (advancesOnAppointment(r.status)) await requestRepository.update(requestId, { status: "CITA_AGENDADA" });
    await activityRepository.log(requestId, "APPOINTMENT", `Cita ${input.mode.toLowerCase()} agendada para ${fmtDateTime(input.start)}`, actor.name);
    return ok(clash ? `Cita creada. Ojo: se cruza con la cita de ${clash.request.client.name}` : "Cita creada");
  },

  async setStatus(actor: Actor, appointmentId: string, status: string): Promise<ActionResult & { requestId?: string }> {
    authorize(actor, "crm");
    if (!APPOINTMENT_STATUSES.includes(status as AppointmentStatus)) return fail("Estado inválido");
    const a = await appointmentRepository.setStatus(appointmentId, status as AppointmentStatus);
    await activityRepository.log(a.requestId, "APPOINTMENT", `Cita del ${fmtDateTime(a.start)} marcada como ${status.toLowerCase()}`, actor.name);
    return { ...ok(), requestId: a.requestId };
  },
};
