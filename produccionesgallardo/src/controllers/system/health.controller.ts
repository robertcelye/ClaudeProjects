import { systemRepository } from "@/models/repositories/system.repository";

export const healthController = {
  async check() {
    return (await systemRepository.ping()) ? { status: 200, body: { ok: true } } : { status: 503, body: { ok: false, error: "base de datos no disponible" } };
  },
};
