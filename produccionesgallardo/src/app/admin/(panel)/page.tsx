import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { occupancyPercent, stockAlerts } from "@/lib/availability";
import { addDays, dayKey, fmtDate, fmtDateTime, fmtTime, parseLocal, weekday } from "@/lib/dates";
import { loadAssets, loadReservations } from "@/lib/inventory";
import { latestFeed } from "@/lib/feed";
import { CardHeader, EmptyState, PageHeader, StatusBadge, TONES } from "@/components/admin";
import { ArrowRight, ArrowUpRight, CalendarClock, CalendarHeart, CircleCheck, Gauge, Inbox, TriangleAlert, UserPlus, Zap } from "lucide-react";
import { LiveFeed } from "./LiveFeed";

/** Viernes 00:00 → lunes 00:00 del fin de semana en curso o el próximo. */
function weekendRange(now: Date) {
  const today = parseLocal(dayKey(now));
  const wd = weekday(today); // 0 dom … 6 sáb
  const toFriday = wd === 0 ? -2 : wd === 6 ? -1 : 5 - wd;
  const fri = addDays(today, toFriday);
  return { from: fri, to: addDays(fri, 3) };
}

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser("dashboard");
  const { denegado } = await searchParams;
  const now = new Date();
  const monthStart = parseLocal(`${dayKey(now).slice(0, 7)}-01`);
  const weekend = weekendRange(now);
  const horizon = 90;

  const [newLeads, pendingAppts, weekendEvents, assets, reservations, feed, unattended] = await Promise.all([
    prisma.request.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.appointment.findMany({
      where: { status: "PROGRAMADA", end: { gte: now } },
      orderBy: { start: "asc" },
      include: { request: { include: { client: true } } },
      take: 6,
    }),
    prisma.request.findMany({
      where: { status: "CONFIRMADO", eventDate: { gte: weekend.from, lt: weekend.to } },
      include: { client: true },
      orderBy: { eventDate: "asc" },
    }),
    loadAssets(),
    loadReservations({ from: now, to: addDays(now, horizon) }),
    latestFeed(),
    prisma.request.findMany({ where: { status: "NUEVO" }, include: { client: true }, orderBy: { createdAt: "asc" }, take: 5 }),
  ]);
  const pendingCount = await prisma.appointment.count({ where: { status: "PROGRAMADA", end: { gte: now } } });
  const occupancy = occupancyPercent(assets, reservations, now, 30);
  const alerts = stockAlerts(assets, reservations, now, horizon);

  const kpis = [
    { label: "Leads nuevos del mes", value: newLeads, href: "/admin/crm", Icon: UserPlus, tone: "sky" as const },
    { label: "Citas pendientes", value: pendingCount, href: "/admin/calendario", Icon: CalendarClock, tone: "blue" as const },
    { label: "Eventos este fin de semana", value: weekendEvents.length, href: "/admin/calendario", Icon: CalendarHeart, tone: "emerald" as const },
    { label: "Ocupación de inventario · 30 días", value: `${occupancy}%`, href: "/admin/inventario", Icon: Gauge, tone: "amber" as const, bar: occupancy },
  ];

  return (
    <>
      <PageHeader eyebrow={fmtDate(now, { weekday: "long" })} title={`Hola, ${user.name.split(" ")[0]}`} subtitle="Estado operativo y comercial de Producciones Gallardo">
        <Link href="/admin/crm" className="btn-dark">
          Ir al pipeline <ArrowRight className="h-4 w-4" />
        </Link>
      </PageHeader>
      {denegado && (
        <p className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <TriangleAlert className="h-4 w-4" /> No tienes permiso para acceder a esa sección.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="card group p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
            <div className="flex items-start justify-between">
              <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${TONES[k.tone]}`}>
                <k.Icon className="h-5 w-5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-slate-500" />
            </div>
            <p className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 sm:mt-4 sm:text-3xl">{k.value}</p>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">{k.label}</p>
            {k.bar !== undefined && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${k.bar >= 80 ? "bg-red-500" : k.bar >= 50 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, k.bar)}%` }} />
              </div>
            )}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <CardHeader title="Alertas rápidas de stock" icon={TriangleAlert} tone={alerts.some((a) => a.level === "critical") ? "red" : "amber"}>
              <span className="text-xs text-slate-400">Próximos {horizon} días</span>
            </CardHeader>
            {alerts.length === 0 ? (
              <EmptyState icon={CircleCheck} title="Sin alertas" hint={`Todo el inventario tiene margen en los próximos ${horizon} días.`} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {alerts.slice(0, 8).map((a) => (
                  <li key={`${a.assetId}-${a.from}`} className="flex items-center gap-4 px-5 py-3 text-sm">
                    <div className="w-14 shrink-0">
                      <p className={`text-right font-mono text-sm font-bold ${a.level === "critical" ? "text-red-600" : "text-amber-600"}`}>{a.peakPercent}%</p>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full ${a.level === "critical" ? "bg-red-500" : "bg-amber-500"}`} style={{ width: `${Math.min(100, a.peakPercent)}%` }} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        {a.assetName}
                        {a.peakPercent > 100 && <span className="ml-2 chip bg-red-50 text-red-700 ring-1 ring-red-600/20 ring-inset">Sobre-reservado</span>}
                      </p>
                      <p className="text-slate-500">
                        {a.peakPercent >= 100 ? "Capacidad reservada al 100%" : `${a.peakPercent}% de capacidad`}{" "}
                        {a.from === a.to ? `el ${fmtDate(parseLocal(a.from), { year: undefined })}` : `del ${fmtDate(parseLocal(a.from), { year: undefined })} al ${fmtDate(parseLocal(a.to), { year: undefined })}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="card overflow-hidden">
              <CardHeader title="Próximas citas" icon={CalendarClock} tone="blue">
                <Link href="/admin/calendario" className="text-xs font-semibold text-slate-500 hover:text-slate-900">Ver todas</Link>
              </CardHeader>
              {pendingAppts.length === 0 ? (
                <EmptyState icon={CalendarClock} title="Sin citas pendientes" />
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {pendingAppts.map((a) => (
                    <li key={a.id}>
                      <Link href={`/admin/solicitudes/${a.requestId}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                        <span className="flex w-11 shrink-0 flex-col items-center rounded-lg border border-slate-200 py-1 leading-none">
                          <span className="text-[10px] font-semibold text-blue-600 uppercase">{fmtDate(a.start, { day: undefined, year: undefined, month: "short" })}</span>
                          <span className="mt-0.5 font-display text-base font-bold text-slate-900">{fmtDate(a.start, { month: undefined, year: undefined, day: "numeric" })}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-slate-900">{a.request.client.name}</span>
                          <span className="block text-slate-500">{fmtTime(a.start)} · {a.mode === "VIRTUAL" ? "Virtual" : "Presencial"}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card overflow-hidden">
              <CardHeader title="Fin de semana" icon={CalendarHeart} tone="emerald" />
              {weekendEvents.length === 0 ? (
                <EmptyState icon={CalendarHeart} title="Sin eventos confirmados" hint="Este fin de semana no hay montajes." />
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {weekendEvents.map((r) => (
                    <li key={r.id}>
                      <Link href={`/admin/solicitudes/${r.id}`} className="block px-5 py-3 hover:bg-slate-50">
                        <p className="font-semibold text-slate-900">{r.client.name}</p>
                        <p className="text-slate-500">{fmtDateTime(r.eventDate)} · {r.canton}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {unattended.length > 0 && (
            <section className="card overflow-hidden">
              <CardHeader title="Leads sin primer contacto" icon={Inbox} tone="sky">
                <span className="chip bg-sky-50 text-sky-700">{unattended.length}</span>
              </CardHeader>
              <ul className="divide-y divide-slate-100 text-sm">
                {unattended.map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/solicitudes/${r.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <StatusBadge status={r.status} />
                      <span className="font-semibold text-slate-900">{r.client.name}</span>
                      <span className="ml-auto text-xs text-slate-400">{fmtDateTime(r.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="card self-start overflow-hidden">
          <CardHeader
            icon={Zap}
            tone="indigo"
            title={
              <span className="flex items-center gap-2">
                Feed en tiempo real · Agente IA
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
              </span>
            }
          />
          <LiveFeed initial={feed} />
        </section>
      </div>
    </>
  );
}
