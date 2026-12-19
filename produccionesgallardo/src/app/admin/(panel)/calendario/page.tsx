import { requireUser } from "@/lib/auth";
import { calendarController } from "@/controllers/admin/calendar.controller";
import { CalendarView } from "@/views/admin/calendar/CalendarView";

export default async function CalendarioPage() {
  await requireUser("calendario");
  return <CalendarView {...await calendarController.index()} />;
}
