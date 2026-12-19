import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { whatsappService } from "@/services/whatsapp.service";
import { logisticsService } from "@/services/logistics.service";
import { leadAutomationService } from "@/services/lead-automation.service";
import { notificationService } from "@/services/notification.service";
import { agentService } from "@/services/agent.service";
import { transferRuleRepository } from "@/models/repositories/transfer-rule.repository";
import { settingRepository } from "@/models/repositories/setting.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { activityRepository } from "@/models/repositories/activity.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { appointmentRepository } from "@/models/repositories/appointment.repository";
import { SETTING_DEFAULTS, type Settings } from "@/models/domain/settings";
import { parseLocal, toLocalInput } from "@/lib/dates";

const settings = (o: Partial<Settings> = {}) => ({ ...SETTING_DEFAULTS, ...o }) as Settings;

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("whatsappService", () => {
  it("sin credenciales trabaja en modo simulado", async () => {
    vi.stubEnv("WHATSAPP_TOKEN", "");
    expect(whatsappService.configured()).toBe(false);
    expect(await whatsappService.sendText("+593991234567", "hola")).toEqual({ delivered: false, simulated: true });
  });

  it("con credenciales llama a la Graph API con el número sin '+'", async () => {
    vi.stubEnv("WHATSAPP_TOKEN", "tkn");
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await whatsappService.sendText("+593 99 123 4567", "hola")).toEqual({ delivered: true, simulated: false });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v21.0/123/messages");
    expect(init.headers.Authorization).toBe("Bearer tkn");
    expect(JSON.parse(init.body)).toMatchObject({ to: "593991234567", type: "text", text: { body: "hola" } });
  });

  it("reporta errores HTTP de Meta", async () => {
    vi.stubEnv("WHATSAPP_TOKEN", "tkn");
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("token vencido", { status: 401 })));
    expect(await whatsappService.sendText("+593991234567", "x")).toEqual({ delivered: false, simulated: false, error: "401 token vencido" });
  });

  it("la plantilla requiere WHATSAPP_TEMPLATE_NAME", async () => {
    vi.stubEnv("WHATSAPP_TEMPLATE_NAME", "");
    expect((await whatsappService.sendTemplate("+593991234567", ["Ana", "PG-1"])).error).toBe("sin plantilla");
  });

  it("interpreta mensajes de texto, botones y otros tipos del webhook", () => {
    const msgs = whatsappService.parseInbound({
      entry: [
        {
          changes: [
            {
              value: {
                contacts: [{ wa_id: "593991234567", profile: { name: "Ana" } }],
                messages: [
                  { from: "593991234567", id: "1", type: "text", text: { body: "Hola" } },
                  { from: "593991234567", id: "2", type: "button", button: { text: "Sí" } },
                  { from: "593991234567", id: "3", type: "image" },
                ],
              },
            },
          ],
        },
      ],
    });
    expect(msgs.map((m) => m.text)).toEqual(["Hola", "Sí", "[image]"]);
    expect(msgs[0]).toMatchObject({ from: "+593991234567", name: "Ana" });
    expect(whatsappService.parseInbound(null)).toEqual([]);
  });
});

describe("logisticsService", () => {
  it("fuera de El Oro usa la regla genérica 'Otra provincia'", async () => {
    const find = vi.spyOn(transferRuleRepository, "findByCanton").mockImplementation((async (c: string) => (c === "Otra provincia" ? { extraHours: 30 } : null)) as never);
    expect(await logisticsService.transferHoursFor("Cuenca", "OTRA_PROVINCIA")).toBe(30);
    expect(find).toHaveBeenCalledWith("Otra provincia");
  });

  it("el bloqueo suma traslado y horas de desmontaje configuradas", async () => {
    vi.spyOn(transferRuleRepository, "findByCanton").mockResolvedValue({ extraHours: 2 } as never);
    vi.spyOn(settingRepository, "getAll").mockResolvedValue(settings({ teardownHours: "3" }));
    const b = await logisticsService.blockFor({ setupDate: parseLocal("2026-07-10T14:00"), eventDate: parseLocal("2026-07-10T20:00"), eventEndDate: parseLocal("2026-07-11T01:00"), canton: "Pasaje", locationType: "CANTON_EL_ORO" });
    expect(b.transferHours).toBe(2);
    expect(toLocalInput(b.start)).toBe("2026-07-10T12:00");
    expect(toLocalInput(b.end)).toBe("2026-07-11T06:00");
  });
});

describe("notificationService", () => {
  it("envía la alerta a cada número configurado", async () => {
    const send = vi.spyOn(whatsappService, "sendText").mockResolvedValue({ delivered: true, simulated: false });
    await notificationService.notifyTeam(settings({ notificationNumbers: "+593990000001\n+593990000002" }), "Lead calificado");
    expect(send.mock.calls.map((c) => c[0])).toEqual(["+593990000001", "+593990000002"]);
  });
});

const agentRequest = (o: object = {}) =>
  ({
    id: "r1",
    ticket: "PG-2607-AAAA",
    status: "NUEVO",
    aiActive: true,
    eventType: "BODA",
    setupDate: parseLocal("2026-07-10T14:00"),
    eventDate: parseLocal("2026-07-10T20:00"),
    locationType: "MACHALA",
    canton: "Machala",
    province: "El Oro",
    audience: null,
    description: "",
    client: { name: "Ana Ruiz", whatsapp: "+593991234567", email: "ana@example.com" },
    items: [],
    appointments: [],
    messages: [],
    ...o,
  }) as never;

describe("agentService (sin API de Claude: respuesta de respaldo)", () => {
  beforeEach(() => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "");
    vi.spyOn(settingRepository, "getAll").mockResolvedValue(settings({ aiEnabled: "true" }));
    vi.spyOn(appointmentRepository, "busyFrom").mockResolvedValue([]);
  });

  it("en el primer contacto propone horarios, guarda el mensaje y avanza a IA Respondido", async () => {
    vi.spyOn(requestRepository, "findForAgent").mockResolvedValue(agentRequest());
    vi.spyOn(whatsappService, "sendText").mockResolvedValue({ delivered: false, simulated: true });
    const create = vi.spyOn(messageRepository, "create").mockResolvedValue({} as never);
    const update = vi.spyOn(requestRepository, "update").mockResolvedValue({} as never);
    vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);

    const res = await agentService.respond("r1", true);
    expect(res?.simulated).toBe(true);
    expect(res?.reply).toContain("¡Hola Ana!");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ requestId: "r1", role: "AGENT" }));
    expect(update).toHaveBeenCalledWith("r1", { status: "IA_RESPONDIDO" });
  });

  it("no responde si un asesor humano tomó la conversación", async () => {
    vi.spyOn(requestRepository, "findForAgent").mockResolvedValue(agentRequest({ aiActive: false }));
    const send = vi.spyOn(whatsappService, "sendText");
    expect(await agentService.respond("r1")).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });
});

describe("leadAutomationService", () => {
  it("dispara el webhook externo, registra el resultado y activa al agente", async () => {
    vi.spyOn(settingRepository, "getAll").mockResolvedValue(settings({ leadWebhookUrl: "https://hooks.example.com/lead" }));
    vi.spyOn(requestRepository, "findWithRequestedAssets").mockResolvedValue({ id: "r1", ticket: "PG-1", client: { name: "Ana", whatsapp: "+593991234567" } } as never);
    const log = vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);
    const respond = vi.spyOn(agentService, "respond").mockResolvedValue(null);
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));

    await leadAutomationService.process("r1", fetchImpl);
    expect(fetchImpl.mock.calls[0][0]).toBe("https://hooks.example.com/lead");
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body).event).toBe("lead.created");
    expect(log).toHaveBeenCalledWith("r1", "WEBHOOK", "Webhook externo disparado (202)");
    expect(respond).toHaveBeenCalledWith("r1", true);
  });

  it("un webhook caído no detiene el flujo", async () => {
    vi.spyOn(settingRepository, "getAll").mockResolvedValue(settings({ leadWebhookUrl: "https://caido.example.com" }));
    vi.spyOn(requestRepository, "findWithRequestedAssets").mockResolvedValue({ id: "r1", ticket: "PG-1", client: { name: "Ana", whatsapp: "+593991234567" } } as never);
    const log = vi.spyOn(activityRepository, "log").mockResolvedValue({} as never);
    const respond = vi.spyOn(agentService, "respond").mockResolvedValue(null);
    await leadAutomationService.process("r1", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));
    expect(log.mock.calls[0][2]).toMatch(/Webhook externo falló: Error: ECONNREFUSED/);
    expect(respond).toHaveBeenCalled();
  });
});
