import { addDays } from "@/lib/dates";
import { can } from "@/models/domain/constants";
import { assetSchema, peakReserved, transferRuleSchema } from "@/models/domain/inventory";
import { assetRepository } from "@/models/repositories/asset.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

const PEAK_WINDOW_DAYS = 90;

export const inventoryController = {
  /** Vista 9: inventario con pico de reserva a 90 días y reglas de traslado. */
  async index(actor: Actor, now = new Date()) {
    authorize(actor, "inventario");
    const [assets, rules, reservations] = await Promise.all([
      assetRepository.listAll(),
      transferRuleRepository.listAll(),
      requestRepository.reservations({ from: now, to: addDays(now, PEAK_WINDOW_DAYS) }),
    ]);
    return {
      canEdit: can(actor.role, "inventarioEditar"),
      assets: assets.map((a) => ({
        ...a,
        imageUrl: a.imageUrl ?? "",
        specSheetUrl: a.specSheetUrl ?? "",
        peakReserved: peakReserved(a.id, reservations, now, PEAK_WINDOW_DAYS),
      })),
      rules,
    };
  },

  async saveAsset(actor: Actor, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "inventarioEditar");
    const parsed = assetSchema.safeParse(form);
    if (!parsed.success) {
      const custom = parsed.error.issues.find((i) => i.code === "custom");
      return fail(custom?.message ?? parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join(" · "));
    }
    const { id, imageUrl, specSheetUrl, ...d } = parsed.data;
    await assetRepository.save(id || undefined, { ...d, imageUrl: imageUrl || null, specSheetUrl: specSheetUrl || null });
    return ok(id ? "Activo actualizado" : "Activo creado");
  },

  async toggleAsset(actor: Actor, id: string, active: boolean): Promise<ActionResult> {
    authorize(actor, "inventarioEditar");
    await assetRepository.setActive(id, active);
    return ok();
  },

  async saveTransferRule(actor: Actor, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "inventarioEditar");
    const parsed = transferRuleSchema.safeParse(form);
    if (!parsed.success) return fail("Datos inválidos");
    const { id, ...d } = parsed.data;
    try {
      await transferRuleRepository.save(id || undefined, d);
    } catch {
      return fail("Ya existe una regla para ese cantón");
    }
    return ok("Regla guardada");
  },

  async deleteTransferRule(actor: Actor, id: string): Promise<ActionResult> {
    authorize(actor, "inventarioEditar");
    await transferRuleRepository.delete(id);
    return ok();
  },
};
export type InventoryViewModel = Awaited<ReturnType<typeof inventoryController.index>>;
