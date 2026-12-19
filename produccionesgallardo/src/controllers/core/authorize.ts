import { can, ROLES, type Permission, type Role } from "@/models/domain/constants";

/** Usuario autenticado que ejecuta la acción (lo resuelve la capa de adaptadores a partir de la sesión). */
export interface Actor {
  id: string;
  name: string;
  role: Role;
}

export class ForbiddenError extends Error {
  constructor(public readonly permission: Permission) {
    super(`Permiso requerido: ${permission}`);
    this.name = "ForbiddenError";
  }
}

/** Defensa en profundidad: cada controlador verifica el permiso aunque la ruta ya lo haya hecho. */
export function authorize(actor: Actor, permission: Permission): void {
  if (!(actor.role in ROLES) || !can(actor.role, permission)) throw new ForbiddenError(permission);
}
