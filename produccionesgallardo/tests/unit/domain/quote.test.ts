import { describe, expect, it } from "vitest";
import { initialQuoteItems, IVA_RATE, lineTotal, quoteItemsSchema, quoteTotals } from "@/models/domain/quote";

describe("presupuesto", () => {
  it("calcula el total de una línea (cantidad × precio × días)", () => {
    expect(lineTotal({ quantity: 4, unitPrice: 25, days: 2 })).toBe(200);
  });

  it("suma subtotal, IVA 15 % y total", () => {
    const t = quoteTotals([
      { quantity: 2, unitPrice: 100, days: 1 },
      { quantity: 1, unitPrice: 50, days: 3 },
    ]);
    expect(t.subtotal).toBe(350);
    expect(t.iva).toBeCloseTo(350 * IVA_RATE);
    expect(t.total).toBeCloseTo(402.5);
  });

  it("devuelve ceros para un presupuesto vacío", () => {
    expect(quoteTotals([])).toEqual({ subtotal: 0, iva: 0, total: 0 });
  });

  it("valida ítems: cantidad ≥ 1, precio ≥ 0, días entre 1 y 60", () => {
    expect(quoteItemsSchema.safeParse([{ assetId: "a", quantity: 1, unitPrice: 0, days: 1 }]).success).toBe(true);
    expect(quoteItemsSchema.safeParse([{ assetId: "a", quantity: 0, unitPrice: 10, days: 1 }]).success).toBe(false);
    expect(quoteItemsSchema.safeParse([{ assetId: "a", quantity: 1, unitPrice: -1, days: 1 }]).success).toBe(false);
    expect(quoteItemsSchema.safeParse([{ assetId: "a", quantity: 1, unitPrice: 10, days: 61 }]).success).toBe(false);
    expect(quoteItemsSchema.safeParse([{ assetId: "", quantity: 1, unitPrice: 10, days: 1 }]).success).toBe(false);
  });

  it("parte del presupuesto guardado si existe", () => {
    const saved = [{ assetId: "a", quantity: 3, unitPrice: 80, days: 2 }];
    expect(initialQuoteItems(saved, [{ assetId: "b", quantity: 1, asset: { dailyRate: 10 } }])).toEqual(saved);
  });

  it("si no hay presupuesto, propone lo solicitado al precio de referencia por 1 día", () => {
    expect(initialQuoteItems([], [{ assetId: "b", quantity: 2, asset: { dailyRate: 45 } }])).toEqual([{ assetId: "b", quantity: 2, unitPrice: 45, days: 1 }]);
  });
});
