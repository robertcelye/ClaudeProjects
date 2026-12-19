// Usuarios del panel: validación y reglas de autoprotección (núcleo puro).
import { z } from "zod";
import { ROLES } from "./constants";

export const newUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((e) => e.toLowerCase()),
  role: z.enum(Object.keys(ROLES) as [string, ...string[]]),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export interface UserChanges {
  role?: string;
  active?: boolean;
  password?: string;
}

/** Devuelve un mensaje de error si el cambio no está permitido; `undefined` si es válido. */
export function validateUserChanges(actorId: string, targetId: string, c: UserChanges): string | undefined {
  if (actorId === targetId && (c.active === false || (c.role && c.role !== "ADMIN"))) {
    return "No puedes desactivarte ni quitarte el rol de administrador";
  }
  if (c.role && !(c.role in ROLES)) return "Rol inválido";
  if (c.password !== undefined && c.password.length < 8) return "Mínimo 8 caracteres";
  return undefined;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
