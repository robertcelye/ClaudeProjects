import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/constants";
import { fmtDateTime } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/phone";
import { ArrowLeft, CalendarCheck, Check, FileText, MessageCircle, Wrench } from "lucide-react";
import { WhatsAppIcon } from "@/components/SocialIcons";

const NEXT = [
  { Icon: MessageCircle, title: "Mensaje de WhatsApp", text: "Nuestro asistente confirma los detalles de tu evento." },
  { Icon: CalendarCheck, title: "Reunión técnica", text: "Agendamos una cita presencial o virtual según tu preferencia." },
  { Icon: FileText, title: "Cotización detallada", text: "Recibes el desglose de equipos, logística y valores." },
  { Icon: Wrench, title: "Reserva y montaje", text: "Al confirmar, bloqueamos el inventario para tu fecha." },
];

export default async function ConfirmacionPage({ params }: PageProps<"/cotizar/confirmacion/[ticket]">) {
  const { ticket } = await params;
  const [r, s] = await Promise.all([
    prisma.request.findUnique({ where: { ticket }, include: { client: true, items: { include: { asset: true } } } }),
    getSettings(),
  ]);
  if (!r) notFound();
  const first = r.client.name.split(" ")[0];
  const wa = waLink(s.businessWhatsapp, `Hola, soy ${r.client.name}. Acabo de enviar la solicitud ${r.ticket} desde la web y quisiera coordinar la reunión.`);

  return (
    <div className="relative">
      <div aria-hidden className="absolute -top-20 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="relative mx-auto max-w-5xl px-4 pt-14 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 animate-rise items-center justify-center rounded-full bg-emerald-500/15 ring-8 ring-emerald-500/[0.06]">
            <Check className="h-8 w-8 text-emerald-400" strokeWidth={2.5} />
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">¡Gracias, {first}! Recibimos tu solicitud</h1>
          <p className="mt-3 text-white/60">Guarda tu número de ticket para cualquier consulta.</p>
          <div className="mt-7 inline-flex flex-col items-center rounded-2xl border border-gold-500/40 bg-gold-500/[0.07] px-8 py-4">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-gold-300/80 uppercase">Número de ticket</span>
            <span className="mt-1 font-mono text-2xl font-bold tracking-widest text-gold-300 sm:text-3xl">{r.ticket}</span>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-3xl gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-5">
          <span className="relative mt-1.5 flex h-3 w-3 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
          </span>
          <p className="text-emerald-50/90">
            <strong className="text-white">Nuestro asistente virtual te ha enviado un mensaje a tu WhatsApp</strong> ({r.client.whatsapp}) para coordinar los horarios disponibles de la reunión.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section className="panel p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold">Resumen del ticket</h2>
            <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div><dt className="text-white/45">Tipo de evento</dt><dd className="mt-0.5 font-medium">{EVENT_TYPES[r.eventType as keyof typeof EVENT_TYPES]}</dd></div>
              <div><dt className="text-white/45">Ubicación</dt><dd className="mt-0.5 font-medium">{r.canton}, {r.province}</dd></div>
              <div><dt className="text-white/45">Montaje</dt><dd className="mt-0.5 font-medium">{fmtDateTime(r.setupDate)}</dd></div>
              <div><dt className="text-white/45">Inicio del evento</dt><dd className="mt-0.5 font-medium">{fmtDateTime(r.eventDate)}</dd></div>
              {r.audience && <div><dt className="text-white/45">Aforo</dt><dd className="mt-0.5 font-medium">{r.audience.toLocaleString("es-EC")} personas</dd></div>}
            </dl>
            <div className="mt-6 border-t border-white/[0.08] pt-5">
              <p className="text-sm text-white/45">Equipamiento solicitado</p>
              <ul className="mt-3 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08]">
                {r.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                    <span>{i.asset.name}</span>
                    <span className="shrink-0 text-white/50">{i.quantity} {i.asset.unit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="panel p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold">Próximos pasos</h2>
            <ol className="mt-6 space-y-6">
              {NEXT.map((n, i) => (
                <li key={n.title} className="relative flex gap-4">
                  {i < NEXT.length - 1 && <span aria-hidden className="absolute top-10 bottom-[-1.25rem] left-[1.1rem] w-px bg-white/10" />}
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ${i === 0 ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30" : "bg-white/[0.04] text-white/50 ring-white/10"}`}>
                    <n.Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-semibold">{n.title}</p>
                    <p className="mt-0.5 text-sm text-white/55">{n.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-white/55">¿Prefieres escribirnos primero?</p>
          <a href={wa} target="_blank" rel="noreferrer" className="btn bg-[#25D366] px-6 py-3 text-base text-white hover:bg-[#1fb957] focus-visible:ring-emerald-400/40">
            <WhatsAppIcon className="h-5 w-5" /> Escribir por WhatsApp
          </a>
          <Link href="/" className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
