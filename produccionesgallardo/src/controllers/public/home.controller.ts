import { waLink } from "@/lib/phone";
import { brandRepository } from "@/models/repositories/brand.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";

export const homeController = {
  async index() {
    const [settings, rules, brands, delivered] = await Promise.all([
      settingRepository.getAll(),
      transferRuleRepository.listForMap(),
      brandRepository.list(),
      requestRepository.countDelivered(),
    ]);
    return {
      heroVideoUrl: settings.heroVideoUrl,
      whatsappHref: waLink(settings.businessWhatsapp),
      brands: brands.map((b) => ({ id: b.id, name: b.name, logoUrl: b.logoUrl })),
      coverage: rules.map((r) => ({ id: r.id, canton: r.canton, lat: r.lat!, lng: r.lng!, extraHours: r.extraHours })),
      stats: { eventsDone: Math.max(delivered, 1), cantons: rules.length },
    };
  },
};
export type HomeViewModel = Awaited<ReturnType<typeof homeController.index>>;
