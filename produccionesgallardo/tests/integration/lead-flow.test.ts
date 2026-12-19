import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { leadController } from "@/controllers/public/lead.controller";
import { catalogController } from "@/controllers/public/catalog.controller";
import { makeLeadSchema, TICKET_PATTERN } from "@/models/domain/lead";
import { requestRepository } from "@/models/repositories/request.repository";
import { parseLocal } from "@/lib/dates";
import { createAsset } from "./factories";

const schema = makeLeadSchema(() => parseLocal("2026-06-01T09:00"));
const lead = (assetIds: string[], o: object = {}) => ({
  eventType: "CORPORATIVO",
  setupDate: "2026-07-10T08:00",
  eventDate: "2026-07-10T19:00",
  locationType: "MACHALA",
  items: assetIds.map((assetId) => ({ assetId, quantity: 2 })),
  name: "Paula Torres",
  email: "paula@example.com",
  whatsapp: "0991112233",
  ...o,
});

describe("flujo público: formulario → solicitud → confirmación", () => {
  it("persiste cliente, solicitud, ítems públicos y actividad inicial", async () => {
    const visible = await createAsset();
    const hidden = await createAsset({ name: "Consola interna", publicVisible: false });

    const res = await leadController.submit(lead([visible.id, hidden.id]), schema);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.ticket).toMatch(TICKET_PATTERN);

    const saved = await prisma.request.findUniqueOrThrow({ where: { id: res.requestId }, include: { client: true, items: true, activities: true } });
    expect(saved).toMatchObject({ status: "NUEVO", canton: "Machala", province: "El Oro", aiActive: true });
    expect(saved.client.whatsapp).toBe("+593991112233");
    expect(saved.items.map((i) => i.assetId)).toEqual([visible.id]);
    expect(saved.activities.map((a) => a.type)).toEqual(["WEBHOOK"]);

    const confirmation = await leadController.confirmation(res.ticket);
    expect(confirmation?.firstName).toBe("Paula");
    expect(confirmation?.whatsappHref).toContain(encodeURIComponent(res.ticket));
  });

  it("un cliente recurrente se reutiliza por su WhatsApp y se actualizan sus datos", async () => {
    await leadController.submit(lead([]), schema);
    await leadController.submit(lead([], { name: "Paula Torres Vera", email: "nuevo@example.com" }), schema);
    const clients = await prisma.client.findMany({ include: { requests: true } });
    expect(clients).toHaveLength(1);
    expect(clients[0]).toMatchObject({ name: "Paula Torres Vera", email: "nuevo@example.com" });
    expect(clients[0].requests).toHaveLength(2);
  });

  it("reintenta con otro ticket si el generado ya existe", async () => {
    const first = await leadController.submit(lead([]), schema);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const client = await prisma.client.findFirstOrThrow();
    const again = await requestRepository.create(
      { ticket: first.ticket, clientId: client.id, eventType: "BODA", setupDate: new Date(), eventDate: new Date(), locationType: "MACHALA", canton: "Machala", province: "El Oro", audience: null, description: "", items: [] },
      () => "PG-2607-ZZZZ",
    );
    expect(again.ticket).toBe("PG-2607-ZZZZ");
  });

  it("la confirmación de un ticket inexistente es null", async () => {
    expect(await leadController.confirmation("PG-0000-XXXX")).toBeNull();
  });

  it("el catálogo solo expone equipos activos y públicos", async () => {
    const pub = await createAsset({ name: "Pantalla P3.9" });
    await createAsset({ name: "Interno", publicVisible: false });
    const vm = await catalogController.index("VIDEO_LED");
    expect(vm.assets.map((a) => a.name)).toEqual(["Pantalla P3.9"]);
    expect(vm.initialCategory).toBe("VIDEO_LED");
    expect((await catalogController.index("NO_EXISTE")).initialCategory).toBe("TODOS");
    expect(await catalogController.specSheet(pub.id)).not.toBeNull();
  });
});
