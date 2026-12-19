"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Download, Music, PlayCircle, Search, Users, X } from "lucide-react";
import { CATEGORIES, CATEGORY_KEYS, type Category } from "@/models/domain/constants";
import type { BandFormat } from "@/models/domain/settings";
import { embedUrl } from "@/views/shared/media";
import { CategoryArt, CATEGORY_UI } from "@/views/shared/CategoryArt";

export interface PublicAsset {
  id: string;
  name: string;
  category: string;
  unit: string;
  description: string;
  specs: string;
  imageUrl: string | null;
  specSheetUrl: string | null;
  recommendedCapacity: string;
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CatalogBrowser({ assets, initial, bandFormats }: { assets: PublicAsset[]; initial: string; bandFormats: BandFormat[] }) {
  const [filter, setFilter] = useState<string>(CATEGORY_KEYS.includes(initial as Category) ? initial : "TODOS");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<PublicAsset | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { TODOS: assets.length };
    for (const a of assets) c[a.category] = (c[a.category] ?? 0) + 1;
    return c;
  }, [assets]);

  const list = useMemo(() => {
    const q = norm(query.trim());
    return assets.filter(
      (a) => (filter === "TODOS" || a.category === filter) && (!q || norm(`${a.name} ${a.description} ${a.specs}`).includes(q)),
    );
  }, [assets, filter, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 mb-8 border-b border-white/[0.06] bg-ink-950/85 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 [scrollbar-width:none]" role="tablist" aria-label="Filtrar por categoría">
            {["TODOS", ...CATEGORY_KEYS].map((k) => {
              const active = filter === k;
              const Icon = k === "TODOS" ? null : CATEGORY_UI[k as Category].Icon;
              return (
                <button
                  key={k}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(k)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active ? "bg-white text-ink-950" : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {k === "TODOS" ? "Todos" : CATEGORIES[k as Category].short}
                  <span className={`rounded-md px-1.5 text-[11px] ${active ? "bg-ink-950/10" : "bg-white/[0.06] text-white/45"}`}>{counts[k] ?? 0}</span>
                </button>
              );
            })}
          </div>
          <label className="relative block lg:w-72">
            <span className="sr-only">Buscar equipo</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/35" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar equipo, modelo o uso…" className="input py-2 pl-10" />
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="panel flex flex-col items-center px-6 py-16 text-center">
          <Search className="h-8 w-8 text-white/25" />
          <p className="mt-4 font-semibold">Sin resultados para “{query}”</p>
          <p className="mt-1 text-sm text-white/50">Prueba con otro término o elige otra categoría.</p>
          <button onClick={() => { setQuery(""); setFilter("TODOS"); }} className="btn-ghost mt-6">Limpiar filtros</button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => {
            const ui = CATEGORY_UI[a.category as Category] ?? CATEGORY_UI.AUDIO;
            const specs = a.specs.split("·").map((s) => s.trim()).filter(Boolean);
            return (
              <button
                key={a.id}
                onClick={() => setOpen(a)}
                className="group panel flex flex-col overflow-hidden text-left transition duration-300 hover:-translate-y-0.5 hover:border-white/20 focus-visible:ring-4 focus-visible:ring-gold-500/30 focus-visible:outline-none"
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b border-white/[0.06] bg-ink-900">
                  {a.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.imageUrl} alt={a.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <CategoryArt category={a.category} className="h-full w-full transition duration-500 group-hover:scale-105" />
                  )}
                  <span className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-ink-950/80 px-2.5 py-1 text-xs font-semibold backdrop-blur ${ui.text}`}>
                    <ui.Icon className="h-3.5 w-3.5" />
                    {CATEGORIES[a.category as Category]?.short}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-lg font-semibold transition group-hover:text-gold-300">{a.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-white/55">{a.description}</p>
                  {specs.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {specs.slice(0, 3).map((s) => (
                        <span key={s} className="max-w-full truncate rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-white/60">{s}</span>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                    {a.recommendedCapacity ? (
                      <p className="flex items-start gap-1.5 text-xs text-white/45">
                        <Users className="mt-px h-3.5 w-3.5 shrink-0" />
                        <span className="line-clamp-2">{a.recommendedCapacity}</span>
                      </p>
                    ) : <span />}
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-white/40 transition group-hover:text-gold-300">
                      Ficha <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {(filter === "TODOS" || filter === "BANDA") && !query && <BandArea formats={bandFormats} />}

      {open && <AssetDialog asset={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function AssetDialog({ asset, onClose }: { asset: PublicAsset; onClose: () => void }) {
  const ui = CATEGORY_UI[asset.category as Category] ?? CATEGORY_UI.AUDIO;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ficha-title"
        className="max-h-[92dvh] w-full max-w-2xl animate-rise overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-850 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[21/9] overflow-hidden border-b border-white/[0.06] bg-ink-900">
          {asset.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={asset.imageUrl} alt={asset.name} className="h-full w-full object-cover" />
          ) : (
            <CategoryArt category={asset.category} className="h-full w-full" />
          )}
          <button onClick={onClose} className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink-950/80 text-white/70 backdrop-blur hover:text-white" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6 sm:p-8">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ui.text}`}>
            <ui.Icon className="h-3.5 w-3.5" /> {CATEGORIES[asset.category as Category]?.label}
          </span>
          <h2 id="ficha-title" className="mt-2 font-display text-2xl font-bold sm:text-3xl">{asset.name}</h2>
          <p className="mt-3 leading-relaxed text-white/65">{asset.description}</p>

          <h3 className="mt-8 text-xs font-semibold tracking-[0.18em] text-white/45 uppercase">Ficha técnica</h3>
          <dl className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08]">
            {asset.specs.split("·").map((s) => s.trim()).filter(Boolean).map((s) => {
              const [k, ...rest] = s.split(":");
              return rest.length ? (
                <div key={s} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-white/50">{k.trim()}</dt>
                  <dd className="text-white/85">{rest.join(":").trim()}</dd>
                </div>
              ) : (
                <div key={s} className="px-4 py-2.5 text-sm text-white/85">{s}</div>
              );
            })}
          </dl>

          {asset.recommendedCapacity && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-gold-500/20 bg-gold-500/[0.05] p-4">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
              <div>
                <p className="text-xs font-semibold tracking-wider text-gold-300 uppercase">Recomendado según aforo</p>
                <p className="mt-1 text-sm text-white/80">{asset.recommendedCapacity}</p>
              </div>
            </div>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={`/cotizar?equipo=${asset.id}`} className="btn-gold flex-1 py-3">
              Incluir en mi cotización <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={asset.specSheetUrl || `/catalogo/ficha/${asset.id}`} target="_blank" rel="noreferrer" className="btn-ghost py-3">
              <Download className="h-4 w-4" /> Ficha técnica PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function BandArea({ formats }: { formats: BandFormat[] }) {
  const [i, setI] = useState(0);
  if (!formats.length) return null;
  const f = formats[Math.min(i, formats.length - 1)];
  const embed = f.videoUrl ? embedUrl(f.videoUrl) : null;
  return (
    <section className="relative mt-20 overflow-hidden rounded-3xl border border-rose-400/15 bg-gradient-to-br from-rose-500/[0.08] via-ink-900 to-ink-900 p-6 sm:p-10">
      <div aria-hidden className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-rose-500/15 blur-3xl" />
      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-rose-300 uppercase">
            <Music className="h-4 w-4" /> Banda en vivo
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold">Área multimedia de la banda</h2>
          <p className="mt-2 text-white/60">Escucha y mira muestras en vivo de cada configuración.</p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-white/[0.08] bg-ink-950/50 p-1" role="tablist">
          {formats.map((b, idx) => (
            <button
              key={b.name}
              role="tab"
              aria-selected={idx === i}
              onClick={() => setI(idx)}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition ${idx === i ? "bg-rose-500 text-white shadow" : "text-white/65 hover:text-white"}`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-8 grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-center">
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
          {embed ? (
            <iframe className="aspect-video w-full" src={embed} title={f.name} allow="encrypted-media; picture-in-picture" allowFullScreen />
          ) : f.videoUrl ? (
            <video className="aspect-video w-full" src={f.videoUrl} controls preload="metadata" />
          ) : (
            <div className="relative flex aspect-video flex-col items-center justify-center gap-3 text-sm text-white/40">
              <CategoryArt category="BANDA" className="absolute inset-0 h-full w-full opacity-60" />
              <PlayCircle className="relative h-12 w-12 text-white/30" />
              <span className="relative">Video de muestra próximamente</span>
            </div>
          )}
        </div>
        <div>
          <h3 className="font-display text-2xl font-semibold">{f.name}</h3>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-rose-300">
            <Users className="h-4 w-4" /> {f.members}
          </p>
          <p className="mt-4 leading-relaxed text-white/70">{f.description}</p>
          {f.audioUrl && <audio className="mt-5 w-full" src={f.audioUrl} controls preload="none" />}
          <Link href="/cotizar" className="btn-gold mt-7">
            Cotizar la banda <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
