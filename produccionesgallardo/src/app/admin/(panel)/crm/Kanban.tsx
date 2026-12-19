"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Bot, CalendarClock, CalendarDays, CircleAlert, CircleCheck, GripVertical, MapPin, Package, Search } from "lucide-react";
import { PIPELINE, pipelineColumn } from "@/lib/constants";
import { StatusBadge } from "@/components/admin";
import { changeStatus } from "../actions";

export interface Card {
  id: string;
  ticket: string;
  client: string;
  eventType: string;
  eventDate: string;
  canton: string;
  status: string;
  quoteTotal: number | null;
  aiActive: boolean;
  nextAppointment: string | null;
  itemsCount: number;
}

const COL_DOT: Record<string, string> = {
  NUEVO: "bg-sky-500",
  IA_RESPONDIDO: "bg-indigo-500",
  CITA_AGENDADA: "bg-blue-500",
  COTIZACION_ENVIADA: "bg-amber-500",
  CONFIRMADO: "bg-emerald-500",
  CERRADO: "bg-slate-400",
};

export function Kanban({ initial }: { initial: Card[] }) {
  const [cards, setCards] = useState(initial);
  const [q, setQ] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; warn?: boolean } | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? cards.filter((c) => `${c.client} ${c.ticket} ${c.canton} ${c.eventType}`.toLowerCase().includes(s)) : cards;
  }, [cards, q]);

  function move(id: string, status: string) {
    const prev = cards;
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));
    startTransition(async () => {
      const res = await changeStatus(id, status);
      if (!res.ok) {
        setCards(prev);
        setToast({ text: res.message ?? "No se pudo mover", warn: true });
      } else if (res.message) setToast({ text: res.message, warn: true });
      else setToast({ text: status === "CONFIRMADO" ? "Confirmado: inventario bloqueado automáticamente" : "Estado actualizado" });
      setTimeout(() => setToast(null), 6000);
    });
  }

  function drop(column: string) {
    setOver(null);
    if (!dragId) return;
    const card = cards.find((c) => c.id === dragId);
    setDragId(null);
    if (!card || pipelineColumn(card.status) === column) return;
    if (column === "CERRADO") setClosing(card.id);
    else move(card.id, column);
  }

  const money = (n: number) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, ticket o cantón…" className="input pl-9" />
        </label>
        <p className="text-xs text-slate-500">Arrastra las tarjetas entre columnas. Al soltar en <strong>Confirmado</strong> se bloquea el inventario.</p>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {PIPELINE.map((col) => {
          const list = filtered.filter((c) => pipelineColumn(c.status) === col.key);
          return (
            <section
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col.key);
              }}
              onDragLeave={() => setOver((o) => (o === col.key ? null : o))}
              onDrop={() => drop(col.key)}
              className={`flex w-[280px] shrink-0 flex-col rounded-xl border transition ${over === col.key ? "border-amber-400 bg-amber-50/70 ring-4 ring-amber-400/15" : "border-slate-200/70 bg-slate-100/70"}`}
            >
              <header className="px-3 pt-3 pb-2">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><span className={`h-2 w-2 rounded-full ${COL_DOT[col.key] ?? "bg-slate-400"}`} />{col.label}</h2>
                  <span className="chip bg-white text-slate-600 ring-1 ring-slate-200 ring-inset">{list.length}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{col.hint}</p>
              </header>
              <div className="flex min-h-32 flex-1 flex-col gap-2 p-2">
                {list.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">Sin solicitudes</p>}
                {list.map((c) => (
                  <article
                    key={c.id}
                    draggable
                    onDragStart={() => setDragId(c.id)}
                    onDragEnd={() => setDragId(null)}
                    className={`group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgb(16_24_40/0.05)] transition active:cursor-grabbing ${dragId === c.id ? "rotate-1 opacity-40" : "hover:border-slate-300 hover:shadow-md"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/admin/solicitudes/${c.id}`} className="block truncate font-semibold text-slate-900 hover:text-amber-700">{c.client}</Link>
                        <p className="font-mono text-[11px] text-slate-400">{c.ticket}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {c.aiActive && <span title="Asistente IA activo" className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600"><Bot className="h-3.5 w-3.5" /></span>}
                        <GripVertical className="h-4 w-4 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                      </div>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" />{c.eventType} · {c.canton}</p>
                      <p className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-slate-400" />{c.eventDate}</p>
                      {c.nextAppointment && <p className="flex items-center gap-1.5 font-medium text-blue-700"><CalendarClock className="h-3.5 w-3.5" />Cita: {c.nextAppointment}</p>}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <span className="flex items-center gap-1 text-[11px] text-slate-400"><Package className="h-3.5 w-3.5" />{c.itemsCount} ítems</span>
                      {c.quoteTotal != null && <span className="font-display text-sm font-bold text-emerald-700">{money(c.quoteTotal)}</span>}
                    </div>
                    {col.key === "CERRADO" && <div className="mt-2"><StatusBadge status={c.status} /></div>}
                    {/* Alternativa accesible al arrastre */}
                    <select
                      aria-label="Mover a"
                      className="mt-2 w-full rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] text-slate-500 hover:border-slate-300"
                      value=""
                      onChange={(e) => (e.target.value === "CERRADO" ? setClosing(c.id) : move(c.id, e.target.value))}
                    >
                      <option value="">Mover a…</option>
                      {PIPELINE.filter((p) => p.key !== pipelineColumn(c.status)).map((p) => (
                        <option key={p.key} value={p.key}>{p.label}</option>
                      ))}
                    </select>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {closing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => setClosing(null)}>
          <div className="w-full max-w-sm animate-rise rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3 className="font-display text-lg font-bold">Cerrar solicitud</h3>
            <p className="mt-1 text-sm text-slate-500">¿El evento se ejecutó o la propuesta fue descartada?</p>
            <div className="mt-4 flex gap-2">
              <button className="btn-dark flex-1" onClick={() => { move(closing, "FINALIZADO"); setClosing(null); }}>Finalizado</button>
              <button className="btn-danger flex-1" onClick={() => { move(closing, "CANCELADO"); setClosing(null); }}>Cancelado</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className={`fixed right-4 bottom-4 z-50 flex max-w-sm animate-rise items-start gap-2.5 rounded-xl px-4 py-3 text-sm shadow-2xl ${toast.warn ? "bg-amber-500 text-white" : "bg-slate-900 text-white"}`}>
          {toast.warn ? <CircleAlert className="mt-px h-4 w-4 shrink-0" /> : <CircleCheck className="mt-px h-4 w-4 shrink-0 text-emerald-400" />}
          {toast.text}
        </div>
      )}
    </>
  );
}
