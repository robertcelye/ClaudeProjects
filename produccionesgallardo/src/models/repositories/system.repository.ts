import { prisma } from "@/lib/db";

export const systemRepository = {
  /** Verifica que la base de datos responda. */
  async ping(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  },
};
