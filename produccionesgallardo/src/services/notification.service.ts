import { listFromText, type Settings } from "@/models/domain/settings";
import { whatsappService } from "./whatsapp.service";

export const notificationService = {
  /** Alerta interna a los números configurados (Vista 10 · Parámetros de Notificación). */
  async notifyTeam(settings: Settings, text: string) {
    const numbers = listFromText(settings.notificationNumbers);
    await Promise.all(numbers.map((n) => whatsappService.sendText(n, text)));
  },
};
