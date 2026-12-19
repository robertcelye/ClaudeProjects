// Calendario maestro: transforma citas y eventos confirmados en bloques visibles (núcleo puro).
import { addDays, dayKey, parseLocal, toLocalInput, weekday } from "@/lib/dates";
import { DEFAULT_EVENT_HOURS } from "./availability";

export type CalEventKind = "cita" | "montaje" | "evento" | "desmontaje";

export interface CalEvent {
  id: string;
  title: string;
  subtitle: string;
  start: string; // "YYYY-MM-DDTHH:MM" hora de Ecuador
  end: string;
  kind: CalEventKind;
  categories: string[];
  detail: string;
  href: string;
}

interface AppointmentRow {
  id: string;
  requestId: string;
  start: Date;
  end: Date;
  mode: string;
  status: string;
  location: string;
  notes: string;
  request: { ticket: string; client: { name: string } };
}

interface ItemRow {
  quantity: number;
  asset: { name: string; unit: string; category: string };
}

interface ConfirmedRow {
  id: string;
  ticket: string;
  canton: string;
  eventDate: Date;
  eventEndDate: Date | null;
  blockStart: Date | null;
  blockEnd: Date | null;
  client: { name: string };
  items: ItemRow[];
  quoteItems: ItemRow[];
}

export function appointmentEvents(rows: AppointmentRow[]): CalEvent[] {
  return rows.map((a) => ({
    id: `a-${a.id}`,
    title: a.request.client.name,
    subtitle: `${a.mode === "VIRTUAL" ? "Reunión virtual" : "Reunión presencial"} · ${a.request.ticket}`,
    start: toLocalInput(a.start),
    end: toLocalInput(a.end),
    kind: "cita",
    categories: [],
    detail: [a.location, a.notes, a.status === "REALIZADA" ? "Estado: realizada" : ""].filter(Boolean).join("\n"),
    href: `/admin/solicitudes/${a.requestId}`,
  }));
}

/** Cada evento confirmado se divide en montaje (incl. traslado), evento y desmontaje (incl. retorno). */
export function confirmedEventBlocks(rows: ConfirmedRow[]): CalEvent[] {
  const out: CalEvent[] = [];
  for (const r of rows) {
    if (!r.blockStart || !r.blockEnd) continue;
    const items = r.quoteItems.length ? r.quoteItems : r.items;
    const categories = [...new Set(items.map((i) => i.asset.category))];
    const detail = items.map((i) => `• ${i.asset.name}: ${i.quantity} ${i.asset.unit}`).join("\n");
    const eventEnd = r.eventEndDate ?? new Date(r.eventDate.getTime() + DEFAULT_EVENT_HOURS * 3_600_000);
    const base = { categories, detail, href: `/admin/solicitudes/${r.id}`, subtitle: `${r.canton} · ${r.ticket}` };
    const segs: [CalEventKind, Date, Date, string][] = [
      ["montaje", r.blockStart, r.eventDate, `Montaje: ${r.client.name}`],
      ["evento", r.eventDate, eventEnd, r.client.name],
      ["desmontaje", eventEnd, r.blockEnd, `Desmontaje: ${r.client.name}`],
    ];
    for (const [kind, s, e, title] of segs) {
      if (e > s) out.push({ ...base, id: `${kind}-${r.id}`, kind, title, start: toLocalInput(s), end: toLocalInput(e) });
    }
  }
  return out;
}

/** Viernes 00:00 → lunes 00:00 del fin de semana en curso o del próximo. */
export function weekendRange(now: Date) {
  const today = parseLocal(dayKey(now));
  const wd = weekday(today); // 0 dom … 6 sáb
  const toFriday = wd === 0 ? -2 : wd === 6 ? -1 : 5 - wd;
  const fri = addDays(today, toFriday);
  return { from: fri, to: addDays(fri, 3) };
}
