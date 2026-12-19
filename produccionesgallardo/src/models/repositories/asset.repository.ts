import { prisma } from "@/lib/db";

const publicSelect = {
  id: true,
  name: true,
  category: true,
  unit: true,
  description: true,
  specs: true,
  imageUrl: true,
  specSheetUrl: true,
  recommendedCapacity: true,
} as const;

export interface AssetData {
  name: string;
  category: string;
  unit: string;
  totalStock: number;
  maintenanceUnits: number;
  dailyRate: number;
  description: string;
  specs: string;
  recommendedCapacity: string;
  imageUrl: string | null;
  specSheetUrl: string | null;
  publicVisible: boolean;
}

export const assetRepository = {
  /** Activos operativos (para el validador de disponibilidad). */
  listActive: () => prisma.asset.findMany({ where: { active: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
  /** Todo el inventario, incluidos los desactivados. */
  listAll: () => prisma.asset.findMany({ orderBy: [{ active: "desc" }, { category: "asc" }, { name: "asc" }] }),
  listPublic: () =>
    prisma.asset.findMany({ where: { active: true, publicVisible: true }, orderBy: [{ category: "asc" }, { name: "asc" }], select: publicSelect }),
  listForQuoteForm: () =>
    prisma.asset.findMany({
      where: { active: true, publicVisible: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, category: true, unit: true, recommendedCapacity: true },
    }),
  findPublicById: (id: string) => prisma.asset.findFirst({ where: { id, active: true, publicVisible: true } }),
  /** De una lista de ids, devuelve solo los que existen, están activos y son públicos. */
  async publicIds(ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const rows = await prisma.asset.findMany({ where: { id: { in: ids }, active: true, publicVisible: true }, select: { id: true } });
    return new Set(rows.map((r) => r.id));
  },
  save: (id: string | undefined, data: AssetData) => (id ? prisma.asset.update({ where: { id }, data }) : prisma.asset.create({ data })),
  setActive: (id: string, active: boolean) => prisma.asset.update({ where: { id }, data: { active } }),
};
