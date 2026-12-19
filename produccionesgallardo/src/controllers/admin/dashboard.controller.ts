import { addDays, dayKey, parseLocal } from "@/lib/dates";
import { occupancyPercent, stockAlerts } from "@/models/domain/availability";
import { weekendRange } from "@/models/domain/calendar";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { assetRepository } from "@/models/repositories/asset.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { requestRepository } from "@/models/repositories/request.repository";

export const ALERT_HORIZON_DAYS = 90;

export const dashboardController = {
  /** Vista 5: KPIs, alertas de stock, próximas citas, fin de semana y feed del agente. */
  async index(now = new Date()) {
    const monthStart = parseLocal(`${dayKey(now).slice(0, 7)}-01`);
    const weekend = weekendRange(now);
    const [newLeads, upcoming, pendingCount, weekendEvents, assets, reservations, feed, unattended] = await Promise.all([
      requestRepository.countCreatedSince(monthStart),
      appointmentRepository.upcoming(now),
      appointmentRepository.countUpcoming(now),
      requestRepository.confirmedEventsBetween(weekend.from, weekend.to),
      assetRepository.listActive(),
      requestRepository.reservations({ from: now, to: addDays(now, ALERT_HORIZON_DAYS) }),
      messageRepository.latestFeed(),
      requestRepository.oldestUnattended(),
    ]);
    return {
      now,
      kpis: { newLeads, pendingAppointments: pendingCount, weekendEvents: weekendEvents.length, occupancy: occupancyPercent(assets, reservations, now, 30) },
      alerts: stockAlerts(assets, reservations, now, ALERT_HORIZON_DAYS),
      horizon: ALERT_HORIZON_DAYS,
      upcoming,
      weekendEvents,
      unattended,
      feed,
    };
  },
};
export type DashboardViewModel = Awaited<ReturnType<typeof dashboardController.index>>;
