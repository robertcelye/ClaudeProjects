import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  ClipboardList,
  Heart,
  MapPin,
  Mic2,
  PartyPopper,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/phone";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/constants";
import { CoverageMap } from "@/components/CoverageMap";
import { CategoryArt, CATEGORY_UI } from "@/components/CategoryArt";
import { StageScene } from "@/components/StageScene";
import { WhatsAppIcon } from "@/components/SocialIcons";

const HERO_FACTS = [
  { Icon: MapPin, label: "Base en Machala" },
  { Icon: Truck, label: "Toda la provincia de El Oro" },
  { Icon: ShieldCheck, label: "Cobertura nacional" },
];

const PILLARS: Record<string, { points: string[]; blurb: string }> = {
  AUDIO: { blurb: "Sistemas dimensionados al aforo real de tu evento.", points: ["Line array de 3 vías", "Microfonía inalámbrica UHF", "Consolas digitales y monitoreo"] },
  VIDEO_LED: { blurb: "Imagen nítida de día y de noche, en interior o exterior.", points: ["Módulos P3.9 exterior", "Módulos P2.6 interior", "Procesamiento y switcher 4K"] },
  ESTRUCTURAS: { blurb: "Montaje seguro, certificado y a la medida del espacio.", points: ["Tarimas modulares certificadas", "Techados truss con lona", "Pasarelas para shows"] },
  BANDA: { blurb: "Nuestra propia agrupación, coordinada con el audio.", points: ["Formato acústico", "Banda completa bailable", "Orquesta show"] },
};

const STEPS = [
  { Icon: ClipboardList, title: "Cuéntanos tu evento", text: "Completa el formulario en 2 minutos: fecha, lugar, aforo y lo que necesitas. Recibes un número de ticket al instante." },
  { Icon: WhatsAppIcon, title: "Te escribimos por WhatsApp", text: "Nuestro asistente confirma los detalles y agenda contigo una reunión técnica, presencial o virtual." },
  { Icon: CalendarCheck, title: "Cotización y reserva", text: "Recibes una propuesta con desglose de equipos. Al confirmar, reservamos el inventario para tu fecha." },
  { Icon: Wrench, title: "Montaje y show", text: "Nuestro equipo traslada, monta, opera y desmonta. Un solo responsable de principio a fin." },
];

const USE_CASES = [
  { Icon: Heart, title: "Bodas y sociales", text: "Sonido limpio para la ceremonia, ambientación y pista de baile con banda en vivo." },
  { Icon: Briefcase, title: "Corporativos", text: "Lanzamientos, convenciones y ferias con pantallas LED interiores y microfonía." },
  { Icon: Mic2, title: "Conciertos", text: "Line array, tarima techada y monitoreo profesional para artistas en vivo." },
  { Icon: PartyPopper, title: "Festivales y ferias", text: "Producción masiva para GADs y municipios, con logística a cualquier cantón." },
];

const FAQ = [
  { q: "¿Con cuánta anticipación debo reservar?", a: "Recomendamos de 3 a 6 semanas para eventos sociales y de 2 a 3 meses para festivales. Si tu fecha es cercana, escríbenos igual: el sistema verifica la disponibilidad real del inventario." },
  { q: "¿Trabajan fuera de Machala?", a: "Sí. Cubrimos todos los cantones de El Oro y viajamos a otras provincias. El tiempo de traslado se suma a la reserva del equipo para garantizar el montaje a tiempo." },
  { q: "¿El equipo es propio o subcontratado?", a: "Todo es propio: audio, pantallas, estructuras y banda. Por eso podemos garantizar disponibilidad, mantenimiento y un solo responsable técnico." },
  { q: "¿Cómo se define el precio?", a: "Depende de los equipos, el aforo, la duración y la ubicación. Tras la reunión técnica te enviamos una cotización detallada sin costos ocultos." },
  { q: "¿Qué incluye el servicio?", a: "Transporte, montaje, operación técnica durante el evento y desmontaje. Los técnicos permanecen en sitio durante todo el evento." },
];

export default async function Home() {
  await connection();
  const [settings, rules, brands, eventsDone] = await Promise.all([
    getSettings(),
    prisma.transferRule.findMany({ where: { covered: true, lat: { not: null }, lng: { not: null } }, orderBy: { extraHours: "asc" } }),
    prisma.brand.findMany({ orderBy: { order: "asc" } }),
    prisma.request.count({ where: { status: { in: ["CONFIRMADO", "FINALIZADO"] } } }),
  ]);
  const wa = waLink(settings.businessWhatsapp);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate -mt-16 overflow-hidden pt-16">
        {settings.heroVideoUrl ? (
          <>
            <video className="absolute inset-0 -z-20 h-full w-full object-cover" src={settings.heroVideoUrl} autoPlay muted loop playsInline preload="metadata" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-950/70 via-ink-950/60 to-ink-950" />
          </>
        ) : (
          <StageScene />
        )}
        <div className="mx-auto flex min-h-[calc(92vh-4rem)] w-full max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
          <p className="inline-flex w-fit animate-rise items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/[0.08] px-3.5 py-1.5 text-xs font-semibold text-gold-200 backdrop-blur">
            <BadgeCheck className="h-3.5 w-3.5 text-gold-400" />
            Infraestructura 100 % propia · Sin intermediarios
          </p>
          <h1 className="mt-6 max-w-4xl animate-rise font-display text-[2.6rem] leading-[1.04] font-bold tracking-tight text-balance [animation-delay:80ms] sm:text-6xl lg:text-7xl">
            Producimos tu evento <span className="text-gradient-gold">de principio a fin</span> con equipo propio.
          </h1>
          <p className="mt-6 max-w-2xl animate-rise text-lg leading-relaxed text-white/70 [animation-delay:160ms] sm:text-xl">
            Audio line array, pantallas LED, tarimas certificadas y nuestra propia banda en vivo, coordinados por un solo equipo técnico.
          </p>
          <div className="mt-10 flex animate-rise flex-col gap-3 [animation-delay:240ms] sm:flex-row">
            <Link href="/cotizar" className="btn-gold px-7 py-4 text-base">
              Cotizar y agendar cita <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/catalogo" className="btn-ghost px-7 py-4 text-base backdrop-blur">
              Ver catálogo técnico
            </Link>
          </div>
          <ul className="mt-12 flex animate-rise flex-wrap gap-x-8 gap-y-3 text-sm text-white/60 [animation-delay:320ms]">
            {HERO_FACTS.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-gold-400" /> {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Franja de cifras */}
      <section className="border-y border-white/[0.08] bg-ink-900/80">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-white/[0.08] px-4 sm:px-6 lg:grid-cols-4 lg:divide-x lg:px-8">
          {[
            [`${Math.max(eventsDone, 1)}+`, "Eventos producidos"],
            [`${rules.length}`, "Cantones atendidos"],
            ["4", "Líneas técnicas propias"],
            ["100 %", "Equipo propio"],
          ].map(([n, l]) => (
            <div key={l} className="px-2 py-8 text-center lg:px-6">
              <dt className="font-display text-3xl font-bold text-white sm:text-4xl">{n}</dt>
              <dd className="mt-1.5 text-xs font-medium tracking-wider text-white/50 uppercase">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Pilares */}
      <section id="soluciones" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow">Soluciones</p>
            <h2 className="section-title mt-3">Solución integral, un solo proveedor</h2>
            <p className="mt-4 text-lg text-white/60">Cuatro líneas técnicas propias, coordinadas por el mismo equipo de producción. Menos proveedores, cero excusas.</p>
          </div>
          <Link href="/catalogo" className="group inline-flex items-center gap-2 text-sm font-semibold text-gold-400 hover:text-gold-300">
            Explorar el catálogo completo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_KEYS.map((cat) => {
            const ui = CATEGORY_UI[cat];
            const p = PILLARS[cat];
            return (
              <Link
                key={cat}
                href={`/catalogo?cat=${cat}`}
                className="group panel relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-white/20"
              >
                <CategoryArt category={cat} className="h-36 w-full border-b border-white/[0.06] transition duration-500 group-hover:scale-[1.03]" />
                <div className="flex flex-1 flex-col p-6">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${ui.bg} ${ui.ring} ${ui.text}`}>
                    <ui.Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold">{CATEGORIES[cat].label}</h3>
                  <p className="mt-1.5 text-sm text-white/55">{p.blurb}</p>
                  <ul className="mt-5 space-y-2.5 text-sm text-white/75">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2.5">
                        <span className="h-1 w-1 rounded-full" style={{ background: ui.accent }} />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-semibold text-white/50 transition group-hover:text-gold-300">
                    Ver especificaciones <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Proceso */}
      <section id="proceso" className="relative scroll-mt-20 overflow-hidden border-y border-white/[0.08] bg-ink-900">
        <div aria-hidden className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Cómo trabajamos</p>
            <h2 className="section-title mt-3">De la idea al escenario en cuatro pasos</h2>
            <p className="mt-4 text-lg text-white/60">Un proceso claro, con un ticket de seguimiento y comunicación directa por WhatsApp.</p>
          </div>
          <ol className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="panel relative p-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500/10 text-gold-400 ring-1 ring-gold-500/25">
                    <s.Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-4xl font-bold text-white/[0.07]">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Tipos de evento */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <p className="eyebrow">Para cada ocasión</p>
            <h2 className="section-title mt-3">Escalamos la producción al tamaño de tu evento</h2>
            <p className="mt-4 text-lg text-white/60">
              Desde una ceremonia íntima de 80 invitados hasta un festival de miles de personas: el mismo estándar técnico, ajustado al aforo.
            </p>
            <Link href="/cotizar" className="btn-gold mt-8 px-6 py-3.5">
              Planificar mi evento <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {USE_CASES.map((u) => (
              <div key={u.title} className="panel group p-6 transition hover:border-gold-500/30">
                <u.Icon className="h-6 w-6 text-gold-400" />
                <h3 className="mt-4 font-semibold">{u.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/55">{u.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Confianza y cobertura */}
      <section id="cobertura" className="scroll-mt-20 border-y border-white/[0.08] bg-ink-900">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="eyebrow">Confianza</p>
            <h2 className="section-title mt-3">Nos respaldan quienes producen en grande</h2>
            <p className="mt-4 text-lg text-white/60">Instituciones, marcas y familias que confiaron su evento a nuestro equipo técnico.</p>
            {brands.length > 0 && (
              <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:grid-cols-3">
                {brands.map((b) => (
                  <div key={b.id} className="flex h-24 items-center justify-center bg-ink-900 p-4 text-center text-sm font-semibold text-white/55 transition hover:bg-ink-850 hover:text-white">
                    {b.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.logoUrl} alt={b.name} className="max-h-10 max-w-full object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
                    ) : (
                      b.name
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-gold-500/20 bg-gold-500/[0.05] p-5">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              <p className="text-sm text-white/70">
                Planners y clientes corporativos pueden revisar las <Link href="/catalogo" className="font-semibold text-gold-300 underline-offset-4 hover:underline">fichas técnicas reales</Link> de cada equipo antes de la reunión.
              </p>
            </div>
          </div>
          <div className="panel p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold">Cobertura en El Oro</h3>
                <p className="mt-1 text-sm text-white/55">Base de operaciones en Machala. Pasa el cursor por un cantón para ver el tiempo de traslado.</p>
              </div>
              <MapPin className="h-5 w-5 shrink-0 text-gold-400" />
            </div>
            <div className="mt-6">
              <CoverageMap points={rules.map((r) => ({ canton: r.canton, lat: r.lat!, lng: r.lng!, extraHours: r.extraHours }))} />
            </div>
            <div className="mt-6 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-5">
              {rules.map((r) => (
                <span key={r.id} className="rounded-full border border-white/[0.08] px-2.5 py-1 text-xs text-white/60">{r.canton}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-24 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="eyebrow">Preguntas frecuentes</p>
          <h2 className="section-title mt-3">Lo que suelen preguntarnos</h2>
        </div>
        <div className="mt-12 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-white/[0.02]">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-6 py-1 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-white/90">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-white/40 transition group-open:rotate-180 group-open:text-gold-400" />
              </summary>
              <p className="pb-5 leading-relaxed text-white/60">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA final */}
      <section className="px-4 pb-24 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-gold-500/25 bg-gradient-to-br from-gold-500/[0.14] via-ink-850 to-ink-900 px-6 py-16 text-center sm:px-12">
          <div aria-hidden className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
          <div aria-hidden className="absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-gold-500/25 blur-3xl" />
          <div className="relative">
            <h2 className="section-title mx-auto max-w-2xl">¿Listo para cotizar tu evento?</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/65">
              Completa el formulario en 2 minutos y nuestro asistente te escribirá por WhatsApp para agendar la reunión técnica.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/cotizar" className="btn-gold px-8 py-4 text-base">
                Cotizar y agendar cita <ArrowRight className="h-5 w-5" />
              </Link>
              <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost px-8 py-4 text-base">
                <WhatsAppIcon className="h-5 w-5 text-emerald-400" /> Hablar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
