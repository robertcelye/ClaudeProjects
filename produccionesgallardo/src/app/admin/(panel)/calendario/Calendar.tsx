"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarRange, ChevronLeft, ChevronRight, Clock, Filter, X } from "lucide-react";

export interface CalEvent {
  id: string;
  title: string;
  subtitle: string;
  start: string; // "YYYY-MM-DDTHH:MM" hora de Ecuador
  end: string;
  kind: "cita" | "montaje" | "evento" | "desmontaje";
  categories: string[];
  detail: string;
  href: string;
}

// Las fechas se manejan como "UTC ficticio" = hora local de Ecuador, para no depender de la zona del navegador.
const D = (s: string) => new Date(`${s.length === 10 ? `${s}T00:00` : s}:00Z`);
const key = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const startOfWeek = (d: Date) => addDays(d, -((d.getUTCDay() + 6) % 7)); // lunes
const hhmm = (d: Date) => d.toISOString().slice(11, 16);

const KIND: Record<CalEvent["kind"], { label: string; cls: string; bar: string; badge: string }> = {
  cita: { label: "Cita de negociación", cls: "border-l-blue-600 bg-blue-50 text-blue-900 hover:bg-blue-100", bar: "bg-blue-600", badge: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  montaje: { label: "Montaje / traslado", cls: "border-l-orange-500 bg-orange-50 text-orange-900 hover:bg-orange-100", bar: "bg-orange-500", badge: "bg-orange-50 text-orange-700 ring-orange-600/20" },
  evento: { label: "Evento confirmado", cls: "border-l-red-600 bg-red-50 text-red-900 hover:bg-red-100", bar: "bg-red-600", badge: "bg-red-50 text-red-700 ring-red-600/20" },
  desmontaje: { label: "Desmontaje / retorno", cls: "border-l-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100", bar: "bg-amber-400", badge: "bg-amber-50 text-amber-800 ring-amber-600/20" },
};

const FILTERS = [
  { key: "TODOS", label: "Todo" },
  { key: "BANDA", label: "Solo Banda" },
  { key: "ESTRUCTURAS", label: "Solo Tarimas" },
  { key: "AUDIO", label: "Solo Audio" },
  { key: "VIDEO_LED", label: "Solo Pantallas LED" },
];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const WD = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const HOUR_PX = 36;

export function Calendar({ events, today }: { events: CalEvent[]; today: string }) {
  const [view, setView] = useState<"mes" | "semana" | "dia">("mes");
  const [cursor, setCursor] = useState(D(today));
  const [filter, setFilter] = useState("TODOS");
  const [selected, setSelected] = useState<CalEvent | null>(null);

  const visible = useMemo(
    () => (filter === "TODOS" ? events : events.filter((e) => e.kind !== "cita" && e.categories.includes(filter))),
    [events, filter],
  );
  const onDay = (day: Date) => {
    const s = day.getTime();
    const e = s + 86_400_000;
    return visible.filter((ev) => D(ev.start).getTime() < e && D(ev.end).getTime() > s);
  };

  const move = (dir: number) => {
    if (view === "mes") setCursor(new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + dir, 1)));
    else setCursor(addDays(cursor, dir * (view === "semana" ? 7 : 1)));
  };

  const title =
    view === "mes"
      ? `${MONTHS[cursor.getUTCMonth()]} ${cursor.getUTCFullYear()}`
      : view === "semana"
        ? `Semana del ${startOfWeek(cursor).getUTCDate()} de ${MONTHS[startOfWeek(cursor).getUTCMonth()]}`
        : `${WD[(cursor.getUTCDay() + 6) % 7]} ${cursor.getUTCDate()} de ${MONTHS[cursor.getUTCMonth()]}`;

  const chip = (ev: CalEvent, compact = false) => (
    <button
      key={ev.id}
      onClick={() => setSelected(ev)}
      title={`${KIND[ev.kind].label}: ${ev.title}`}
      className={`block w-full truncate rounded border-l-[3px] px-1.5 py-0.5 text-left text-[11px] font-medium transition ${KIND[ev.kind].cls}`}
    >
      {!compact && ev.kind === "cita" && `${hhmm(D(ev.start))} `}
      {ev.title}
    </button>
  );

  const timeGrid = (days: Date[]) => (
    <div className="overflow-x-auto">
      <div className="grid min-w-[700px]" style={{ gridTemplateColumns: `50px repeat(${days.length}, minmax(0, 1fr))` }}>
        <div />
        {days.map((d) => (
          <div key={key(d)} className={`border-b border-slate-200 p-2 text-center text-xs font-semibold ${key(d) === today ? "text-amber-600" : "text-slate-600"}`}>
            {WD[(d.getUTCDay() + 6) % 7]} {d.getUTCDate()}
          </div>
        ))}
        <div className="relative" style={{ height: 24 * HOUR_PX }}>
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="absolute right-1 text-[10px] text-slate-400" style={{ top: h * HOUR_PX - 6 }}>{h > 0 && `${String(h).padStart(2, "0")}:00`}</div>
          ))}
        </div>
        {days.map((d) => {
          const s = d.getTime();
          const evs = onDay(d);
          return (
            <div key={key(d)} className="relative border-l border-slate-100" style={{ height: 24 * HOUR_PX }}>
              {Array.from({ length: 24 }, (_, h) => (
                <div key={h} className="absolute inset-x-0 border-t border-slate-100" style={{ top: h * HOUR_PX }} />
              ))}
              {evs.map((ev, i) => {
                const top = Math.max(0, (D(ev.start).getTime() - s) / 3_600_000);
                const bottom = Math.min(24, (D(ev.end).getTime() - s) / 3_600_000);
                const cols = Math.min(evs.length, 3);
                return (
                  <button
                    key={ev.id}
                    onClick={() => setSelected(ev)}
                    className={`absolute overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight ring-1 ring-white transition ${KIND[ev.kind].cls}`}
                    style={{ top: top * HOUR_PX, height: Math.max(18, (bottom - top) * HOUR_PX - 2), left: `${((i % cols) / cols) * 100}%`, width: `${100 / cols}%` }}
                  >
                    <strong className="block truncate">{ev.title}</strong>
                    <span className="block truncate opacity-90">{ev.subtitle}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );

  let body: React.ReactNode;
  if (view === "mes") {
    const first = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), 1));
    const gridStart = startOfWeek(first);
    const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
    body = (
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        {WD.map((w) => (
          <div key={w} className="bg-slate-50 px-2 py-2.5 text-center text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{w}</div>
        ))}
        {days.map((d) => {
          const evs = onDay(d);
          const inMonth = d.getUTCMonth() === cursor.getUTCMonth();
          return (
            <div key={key(d)} className={`min-h-24 space-y-0.5 p-1.5 sm:min-h-28 ${inMonth ? "bg-white" : "bg-slate-50/80 [&>*]:opacity-50"}`}>
              <button
                onClick={() => {
                  setCursor(d);
                  setView("dia");
                }}
                className={`mb-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${key(d) === today ? "bg-amber-500 text-white hover:bg-amber-600" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {d.getUTCDate()}
              </button>
              {evs.slice(0, 3).map((ev) => chip(ev, true))}
              {evs.length > 3 && (
                <button onClick={() => { setCursor(d); setView("dia"); }} className="text-[11px] font-semibold text-slate-500 hover:text-slate-800">
                  +{evs.length - 3} más
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  } else if (view === "semana") {
    const ws = startOfWeek(cursor);
    body = timeGrid(Array.from({ length: 7 }, (_, i) => addDays(ws, i)));
  } else {
    body = timeGrid([cursor]);
  }

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-slate-300 bg-white shadow-sm">
          <button onClick={() => move(-1)} className="px-2.5 py-2 text-slate-600 hover:bg-slate-50" aria-label="Anterior"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setCursor(D(today))} className="border-x border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Hoy</button>
          <button onClick={() => move(1)} className="px-2.5 py-2 text-slate-600 hover:bg-slate-50" aria-label="Siguiente"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold capitalize text-slate-900"><CalendarRange className="h-5 w-5 text-slate-400" />{title}</h2>
        <div className="ml-auto flex rounded-lg bg-slate-100 p-1 text-sm">
          {(["mes", "semana", "dia"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 font-semibold capitalize transition ${view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {v === "dia" ? "Día" : v}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Filter className="h-3.5 w-3.5" /> Disponibilidad:</span>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${filter === f.key ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300"}`}
          >
            {f.label}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap gap-3 text-xs text-slate-500">
          {(Object.keys(KIND) as CalEvent["kind"][]).map((k) => (
            <span key={k} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${KIND[k].bar}`} />{KIND[k].label}</span>
          ))}
        </div>
      </div>
      {body}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="relative w-full max-w-md animate-rise rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Cerrar"><X className="h-4 w-4" /></button>
            <span className={`chip ring-1 ring-inset ${KIND[selected.kind].badge}`}><span className={`h-1.5 w-1.5 rounded-full ${KIND[selected.kind].bar}`} />{KIND[selected.kind].label}</span>
            <h3 className="mt-3 font-display text-xl font-bold text-slate-900">{selected.title}</h3>
            <p className="text-sm text-slate-500">{selected.subtitle}</p>
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700">
              <Clock className="h-4 w-4 text-slate-400" />
              {selected.start.replace("T", " ")} <ArrowRight className="h-3.5 w-3.5 text-slate-400" /> {selected.end.replace("T", " ")}
            </p>
            {selected.detail && <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-slate-600">{selected.detail}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setSelected(null)} className="btn-ghost">Cerrar</button>
              <Link href={selected.href} className="btn-dark">Ver expediente <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
