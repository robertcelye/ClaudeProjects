"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/views/shared/Logo";
import { WhatsAppIcon } from "@/views/shared/SocialIcons";

const LINKS = [
  { href: "/#soluciones", label: "Soluciones" },
  { href: "/#proceso", label: "Cómo trabajamos" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/#cobertura", label: "Cobertura" },
  { href: "/#faq", label: "Preguntas" },
];

export function SiteHeader({ whatsappHref }: { whatsappHref: string }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`no-print sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || open ? "border-b border-white/[0.08] bg-ink-950/85 backdrop-blur-xl" : "border-b border-transparent bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Producciones Gallardo — inicio" onClick={() => setOpen(false)} className="text-[15px]">
          <Logo />
        </Link>
        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = l.href === "/catalogo" && path.startsWith("/catalogo");
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "text-white" : "text-white/65 hover:text-white"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <a href={whatsappHref} target="_blank" rel="noreferrer" className="btn-ghost hidden px-3 py-2 sm:inline-flex" aria-label="Escríbenos por WhatsApp">
            <WhatsAppIcon className="h-4 w-4 text-emerald-400" />
            <span className="hidden xl:inline">WhatsApp</span>
          </a>
          <Link href="/cotizar" className="btn-gold px-4 py-2" onClick={() => setOpen(false)}>
            <span className="sm:hidden">Cotizar</span>
            <span className="hidden sm:inline">Cotizar y agendar</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-white/80 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="h-[calc(100dvh-4rem)] overflow-y-auto bg-ink-950 border-t border-white/[0.06] px-4 pt-4 pb-10 lg:hidden">
          <div className="flex flex-col">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-white/[0.06] py-4 font-display text-xl font-semibold text-white/90">
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-8 grid gap-3">
            <Link href="/cotizar" onClick={() => setOpen(false)} className="btn-gold py-3.5 text-base">
              Cotizar y agendar cita <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="btn-ghost py-3.5 text-base">
              <WhatsAppIcon className="h-5 w-5 text-emerald-400" /> Escribir por WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
