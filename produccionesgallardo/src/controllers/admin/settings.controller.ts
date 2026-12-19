import bcrypt from "bcryptjs";
import { SETTING_DEFAULTS, type SettingKey } from "@/models/domain/settings";
import { newUserSchema, validateUserChanges, type UserChanges } from "@/models/domain/user";
import { settingRepository } from "@/models/repositories/setting.repository";
import { userRepository } from "@/models/repositories/user.repository";
import { agentService } from "@/services/agent.service";
import { whatsappService } from "@/services/whatsapp.service";
import { authorize, type Actor } from "../core/authorize";
import { fail, ok, type ActionResult } from "../core/result";

const BCRYPT_ROUNDS = 10;

export const settingsController = {
  /** Vista 10: configuración, estado de integraciones y usuarios. */
  async index(actor: Actor) {
    authorize(actor, "configuracion");
    const [settings, users] = await Promise.all([settingRepository.getAll(), userRepository.list()]);
    return {
      settings,
      users: users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active })),
      integrations: {
        ai: agentService.configured(),
        whatsapp: whatsappService.configured(),
        webhookVerify: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      },
    };
  },

  /** Guarda solo claves conocidas. El checkbox de IA llega con un campo centinela. */
  async update(actor: Actor, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "configuracion");
    const values: Partial<Record<SettingKey, string>> = {};
    for (const [k, v] of Object.entries(form)) if (k in SETTING_DEFAULTS) values[k as SettingKey] = String(v);
    if ("aiEnabledPresent" in form) values.aiEnabled = form.aiEnabled === "on" ? "true" : "false";
    if (values.bandFormats !== undefined) {
      try {
        if (!Array.isArray(JSON.parse(values.bandFormats))) throw new Error();
      } catch {
        return fail("Los formatos de banda deben ser un JSON válido (lista)");
      }
    }
    await settingRepository.save(values);
    return ok("Configuración guardada");
  },

  async createUser(actor: Actor, form: Record<string, unknown>): Promise<ActionResult> {
    authorize(actor, "configuracion");
    const parsed = newUserSchema.safeParse(form);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const { password, ...d } = parsed.data;
    try {
      await userRepository.create({ ...d, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) });
    } catch {
      return fail("Ya existe un usuario con ese correo");
    }
    return ok("Usuario creado");
  },

  async updateUser(actor: Actor, id: string, changes: UserChanges): Promise<ActionResult> {
    authorize(actor, "configuracion");
    const error = validateUserChanges(actor.id, id, changes);
    if (error) return fail(error);
    await userRepository.update(id, {
      role: changes.role,
      active: changes.active,
      passwordHash: changes.password ? await bcrypt.hash(changes.password, BCRYPT_ROUNDS) : undefined,
    });
    return ok("Usuario actualizado");
  },
};
export type SettingsViewModel = Awaited<ReturnType<typeof settingsController.index>>;
