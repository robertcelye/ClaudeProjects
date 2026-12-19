// Inventario y reglas de traslado: validación y métricas (núcleo puro).
import { z } from "zod";
import { CATEGORY_KEYS } from "./constants";
import { reservedUnits, type Reservation } from "./availability";
import { addDays, dayKey, parseLocal } from "@/lib/dates";

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const assetSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(2).max(120),
    category: z.enum(CATEGORY_KEYS as [string, ...string[]]),
    unit: z.string().trim().min(1).max(20),
    totalStock: z.coerce.number().int().min(0),
    maintenanceUnits: z.coerce.number().int().min(0),
    dailyRate: z.coerce.number().min(0),
    description: z.string().max(1000).default(""),
    specs: z.string().max(2000).default(""),
    recommendedCapacity: z.string().max(300).default(""),
    imageUrl: z.string().max(500).default(""),
    specSheetUrl: z.string().max(500).default(""),
    publicVisible: checkbox,
  })
  .refine((a) => a.maintenanceUnits <= a.totalStock, {
    path: ["maintenanceUnits"],
    message: "Las unidades en mantenimiento no pueden superar el stock total",
  });

const optionalCoord = (min: number, max: number) =>
  z.union([z.literal("").transform(() => null), z.coerce.number().min(min).max(max)]).optional();

export const transferRuleSchema = z.object({
  id: z.string().optional(),
  canton: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  extraHours: z.coerce.number().int().min(0).max(240),
  note: z.string().max(300).default(""),
  lat: optionalCoord(-90, 90),
  lng: optionalCoord(-180, 180),
  covered: checkbox,
});

/** Máximo de unidades reservadas en un día cualquiera dentro de la ventana [from, from+days). */
export function peakReserved(assetId: string, reservations: Reservation[], from: Date, days: number): number {
  const first = parseLocal(dayKey(from));
  let max = 0;
  for (let d = 0; d < days; d++) max = Math.max(max, reservedUnits(assetId, addDays(first, d), addDays(first, d + 1), reservations));
  return max;
}

/** Horas de traslado: regla del cantón, regla genérica de "Otra provincia" (24 h por defecto) o 0. */
export function resolveTransferHours(
  rule: { extraHours: number } | null,
  genericOtherProvince: { extraHours: number } | null,
  locationType: string,
): number {
  if (rule) return rule.extraHours;
  if (locationType === "OTRA_PROVINCIA") return genericOtherProvince?.extraHours ?? 24;
  return 0;
}
