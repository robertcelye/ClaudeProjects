import { prisma } from "@/lib/db";

export const brandRepository = {
  list: () => prisma.brand.findMany({ orderBy: { order: "asc" } }),
};
