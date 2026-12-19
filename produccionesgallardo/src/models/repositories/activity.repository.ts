import { prisma } from "@/lib/db";

export type ActivityType = "STATUS" | "NOTE" | "QUOTE" | "APPOINTMENT" | "WEBHOOK";

export const activityRepository = {
  log: (requestId: string, type: ActivityType, message: string, actor?: string) =>
    prisma.activity.create({ data: { requestId, type, message: message.slice(0, 4000), ...(actor ? { actor } : {}) } }),
};
