import { prisma } from "@/lib/db";

export const userRepository = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
  list: () => prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
  create: (u: { name: string; email: string; role: string; passwordHash: string }) => prisma.user.create({ data: u }),
  update: (id: string, data: { role?: string; active?: boolean; passwordHash?: string }) => prisma.user.update({ where: { id }, data }),
};
