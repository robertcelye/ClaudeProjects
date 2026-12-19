import { describe, expect, it } from "vitest";
import { fieldErrors, makeLeadSchema, newTicket, resolveLocation, TICKET_PATTERN, type LeadInput } from "@/models/domain/lead";
import { parseLocal } from "@/lib/dates";

const NOW = parseLocal("2026-06-01T09:00");
const schema = makeLeadSchema(() => NOW);

const valid: LeadInput = {
  eventType: "BODA",
  setupDate: "2026-07-10T14:00",
  eventDate: "2026-07-10T20:00",
  locationType: "MACHALA",
  items: [{ assetId: "asset-1", quantity: 2 }],
  name: "María Pérez",
  email: "maria@example.com",
  whatsapp: "0991234567",
};

describe("esquema de solicitud (lead)", () => {
  it("acepta una solicitud válida y normaliza el WhatsApp a E.164", () => {
    const r = schema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.whatsapp).toBe("+593991234567");
      expect(r.data.items[0].note).toBe("");
      expect(r.data.description).toBe("");
    }
  });

  it("rechaza un montaje posterior al inicio del evento", () => {
    const r = schema.safeParse({ ...valid, setupDate: "2026-07-11T08:00" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error.issues).setupDate).toMatch(/antes del inicio/);
  });

  it("rechaza fechas de evento pasadas", () => {
    const r = schema.safeParse({ ...valid, setupDate: "2026-05-01T08:00", eventDate: "2026-05-01T10:00" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error.issues).eventDate).toBe("La fecha del evento ya pasó");
  });

  it("exige cantón para otros cantones de El Oro y provincia para fuera de El Oro", () => {
    const canton = schema.safeParse({ ...valid, locationType: "CANTON_EL_ORO" });
    const province = schema.safeParse({ ...valid, locationType: "OTRA_PROVINCIA" });
    expect(!canton.success && fieldErrors(canton.error.issues).canton).toBe("Selecciona el cantón");
    expect(!province.success && fieldErrors(province.error.issues).province).toBe("Indica la provincia");
  });

  it("rechaza WhatsApp no ecuatoriano, correo inválido y nombre corto", () => {
    const r = schema.safeParse({ ...valid, whatsapp: "+1 555 123 4567", email: "no-es-correo", name: "Al" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error.issues);
      expect(Object.keys(e)).toEqual(expect.arrayContaining(["whatsapp", "email", "name"]));
    }
  });

  it("rechaza tipos de evento desconocidos", () => {
    expect(schema.safeParse({ ...valid, eventType: "FIESTA_ESPACIAL" }).success).toBe(false);
  });
});

describe("ticket", () => {
  it("tiene el formato PG-AAMM-XXXX sin caracteres ambiguos", () => {
    const t = newTicket(new Date("2026-12-05T12:00:00Z"), () => new Uint8Array([0, 8, 14, 31]));
    expect(t).toBe("PG-2612-AJQ9");
    expect(TICKET_PATTERN.test(t)).toBe(true);
  });

  it("genera tickets aleatorios válidos", () => {
    for (let i = 0; i < 50; i++) expect(newTicket()).toMatch(TICKET_PATTERN);
  });
});

describe("resolveLocation", () => {
  it("Machala fija cantón y provincia", () => {
    expect(resolveLocation({ locationType: "MACHALA", canton: "x", province: "y" })).toEqual({ canton: "Machala", province: "El Oro" });
  });
  it("otro cantón de El Oro conserva el cantón", () => {
    expect(resolveLocation({ locationType: "CANTON_EL_ORO", canton: "Pasaje", province: "" })).toEqual({ canton: "Pasaje", province: "El Oro" });
  });
  it("otra provincia usa la provincia como cantón si no se indicó ciudad", () => {
    expect(resolveLocation({ locationType: "OTRA_PROVINCIA", canton: "", province: "Guayas" })).toEqual({ canton: "Guayas", province: "Guayas" });
  });
});

describe("fieldErrors", () => {
  it("se queda con el primer mensaje por campo y usa 'form' para errores globales", () => {
    expect(
      fieldErrors([
        { path: ["name"], message: "primero" },
        { path: ["name"], message: "segundo" },
        { path: [], message: "global" },
      ]),
    ).toEqual({ name: "primero", form: "global" });
  });
});
