import { prisma } from "@/lib/db";

export const clientRepository = {
  /** Un cliente se identifica por su WhatsApp (E.164); se actualizan nombre y correo si ya existe. */
  upsertByWhatsapp: (c: { name: string; email: string; whatsapp: string }) =>
    prisma.client.upsert({
      where: { whatsapp: c.whatsapp },
      create: c,
      update: { name: c.name, email: c.email },
    }),
  findByWhatsapp: (whatsapp: string) => prisma.client.findUnique({ where: { whatsapp } }),
};
