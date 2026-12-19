// Bloqueo logístico: combina reglas de traslado, configuración y el cálculo puro del dominio.
import { computeBlock } from "@/models/domain/availability";
import { resolveTransferHours } from "@/models/domain/inventory";
import { settingRepository } from "@/models/repositories/setting.repository";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";

export interface BlockSource {
  setupDate: Date;
  eventDate: Date;
  eventEndDate: Date | null;
  canton: string;
  locationType: string;
}

export const logisticsService = {
  /** Horas extra de traslado según cantón/provincia (Reglas de Traslado). */
  async transferHoursFor(canton: string, locationType: string): Promise<number> {
    const rule = await transferRuleRepository.findByCanton(canton);
    const generic = !rule && locationType === "OTRA_PROVINCIA" ? await transferRuleRepository.findByCanton("Otra provincia") : null;
    return resolveTransferHours(rule, generic, locationType);
  },

  async blockFor(req: BlockSource) {
    const [transferHours, settings] = await Promise.all([this.transferHoursFor(req.canton, req.locationType), settingRepository.getAll()]);
    return { transferHours, ...computeBlock({ ...req, transferHours, teardownHours: Number(settings.teardownHours) || 0 }) };
  },
};
