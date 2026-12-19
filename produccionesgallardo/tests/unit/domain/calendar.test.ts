import { describe, expect, it } from "vitest";
import { appointmentEvents, confirmedEventBlocks, weekendRange } from "@/models/domain/calendar";
import { parseLocal, toLocalInput } from "@/lib/dates";

describe("weekendRange", () => {
  it.each([
    ["2026-12-16T12:00", "2026-12-18T00:00"], // miércoles → viernes próximo
    ["2026-12-18T09:00", "2026-12-18T00:00"], // viernes → hoy
    ["2026-12-19T22:00", "2026-12-18T00:00"], // sábado → viernes anterior
    ["2026-12-20T08:00", "2026-12-18T00:00"], // domingo → viernes anterior
  ])("%s → desde %s, 3 días", (now, from) => {
    const r = weekendRange(parseLocal(now));
    expect(toLocalInput(r.from)).toBe(from);
    expect(r.to.getTime() - r.from.getTime()).toBe(3 * 86_400_000);
  });
});

describe("appointmentEvents", () => {
  it("convierte citas en eventos azules con enlace a la solicitud", () => {
    const [ev] = appointmentEvents([
      { id: "c1", requestId: "r1", start: parseLocal("2026-07-01T10:00"), end: parseLocal("2026-07-01T10:45"), mode: "VIRTUAL", status: "REALIZADA", location: "Meet", notes: "", request: { ticket: "PG-2607-AAAA", client: { name: "Ana" } } },
    ]);
    expect(ev).toMatchObject({ id: "a-c1", kind: "cita", title: "Ana", start: "2026-07-01T10:00", href: "/admin/solicitudes/r1" });
    expect(ev.subtitle).toContain("Reunión virtual");
    expect(ev.detail).toBe("Meet\nEstado: realizada");
  });
});

describe("confirmedEventBlocks", () => {
  const row = {
    id: "r1",
    ticket: "PG-2607-BBBB",
    canton: "Pasaje",
    eventDate: parseLocal("2026-07-10T20:00"),
    eventEndDate: parseLocal("2026-07-11T02:00"),
    blockStart: parseLocal("2026-07-10T08:00"),
    blockEnd: parseLocal("2026-07-11T08:00"),
    client: { name: "Luis" },
    items: [{ quantity: 2, asset: { name: "Tarima", unit: "m²", category: "ESTRUCTURAS" } }],
    quoteItems: [{ quantity: 8, asset: { name: "Line array", unit: "caja", category: "AUDIO" } }],
  };

  it("divide el bloqueo en montaje, evento y desmontaje usando el presupuesto", () => {
    const evs = confirmedEventBlocks([row]);
    expect(evs.map((e) => [e.kind, e.start, e.end])).toEqual([
      ["montaje", "2026-07-10T08:00", "2026-07-10T20:00"],
      ["evento", "2026-07-10T20:00", "2026-07-11T02:00"],
      ["desmontaje", "2026-07-11T02:00", "2026-07-11T08:00"],
    ]);
    expect(evs[0].categories).toEqual(["AUDIO"]);
    expect(evs[0].detail).toBe("• Line array: 8 caja");
  });

  it("omite solicitudes sin bloqueo y segmentos de duración cero", () => {
    expect(confirmedEventBlocks([{ ...row, blockStart: null }])).toEqual([]);
    const evs = confirmedEventBlocks([{ ...row, blockStart: row.eventDate, quoteItems: [] }]);
    expect(evs.map((e) => e.kind)).toEqual(["evento", "desmontaje"]);
    expect(evs[0].categories).toEqual(["ESTRUCTURAS"]);
  });
});
