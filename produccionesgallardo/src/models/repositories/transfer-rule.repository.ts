import { prisma } from "@/lib/db";

export interface TransferRuleData {
  canton: string;
  province: string;
  extraHours: number;
  note: string;
  lat?: number | null;
  lng?: number | null;
  covered: boolean;
}

export const transferRuleRepository = {
  findByCanton: (canton: string) => prisma.transferRule.findFirst({ where: { canton } }),
  /** Cantones con coordenadas visibles en el mapa de cobertura. */
  listForMap: () =>
    prisma.transferRule.findMany({ where: { covered: true, lat: { not: null }, lng: { not: null } }, orderBy: { extraHours: "asc" } }),
  /** Cantones de El Oro (excepto Machala) seleccionables en el formulario público. */
  listElOroCantons: () =>
    prisma.transferRule.findMany({ where: { covered: true, province: "El Oro", NOT: { canton: "Machala" } }, orderBy: { canton: "asc" } }),
  listCantonNames: async () => (await prisma.transferRule.findMany({ select: { canton: true }, orderBy: { canton: "asc" } })).map((r) => r.canton),
  listAll: () => prisma.transferRule.findMany({ orderBy: [{ extraHours: "asc" }, { canton: "asc" }] }),
  save: (id: string | undefined, data: TransferRuleData) =>
    id ? prisma.transferRule.update({ where: { id }, data }) : prisma.transferRule.create({ data }),
  delete: (id: string) => prisma.transferRule.delete({ where: { id } }),
};
