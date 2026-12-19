/** Respuesta estándar de los casos de uso que modifican datos. */
export type ActionResult = { ok: boolean; message?: string };

export const ok = (message?: string): ActionResult => ({ ok: true, ...(message ? { message } : {}) });
export const fail = (message?: string): ActionResult => ({ ok: false, ...(message ? { message } : {}) });
