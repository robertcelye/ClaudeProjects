// Datos de prueba mínimos creados directamente con Prisma.
import { prisma } from "@/lib/db";
import { parseLocal } from "@/lib/dates";
import type { Actor } from "@/controllers/core/authorize";

export const admin: Actor = { id: "admin-1", name: "Ada Admin", role: "ADMIN" };

export const createAsset = (o: Partial<{ id: string; name: string; totalStock: number; maintenanceUnits: number; publicVisible: boolean; dailyRate: number }> = {}) =>
  prisma.asset.create({
    data: { name: "Line array", category: "AUDIO", unit: "caja", totalStock: 8, maintenanceUnits: 0, dailyRate: 50, specs: "3 vías", publicVisible: true, ...o },
  });

let seq = 0;
export async function createRequest(o: Partial<{ status: string; canton: string; locationType: string; eventDate: string; setupDate: string; items: { assetId: string; quantity: number }[]; blockStart: Date; blockEnd: Date }> = {}) {
  seq++;
  const client = await prisma.client.create({ data: { name: `Cliente ${seq}`, email: `c${seq}@example.com`, whatsapp: `+59399000${String(seq).padStart(4, "0")}` } });
  const { items = [], eventDate = "2026-07-10T20:00", setupDate = "2026-07-10T14:00", ...rest } = o;
  return prisma.request.create({
    data: {
      ticket: `PG-2607-T${String(seq).padStart(3, "0")}`,
      clientId: client.id,
      eventType: "BODA",
      locationType: "MACHALA",
      setupDate: parseLocal(setupDate),
      eventDate: parseLocal(eventDate),
      ...rest,
      items: { create: items },
    },
  });
}
