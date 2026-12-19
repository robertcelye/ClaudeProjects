import { messageRepository } from "@/models/repositories/message.repository";

export type { FeedItem } from "@/models/repositories/message.repository";

export const feedController = {
  latest: () => messageRepository.latestFeed(),
};
