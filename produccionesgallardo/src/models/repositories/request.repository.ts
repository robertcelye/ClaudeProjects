import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { Reservation } from "@/models/domain/availability";

export interface NewRequestData {
  ticket: string;
  clientId: string;
  eventType: string;
  setupDate: Date;
  eventDate: Date;
  locationType: string;
  canton: string;
  province: string;
  audience: number | null;
  description: string;
  items: { assetId: string; quantity: number; note: string }[];
}

export type RequestPatch = Prisma.RequestUpdateInput;

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "P2002" || String(e).includes("Unique constraint");

export const requestRepository = {
  /** Alta con ítems y actividad inicial. Reintenta si el ticket generado colisiona. */
  async create(data: NewRequestData, nextTicket: () => string) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await prisma.request.create({
          data: {
            ticket: attempt === 0 ? data.ticket : nextTicket(),
            clientId: data.clientId,
            eventType: data.eventType,
            setupDate: data.setupDate,
            eventDate: data.eventDate,
            locationType: data.locationType,
            canton: data.canton,
            province: data.province,
            audience: data.audience,
            description: data.description,
            items: { create: data.items },
            activities: { create: { type: "WEBHOOK", message: "Requerimiento recibido desde la web" } },
          },
          include: { client: true },
        });
      } catch (e) {
        if (attempt < 3 && isUniqueViolation(e)) continue;
        throw e;
      }
    }
  },

  findById: (id: string) => prisma.request.findUnique({ where: { id } }),
  findWithClient: (id: string) => prisma.request.findUnique({ where: { id }, include: { client: true } }),
  findByTicket: (ticket: string) => prisma.request.findUnique({ where: { ticket }, include: { client: true, items: { include: { asset: true } } } }),
  findWithItems: (id: string) => prisma.request.findUnique({ where: { id }, include: { items: true, quoteItems: true } }),
  findWithQuote: (id: string) => prisma.request.findUnique({ where: { id }, include: { client: true, quoteItems: { include: { asset: true } } } }),
  findWithRequestedAssets: (id: string) => prisma.request.findUnique({ where: { id }, include: { client: true, items: { include: { asset: true } } } }),

  /** Contexto completo para el agente IA. */
  findForAgent: (id: string) =>
    prisma.request.findUnique({
      where: { id },
      include: { client: true, items: { include: { asset: true } }, appointments: true, messages: { orderBy: { createdAt: "asc" } } },
    }),

  /** Expediente (Vista 8). */
  findDetail: (id: string) =>
    prisma.request.findUnique({
      where: { id },
      include: {
        client: { include: { requests: { where: { NOT: { id } }, orderBy: { eventDate: "desc" } } } },
        items: { include: { asset: true } },
        quoteItems: true,
        appointments: { orderBy: { start: "asc" } },
        messages: { orderBy: { createdAt: "asc" } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    }),

  update: (id: string, data: RequestPatch) => prisma.request.update({ where: { id }, data }),

  /** Reemplaza el presupuesto completo de forma atómica. */
  replaceQuote: (id: string, items: { assetId: string; quantity: number; unitPrice: number; days: number }[], total: number, notes: string, activity: { actor: string; message: string }) =>
    prisma.$transaction([
      prisma.quoteItem.deleteMany({ where: { requestId: id } }),
      prisma.quoteItem.createMany({ data: items.map((i) => ({ ...i, requestId: id })) }),
      prisma.request.update({ where: { id }, data: { quoteTotal: total, quoteNotes: notes } }),
      prisma.activity.create({ data: { requestId: id, type: "QUOTE", actor: activity.actor, message: activity.message } }),
    ]),

  countCreatedSince: (from: Date) => prisma.request.count({ where: { createdAt: { gte: from } } }),
  countDelivered: () => prisma.request.count({ where: { status: { in: ["CONFIRMADO", "FINALIZADO"] } } }),
  confirmedEventsBetween: (from: Date, to: Date) =>
    prisma.request.findMany({ where: { status: "CONFIRMADO", eventDate: { gte: from, lt: to } }, include: { client: true }, orderBy: { eventDate: "asc" } }),
  oldestUnattended: (take = 5) => prisma.request.findMany({ where: { status: "NUEVO" }, include: { client: true }, orderBy: { createdAt: "asc" }, take }),

  /** Tablero CRM: abiertas + cerradas en los últimos 60 días. */
  board: (now: Date, closedSince: Date) =>
    prisma.request.findMany({
      where: { OR: [{ status: { notIn: ["FINALIZADO", "CANCELADO"] } }, { updatedAt: { gte: closedSince } }] },
      orderBy: { createdAt: "desc" },
      include: {
        client: true,
        _count: { select: { items: true } },
        appointments: { where: { status: "PROGRAMADA", start: { gte: now } }, orderBy: { start: "asc" }, take: 1 },
      },
    }),

  /** Eventos confirmados/finalizados con bloqueo que toca el rango (calendario). */
  blocksInRange: (from: Date, to: Date) =>
    prisma.request.findMany({
      where: { status: { in: ["CONFIRMADO", "FINALIZADO"] }, blockStart: { not: null, lte: to }, blockEnd: { gte: from } },
      include: { client: true, items: { include: { asset: true } }, quoteItems: { include: { asset: true } } },
    }),

  /**
   * Reservas activas: solicitudes CONFIRMADAS con bloqueo calculado.
   * Usan los ítems del presupuesto si existen; si no, lo solicitado en el formulario.
   */
  async reservations(range?: { from: Date; to: Date }): Promise<Reservation[]> {
    const rows = await prisma.request.findMany({
      where: {
        status: "CONFIRMADO",
        blockStart: { not: null, ...(range ? { lt: range.to } : {}) },
        blockEnd: { not: null, ...(range ? { gt: range.from } : {}) },
      },
      include: { items: true, quoteItems: true },
    });
    return rows.map((r) => ({
      requestId: r.id,
      start: r.blockStart!,
      end: r.blockEnd!,
      items: (r.quoteItems.length ? r.quoteItems : r.items).map((i) => ({ assetId: i.assetId, quantity: i.quantity })),
    }));
  },

  /** Solicitud abierta más reciente de un cliente (para enlazar mensajes entrantes de WhatsApp). */
  latestOpenForClient: (clientId: string) =>
    prisma.request.findFirst({ where: { clientId, status: { notIn: ["FINALIZADO", "CANCELADO"] } }, orderBy: { createdAt: "desc" } }),
};
