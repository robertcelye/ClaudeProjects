// Presupuestos: cálculo de totales y validación (núcleo puro).
import { z } from "zod";

export const IVA_RATE = 0.15;

export const quoteItemsSchema = z.array(
  z.object({
    assetId: z.string().min(1),
    quantity: z.number().int().min(1),
    unitPrice: z.number().min(0),
    days: z.number().int().min(1).max(60),
  }),
);
export type QuoteItemInput = z.input<typeof quoteItemsSchema>[number];

export interface QuoteLine {
  quantity: number;
  unitPrice: number;
  days: number;
}

export const lineTotal = (l: QuoteLine) => l.quantity * l.unitPrice * l.days;

export function quoteTotals(lines: QuoteLine[]) {
  const subtotal = lines.reduce((t, l) => t + lineTotal(l), 0);
  const iva = subtotal * IVA_RATE;
  return { subtotal, iva, total: subtotal + iva };
}

/** Ítems iniciales del generador: el presupuesto guardado o, si no existe, lo pedido al precio de referencia. */
export function initialQuoteItems(
  quoteItems: { assetId: string; quantity: number; unitPrice: number; days: number }[],
  requested: { assetId: string; quantity: number; asset: { dailyRate: number } }[],
) {
  return quoteItems.length
    ? quoteItems.map((q) => ({ assetId: q.assetId, quantity: q.quantity, unitPrice: q.unitPrice, days: q.days }))
    : requested.map((i) => ({ assetId: i.assetId, quantity: i.quantity, unitPrice: i.asset.dailyRate, days: 1 }));
}
