import { describe, expect, it } from "vitest";
import { buildContext, buildSystem, fallbackReply, requestSummary, toChatMessages, type AgentRequestView } from "@/models/domain/agent-prompt";
import { SETTING_DEFAULTS } from "@/models/domain/settings";
import { parseLocal } from "@/lib/dates";

const request: AgentRequestView = {
  id: "r1",
  ticket: "PG-2607-CCCC",
  status: "NUEVO",
  aiActive: true,
  eventType: "BODA",
  setupDate: parseLocal("2026-07-10T14:00"),
  eventDate: parseLocal("2026-07-10T20:00"),
  locationType: "MACHALA",
  canton: "Machala",
  province: "El Oro",
  audience: 250,
  description: "",
  client: { name: "María Pérez", whatsapp: "+593991234567", email: "maria@example.com" },
  items: [{ quantity: 2, note: "con trípode", asset: { name: "Line array", unit: "caja", category: "AUDIO" } }],
  appointments: [],
  messages: [],
};
const slots = [{ start: parseLocal("2026-07-02T10:00") }, { start: parseLocal("2026-07-02T11:00") }, { start: parseLocal("2026-07-02T15:00") }, { start: parseLocal("2026-07-03T09:00") }];

describe("contexto del agente IA", () => {
  it("resume la solicitud con equipos y aforo", () => {
    const s = requestSummary(request);
    expect(s).toContain("Ticket: PG-2607-CCCC");
    expect(s).toContain("Tipo de evento: Boda");
    expect(s).toContain("- Line array: 2 caja (Sonido) — con trípode");
    expect(s).toContain("Aforo aproximado: 250 personas");
    expect(s).toContain("Descripción del cliente: (vacío)");
  });

  it("incluye las preguntas de calificación y enlaces en el prompt del sistema", () => {
    const sys = buildSystem({ ...SETTING_DEFAULTS, aiQualificationQuestions: "¿Aforo?\n¿Horario?", catalogLinks: "https://pg.ec/catalogo" } as never);
    expect(sys).toContain("- ¿Aforo?\n- ¿Horario?");
    expect(sys).toContain("https://pg.ec/catalogo");
  });

  it("ofrece horarios si no hay cita, o informa la cita agendada", () => {
    expect(buildContext(request, slots)).toContain("- 2026-07-02T10:00");
    const booked = buildContext({ ...request, appointments: [{ start: slots[0].start, mode: "VIRTUAL", status: "PROGRAMADA" }] }, slots);
    expect(booked).toContain("Reunión ya agendada");
    expect(booked).not.toContain("Horarios disponibles");
  });

  it("fusiona turnos consecutivos, omite SYSTEM y etiqueta mensajes del asesor", () => {
    const msgs = toChatMessages(
      {
        ...request,
        messages: [
          { role: "AI", content: "Hola" },
          { role: "CLIENT", content: "Hola" },
          { role: "CLIENT", content: "¿precio?" },
          { role: "SYSTEM", content: "interno" },
          { role: "HUMAN", content: "Te llamo" },
        ],
      },
      "CTX",
    );
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant"]);
    expect(msgs[0].content).toContain("CTX");
    expect(msgs[2].content).toBe("Hola\n\n¿precio?");
    expect(msgs[3].content).toBe("[Mensaje del asesor humano] Te llamo");
    expect(msgs.some((m) => m.content.includes("interno"))).toBe(false);
  });

  it("la respuesta de respaldo propone hasta 3 horarios en el primer contacto", () => {
    const first = fallbackReply(request, slots, true);
    expect(first).toContain("¡Hola María!");
    expect(first).toContain(request.ticket);
    expect(first.match(/•/g)).toHaveLength(3);
    expect(fallbackReply(request, slots, false)).toMatch(/^Gracias, María/);
  });
});
