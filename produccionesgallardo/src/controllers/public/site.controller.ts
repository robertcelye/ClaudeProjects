import { waLink } from "@/lib/phone";
import { settingRepository } from "@/models/repositories/setting.repository";

export const siteController = {
  /** Datos compartidos por el layout público (cabecera y pie). */
  async shell() {
    const s = await settingRepository.getAll();
    return {
      companyName: s.companyName,
      contactEmail: s.contactEmail,
      businessWhatsapp: s.businessWhatsapp,
      whatsappHref: waLink(s.businessWhatsapp),
      socials: { facebook: s.facebookUrl, instagram: s.instagramUrl, tiktok: s.tiktokUrl, youtube: s.youtubeUrl },
    };
  },
};
export type SiteShell = Awaited<ReturnType<typeof siteController.shell>>;
