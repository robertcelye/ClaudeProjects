"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, LayoutDashboard, Menu, Package, Settings, SquareKanban, X, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  calendario: CalendarDays,
  crm: SquareKanban,
  inventario: Package,
  configuracion: Settings,
};

type Item = { href: string; label: string; perm: string };

function Links({ items, onNavigate }: { items: Item[]; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((it) => {
        const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href) || (it.href === "/admin/crm" && path.startsWith("/admin/solicitudes"));
        const Icon = ICONS[it.perm] ?? LayoutDashboard;
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            {active && <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-gold-500" />}
            <Icon className={`h-[18px] w-[18px] ${active ? "text-gold-400" : "text-white/40 group-hover:text-white/70"}`} />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Navegación lateral en escritorio. */
export function Nav({ items }: { items: Item[] }) {
  return <Links items={items} />;
}

/** Botón + panel deslizable para móvil/tablet. */
export function MobileNav({ items, header, footer }: { items: Item[]; header: React.ReactNode; footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu className="h-5 w-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" key={path}>
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 animate-rise flex-col bg-ink-950 p-4 text-white shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              {header}
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/60 hover:text-white" aria-label="Cerrar menú">
                <X className="h-5 w-5" />
              </button>
            </div>
            <Links items={items} onNavigate={() => setOpen(false)} />
            <div className="mt-auto">{footer}</div>
          </div>
        </div>
      )}
    </>
  );
}
