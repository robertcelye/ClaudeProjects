import { addDays, dayKey } from "@/lib/dates";
import { appointmentEvents, confirmedEventBlocks } from "@/models/domain/calendar";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { requestRepository } from "@/models/repositories/request.repository";

export const calendarController = {
  /** Vista 6: citas (azul) y bloqueos logísticos (rojo/naranja) de −90 a +400 días. */
  async index(now = new Date()) {
    const from = addDays(now, -90);
    const to = addDays(now, 400);
    const [appointments, confirmed] = await Promise.all([appointmentRepository.inRange(from, to), requestRepository.blocksInRange(from, to)]);
    return { events: [...appointmentEvents(appointments), ...confirmedEventBlocks(confirmed)], today: dayKey(now) };
  },
};
export type CalendarViewModel = Awaited<ReturnType<typeof calendarController.index>>;
