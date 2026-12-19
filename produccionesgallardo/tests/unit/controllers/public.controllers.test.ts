import { afterEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import { leadController } from "@/controllers/public/lead.controller";
import { whatsappWebhookController } from "@/controllers/webhook/whatsapp.controller";
import { makeLeadSchema, TICKET_PATTERN } from "@/models/domain/lead";
import { assetRepository } from "@/models/repositories/asset.repository";
import { clientRepository } from "@/models/repositories/client.repository";
import { requestRepository } from "@/models/repositories/request.repository";
import { messageRepository } from "@/models/repositories/message.repository";
import { parseLocal } from "@/lib/dates";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("leadController.submit", () => {
  const schema = makeLeadSchema(() => parseLocal("2026-06-01T09:00"));
  const input = {
    eventType: "CONCIERTO",
    setupDate: "2026-07-10T08:00",
    eventDate: "2026-07-10T20:00",
    locationType: "CANTON_EL_ORO",
    canton: "Pasaje",
    items: [
      { assetId: "publico", quantity: 2 },
      { assetId: "oculto", quantity: 1 },
    ],
    name: "Carlos Mena",
    email: "carlos@example.com",
    whatsapp: "0987654321",
  };

  it("devuelve errores por campo sin escribir en la base de datos", async () => {
    const upsert = vi.spyOn(clientRepository, "upsertByWhatsapp");
    const res = await leadController.submit({ ...input, email: "malo" }, schema);
    expect(res).toEqual({ ok: false, errors: { email: "Correo inválido" } });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("registra cliente y solicitud con ticket, descartando equipos no públicos", async () => {
    vi.spyOn(assetRepository, "publicIds").mockResolvedValue(new Set(["publico"]));
    const upsert = vi.spyOn(clientRepository, "upsertByWhatsapp").mockResolvedValue({ id: "c1" } as never);
    const create = vi.spyOn(requestRepository, "create").mockImplementation(async (data) => ({ id: "r1", ticket: data.ticket }) as never);

    const res = await leadController.submit(input, schema);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.ticket).toMatch(TICKET_PATTERN);
    expect(upsert).toHaveBeenCalledWith({ name: "Carlos Mena", email: "carlos@example.com", whatsapp: "+593987654321" });
    const data = create.mock.calls[0][0];
    expect(data).toMatchObject({ clientId: "c1", canton: "Pasaje", province: "El Oro", eventDate: parseLocal("2026-07-10T20:00") });
    expect(data.items).toEqual([{ assetId: "publico", quantity: 2, note: "" }]);
  });
});

describe("whatsappWebhookController", () => {
  it("verifica la suscripción de Meta solo con el token correcto", () => {
    const params = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "tok", "hub.challenge": "42" });
    expect(whatsappWebhookController.verify(params, "tok")).toEqual({ status: 200, body: "42" });
    expect(whatsappWebhookController.verify(params, "otro")).toEqual({ status: 403, body: "Forbidden" });
    expect(whatsappWebhookController.verify(params, undefined).status).toBe(403);
  });

  const payload = JSON.stringify({
    entry: [{ changes: [{ value: { messages: [{ from: "593991234567", id: "m1", type: "text", text: { body: "Hola, ¿precio?" } }, { from: "593900000000", id: "m2", type: "text", text: { body: "spam" } }] } }] }],
  });

  it("rechaza firmas inválidas cuando hay secreto configurado", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "s3cr3t");
    expect((await whatsappWebhookController.receive(payload, "sha256=deadbeef")).status).toBe(401);
    const good = "sha256=" + crypto.createHmac("sha256", "s3cr3t").update(payload).digest("hex");
    vi.spyOn(clientRepository, "findByWhatsapp").mockResolvedValue(null);
    expect((await whatsappWebhookController.receive(payload, good)).status).toBe(200);
  });

  it("guarda mensajes de clientes conocidos y devuelve las solicitudes a responder", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "");
    vi.spyOn(clientRepository, "findByWhatsapp").mockImplementation(((wa: string) => Promise.resolve(wa === "+593991234567" ? { id: "c1" } : null)) as never);
    vi.spyOn(requestRepository, "latestOpenForClient").mockResolvedValue({ id: "r1", aiActive: true } as never);
    const create = vi.spyOn(messageRepository, "create").mockResolvedValue({} as never);

    const res = await whatsappWebhookController.receive(payload, null);
    expect(res).toEqual({ status: 200, body: JSON.stringify({ ok: true }), toReply: ["r1"] });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({ requestId: "r1", role: "CLIENT", content: "Hola, ¿precio?", delivered: true });
  });

  it("responde 400 ante JSON inválido", async () => {
    vi.stubEnv("WHATSAPP_APP_SECRET", "");
    expect((await whatsappWebhookController.receive("{no-json", null)).status).toBe(400);
  });
});
