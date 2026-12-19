import type { CalendarViewModel } from "@/controllers/admin/calendar.controller";
import { PageHeader } from "@/views/shared/admin";
import { Calendar } from "./Calendar";

export function CalendarView({ events, today }: CalendarViewModel) {
  return (
    <>
      <PageHeader eyebrow="Agenda" title="Calendario maestro" subtitle="Citas de negociación (azul) y bloqueos logísticos de eventos confirmados (rojo/naranja), incluyendo montaje, traslado y desmontaje." />
      <Calendar events={events} today={today} />
    </>
  );
}
