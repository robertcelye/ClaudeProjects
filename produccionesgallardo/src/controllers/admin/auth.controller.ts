import bcrypt from "bcryptjs";
import type { Role } from "@/models/domain/constants";
import { normalizeEmail } from "@/models/domain/user";
import { userRepository } from "@/models/repositories/user.repository";

export type LoginResult = { ok: true; user: { id: string; name: string; email: string; role: Role } } | { ok: false; error: string };

export const authController = {
  /** Verifica credenciales. El adaptador se encarga de crear la cookie de sesión. */
  async login(email: string, password: string): Promise<LoginResult> {
    const user = await userRepository.findByEmail(normalizeEmail(email));
    if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) return { ok: false, error: "Credenciales inválidas" };
    return { ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role as Role } };
  },
};
