import { prisma } from "@/lib/db";
import type { AppointmentStatus } from "@/models/domain/appointment";

export const appointmentRepository = {
  upcoming: (now: Date, take = 6) =>
    prisma.appointment.findMany({
      where: { status: "PROGRAMADA", end: { gte: now } },
      orderBy: { start: "asc" },
      include: { request: { include: { client: true } } },
      take,
    }),
  countUpcoming: (now: Date) => prisma.appointment.count({ where: { status: "PROGRAMADA", end: { gte: now } } }),
  /** Intervalos ocupados (para ofrecer horarios libres). */
  busyFrom: (now: Date) => prisma.appointment.findMany({ where: { status: "PROGRAMADA", end: { gt: now } }, select: { start: true, end: true } }),
  findClash: (start: Date, end: Date) =>
    prisma.appointment.findFirst({
      where: { status: "PROGRAMADA", start: { lt: end }, end: { gt: start } },
      include: { request: { include: { client: true } } },
    }),
  create: (a: { requestId: string; start: Date; end: Date; mode: string; location: string; notes: string }) => prisma.appointment.create({ data: a }),
  setStatus: (id: string, status: AppointmentStatus) => prisma.appointment.update({ where: { id }, data: { status } }),
  /** Citas no canceladas en el rango (calendario). */
  inRange: (from: Date, to: Date) =>
    prisma.appointment.findMany({
      where: { status: { not: "CANCELADA" }, start: { gte: from, lte: to } },
      include: { request: { include: { client: true } } },
    }),
};
