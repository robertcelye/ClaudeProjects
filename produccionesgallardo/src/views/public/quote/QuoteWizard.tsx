"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarClock,
  Check,
  CircleAlert,
  Heart,
  Loader2,
  MapPin,
  MessageSquareText,
  Mic2,
  Minus,
  PackageCheck,
  PartyPopper,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { CATEGORIES, CATEGORY_KEYS, EVENT_TYPES, LOCATION_TYPES, type Category } from "@/models/domain/constants";
import { CATEGORY_UI } from "@/views/shared/CategoryArt";
import { normalizeEcPhone } from "@/lib/phone";
import { submitLead } from "@/actions/lead.actions";

export interface WizardAsset {
  id: string;
  name: string;
  category: string;
  unit: string;
  recommendedCapacity: string;
}

type Item = { assetId: string; quantity: number; note: string };
type Form = {
  eventType: string;
  setupDate: string;
  eventDate: string;
  locationType: string;
  canton: string;
  province: string;
  audience: string;
  items: Item[];
  description: string;
  name: string;
  email: string;
  whatsapp: string;
};

const EMPTY: Form = {
  eventType: "",
  setupDate: "",
  eventDate: "",
  locationType: "MACHALA",
  canton: "",
  province: "",
  audience: "",
  items: [],
  description: "",
  name: "",
  email: "",
  whatsapp: "",
};

const STEPS: { label: string; hint: string; Icon: LucideIcon }[] = [
  { label: "Datos logísticos", hint: "Tipo, fecha y lugar", Icon: CalendarClock },
  { label: "Equipamiento", hint: "Aforo y equipos", Icon: PackageCheck },
  { label: "Descripción", hint: "Detalles del evento", Icon: MessageSquareText },
  { label: "Contacto", hint: "Tus datos", Icon: UserRound },
];
const EVENT_ICONS: Record<string, LucideIcon> = { BODA: Heart, CONCIERTO: Mic2, CORPORATIVO: Briefcase, FESTIVAL: PartyPopper, OTRO: Sparkles };
const fmtLocal = (v: string) =>
  v ? new Date(v).toLocaleString("es-EC", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const DRAFT_KEY = "pg-cotizacion-borrador";
const AUDIENCE = ["50", "150", "300", "600", "1000", "2500", "5000", "10000"];
const PROVINCES = ["Azuay", "Guayas", "Loja", "Los Ríos", "Manabí", "Pichincha", "Santa Elena", "Otra"];

export function QuoteWizard({ assets, cantons, preselect }: { assets: WizardAsset[]; cantons: string[]; preselect?: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [minDate] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));

  // Restaurar borrador (reduce abandono) y preselección desde el catálogo
  useEffect(() => {
    let draft: Form | null = null;
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) draft = { ...EMPTY, ...JSON.parse(raw) };
    } catch {}
    const base = draft ?? EMPTY;
    const withPre =
      preselect && assets.some((a) => a.id === preselect) && !base.items.some((i) => i.assetId === preselect)
        ? { ...base, items: [...base.items, { assetId: preselect, quantity: 1, note: "" }] }
        : base;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratación desde sessionStorage
    setForm(withPre);
  }, [assets, preselect]);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {}
  }, [form]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const byCat = useMemo(() => CATEGORY_KEYS.map((c) => ({ c, list: assets.filter((a) => a.category === c) })), [assets]);
  const item = (id: string) => form.items.find((i) => i.assetId === id);
  const toggle = (id: string) =>
    set("items", item(id) ? form.items.filter((i) => i.assetId !== id) : [...form.items, { assetId: id, quantity: 1, note: "" }]);
  const setQty = (id: string, q: number) => set("items", form.items.map((i) => (i.assetId === id ? { ...i, quantity: Math.max(1, q || 1) } : i)));

  function validate(s: number): boolean {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!form.eventType) e.eventType = "Selecciona el tipo de evento";
      if (!form.setupDate) e.setupDate = "Indica la fecha de montaje";
      if (!form.eventDate) e.eventDate = "Indica la fecha de inicio del evento";
      if (form.setupDate && form.eventDate && form.setupDate > form.eventDate) e.setupDate = "El montaje debe ser antes del evento";
      if (form.locationType === "CANTON_EL_ORO" && !form.canton) e.canton = "Selecciona el cantón";
      if (form.locationType === "OTRA_PROVINCIA" && !form.province) e.province = "Selecciona la provincia";
    }
    if (s === 1 && form.items.length === 0) e.items = "Selecciona al menos un equipo o servicio";
    if (s === 3) {
      if (form.name.trim().length < 3) e.name = "Ingresa tu nombre completo";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Correo inválido";
      if (!normalizeEcPhone(form.whatsapp)) e.whatsapp = "Número inválido. Formato: +593 9X XXX XXXX";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const next = () => validate(step) && setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  function submit() {
    if (!validate(3)) return;
    startTransition(async () => {
      const res = await submitLead({ ...form, audience: form.audience ? Number(form.audience) : undefined });
      if (res.ok) {
        try {
          sessionStorage.removeItem(DRAFT_KEY);
        } catch {}
        router.push(`/cotizar/confirmacion/${res.ticket}`);
      } else {
        setErrors(res.errors);
        const firstStep = ["eventType", "setupDate", "eventDate", "locationType", "canton", "province"].some((k) => res.errors[k])
          ? 0
          : res.errors.items
            ? 1
            : res.errors.description
              ? 2
              : 3;
        setStep(firstStep);
      }
    });
  }

  const err = (k: string) =>
    errors[k] && (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-400">
        <CircleAlert className="h-3.5 w-3.5" /> {errors[k]}
      </p>
    );

  const choice = (active: boolean) =>
    `group relative flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition ${
      active ? "border-gold-500/70 bg-gold-500/[0.08] text-white ring-4 ring-gold-500/10" : "border-white/10 text-white/75 hover:border-white/25 hover:bg-white/[0.03]"
    }`;

  const assetName = (id: string) => assets.find((a) => a.id === id);
  const location =
    form.locationType === "MACHALA"
      ? "Machala"
      : form.locationType === "CANTON_EL_ORO"
        ? form.canton || "Cantón de El Oro"
        : [form.canton, form.province].filter(Boolean).join(", ") || "Otra provincia";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="panel overflow-hidden">
        {/* Progreso */}
        <ol className="grid grid-cols-4 border-b border-white/[0.08] bg-white/[0.02]">
          {STEPS.map((st, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={st.label} className="relative">
                <button
                  type="button"
                  onClick={() => i < step && setStep(i)}
                  disabled={i >= step}
                  className="flex w-full flex-col items-center gap-2 px-2 py-4 text-center sm:flex-row sm:px-5 sm:text-left disabled:cursor-default"
                  aria-current={current ? "step" : undefined}
                >
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition ${
                      done ? "border-gold-500 bg-gold-500 text-ink-950" : current ? "border-gold-500 text-gold-300" : "border-white/15 text-white/40"
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" /> : <st.Icon className="h-4 w-4" />}
                  </span>
                  <span className="hidden min-w-0 sm:block">
                    <span className={`block truncate text-sm font-semibold ${current || done ? "text-white" : "text-white/45"}`}>{st.label}</span>
                    <span className="block truncate text-xs text-white/40">{st.hint}</span>
                  </span>
                </button>
                <span className={`absolute inset-x-0 bottom-0 h-0.5 transition ${i <= step ? "bg-gold-500" : "bg-transparent"}`} />
              </li>
            );
          })}
        </ol>

        <div className="p-5 sm:p-8">
          <div className="mb-7">
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-400 uppercase">Paso {step + 1} de {STEPS.length}</p>
            <h2 className="mt-1 font-display text-2xl font-bold">{STEPS[step].label}</h2>
          </div>

          {step === 0 && (
            <div className="space-y-7">
              <div>
                <span className="label">Tipo de evento</span>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
                  {Object.entries(EVENT_TYPES).map(([k, v]) => {
                    const Icon = EVENT_ICONS[k] ?? Sparkles;
                    const active = form.eventType === k;
                    return (
                      <button key={k} type="button" onClick={() => set("eventType", k)} className={`${choice(active)} flex-col justify-center gap-2 py-4 text-center`} aria-pressed={active}>
                        <Icon className={`h-5 w-5 ${active ? "text-gold-400" : "text-white/45 group-hover:text-white/70"}`} />
                        {v}
                      </button>
                    );
                  })}
                </div>
                {err("eventType")}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="label">Fecha y hora estimada de montaje</span>
                  <input type="datetime-local" min={minDate} className="input" value={form.setupDate} onChange={(e) => set("setupDate", e.target.value)} />
                  {err("setupDate")}
                </label>
                <label>
                  <span className="label">Fecha y hora de inicio del evento</span>
                  <input type="datetime-local" min={form.setupDate || minDate} className="input" value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
                  {err("eventDate")}
                </label>
              </div>
              <div>
                <span className="label">Ubicación</span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {Object.entries(LOCATION_TYPES).map(([k, v]) => {
                    const active = form.locationType === k;
                    return (
                      <button key={k} type="button" onClick={() => set("locationType", k)} className={choice(active)} aria-pressed={active}>
                        <MapPin className={`h-4 w-4 shrink-0 ${active ? "text-gold-400" : "text-white/40"}`} />
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
              {form.locationType === "CANTON_EL_ORO" && (
                <label className="block">
                  <span className="label">Cantón</span>
                  <select className="input" value={form.canton} onChange={(e) => set("canton", e.target.value)}>
                    <option value="">Selecciona…</option>
                    {cantons.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  {err("canton")}
                </label>
              )}
              {form.locationType === "OTRA_PROVINCIA" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="label">Provincia</span>
                    <select className="input" value={form.province} onChange={(e) => set("province", e.target.value)}>
                      <option value="">Selecciona…</option>
                      {PROVINCES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                    {err("province")}
                  </label>
                  <label>
                    <span className="label">Ciudad (opcional)</span>
                    <input className="input" value={form.canton} onChange={(e) => set("canton", e.target.value)} placeholder="Ej. Cuenca" />
                  </label>
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-8">
              <label className="block max-w-sm">
                <span className="label">Aforo aproximado de personas</span>
                <select className="input" value={form.audience} onChange={(e) => set("audience", e.target.value)}>
                  <option value="">No lo sé aún</option>
                  {AUDIENCE.map((a) => (
                    <option key={a} value={a}>
                      Hasta {Number(a).toLocaleString("es-EC")} personas
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-white/45">Con el aforo dimensionamos el sistema de sonido y el tamaño de pantalla.</p>
              </label>
              {byCat.map(({ c, list }) => {
                if (list.length === 0) return null;
                const ui = CATEGORY_UI[c as Category];
                return (
                  <fieldset key={c}>
                    <legend className={`mb-3 flex items-center gap-2 text-sm font-semibold ${ui.text}`}>
                      <ui.Icon className="h-4 w-4" /> {CATEGORIES[c as Category].label}
                    </legend>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {list.map((a) => {
                        const it = item(a.id);
                        return (
                          <div key={a.id} className={`rounded-xl border transition ${it ? "border-gold-500/60 bg-gold-500/[0.06]" : "border-white/10 hover:border-white/20"}`}>
                            <label className="flex cursor-pointer items-start gap-3 p-3.5">
                              <input type="checkbox" className="sr-only" checked={!!it} onChange={() => toggle(a.id)} />
                              <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${it ? "border-gold-500 bg-gold-500 text-ink-950" : "border-white/25"}`}>
                                {it && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold">{a.name}</span>
                                {a.recommendedCapacity && <span className="mt-0.5 block text-xs text-white/45">{a.recommendedCapacity}</span>}
                              </span>
                            </label>
                            {it && (
                              <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-3.5 py-2.5">
                                <span className="text-xs text-white/55">Cantidad aprox. ({a.unit})</span>
                                <div className="flex items-center rounded-lg border border-white/10 bg-ink-950/40">
                                  <button type="button" onClick={() => setQty(a.id, it.quantity - 1)} className="px-2.5 py-1.5 text-white/60 hover:text-white" aria-label={`Restar ${a.name}`}>
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={1}
                                    className="w-12 bg-transparent text-center text-sm font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                                    value={it.quantity}
                                    onChange={(e) => setQty(a.id, Number(e.target.value))}
                                    aria-label={`Cantidad de ${a.name}`}
                                  />
                                  <button type="button" onClick={() => setQty(a.id, it.quantity + 1)} className="px-2.5 py-1.5 text-white/60 hover:text-white" aria-label={`Sumar ${a.name}`}>
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
              {err("items")}
            </div>
          )}

          {step === 2 && (
            <label className="block">
              <span className="label">Cuéntanos más de tu evento (opcional)</span>
              <textarea
                rows={8}
                className="input leading-relaxed"
                maxLength={3000}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Cuéntanos si tienes horario límite de montaje, artistas invitados o requerimientos especiales."
              />
              <div className="mt-1.5 flex justify-between text-xs text-white/40">
                <span>Mientras más detalles, más precisa será la cotización.</span>
                <span>{form.description.length}/3000</span>
              </div>
            </label>
          )}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="label">Nombre completo</span>
                <input className="input" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
                {err("name")}
              </label>
              <label>
                <span className="label">Correo electrónico</span>
                <input type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
                {err("email")}
              </label>
              <label>
                <span className="label">WhatsApp</span>
                <div className="flex">
                  <span className="flex items-center rounded-l-xl border border-r-0 border-white/10 bg-white/[0.07] px-3 text-sm font-medium text-white/75">+593</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="input rounded-l-none"
                    placeholder="99 123 4567"
                    value={form.whatsapp}
                    onChange={(e) => set("whatsapp", e.target.value)}
                    onBlur={() => {
                      const n = normalizeEcPhone(form.whatsapp);
                      if (n) set("whatsapp", n);
                    }}
                  />
                </div>
                {err("whatsapp")}
              </label>
              <p className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-xs leading-relaxed text-white/55 sm:col-span-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                Nuestro asistente virtual te escribirá a este número para coordinar la reunión. Usamos tus datos solo para atender esta solicitud.
              </p>
              {errors.form && <p className="text-sm text-red-400 sm:col-span-2">{errors.form}</p>}
            </div>
          )}

          <div className="mt-10 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-6">
            <button type="button" onClick={back} disabled={step === 0 || pending} className="btn-ghost">
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="btn-gold px-6">
                Continuar <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={pending} className="btn-gold px-6">
                {pending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Enviando…
                  </>
                ) : (
                  <>
                    Enviar solicitud <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Resumen en vivo */}
      <aside className="panel p-5 lg:sticky lg:top-24">
        <p className="text-xs font-semibold tracking-[0.18em] text-white/45 uppercase">Resumen de tu solicitud</p>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-white/45">Evento</dt>
            <dd className="text-right font-medium">{form.eventType ? EVENT_TYPES[form.eventType as keyof typeof EVENT_TYPES] : "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/45">Montaje</dt>
            <dd className="text-right font-medium capitalize">{fmtLocal(form.setupDate)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/45">Inicio</dt>
            <dd className="text-right font-medium capitalize">{fmtLocal(form.eventDate)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/45">Lugar</dt>
            <dd className="text-right font-medium">{location}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/45">Aforo</dt>
            <dd className="text-right font-medium">{form.audience ? `≤ ${Number(form.audience).toLocaleString("es-EC")}` : "—"}</dd>
          </div>
        </dl>
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <p className="text-xs font-semibold text-white/45">Equipos ({form.items.length})</p>
          {form.items.length === 0 ? (
            <p className="mt-2 text-sm text-white/35">Aún no seleccionas equipos.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {form.items.map((i) => {
                const a = assetName(i.assetId);
                return (
                  <li key={i.assetId} className="flex justify-between gap-3">
                    <span className="truncate text-white/80">{a?.name ?? "Equipo"}</span>
                    <span className="shrink-0 font-mono text-xs text-white/50">×{i.quantity}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-gold-500/[0.06] p-3 text-xs leading-relaxed text-white/65">
          <Sparkles className="h-4 w-4 shrink-0 text-gold-400" />
          Tu avance se guarda automáticamente en este navegador.
        </p>
      </aside>
    </div>
  );
}
