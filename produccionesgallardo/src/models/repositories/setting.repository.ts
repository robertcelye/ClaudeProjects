import { prisma } from "@/lib/db";
import { SETTING_DEFAULTS, type SettingKey, type Settings } from "@/models/domain/settings";

export const settingRepository = {
  /** Configuración efectiva: valores guardados sobre los valores por defecto. */
  async getAll(): Promise<Settings> {
    const rows = await prisma.setting.findMany();
    const out = { ...SETTING_DEFAULTS } as Settings;
    for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
    return out;
  },
  async save(values: Partial<Settings>) {
    await prisma.$transaction(
      Object.entries(values).map(([key, value]) =>
        prisma.setting.upsert({ where: { key }, create: { key, value: value ?? "" }, update: { value: value ?? "" } }),
      ),
    );
  },
};
