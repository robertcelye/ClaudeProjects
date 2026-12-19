import { CATEGORY_KEYS, type Category } from "@/models/domain/constants";
import { parseBandFormats } from "@/models/domain/settings";
import { assetRepository } from "@/models/repositories/asset.repository";
import { settingRepository } from "@/models/repositories/setting.repository";

export const catalogController = {
  async index(category?: string) {
    const [assets, settings] = await Promise.all([assetRepository.listPublic(), settingRepository.getAll()]);
    return {
      assets,
      initialCategory: CATEGORY_KEYS.includes(category as Category) ? (category as Category) : "TODOS",
      bandFormats: parseBandFormats(settings.bandFormats),
    };
  },

  /** Ficha técnica imprimible; `null` si el equipo no existe o no es público. */
  async specSheet(id: string) {
    const [asset, settings] = await Promise.all([assetRepository.findPublicById(id), settingRepository.getAll()]);
    if (!asset) return null;
    return { asset, company: { name: settings.companyName, whatsapp: settings.businessWhatsapp, email: settings.contactEmail } };
  },
};
export type CatalogViewModel = Awaited<ReturnType<typeof catalogController.index>>;
export type SpecSheetViewModel = NonNullable<Awaited<ReturnType<typeof catalogController.specSheet>>>;
