import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { can, ROLES } from "@/lib/constants";
import { Logo } from "@/components/Logo";
import { logout } from "../login/actions";
import { MobileNav, Nav } from "./Nav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items = [
    { href: "/admin", label: "Tablero", perm: "dashboard" as const },
    { href: "/admin/calendario", label: "Calendario", perm: "calendario" as const },
    { href: "/admin/crm", label: "CRM Solicitudes", perm: "crm" as const },
    { href: "/admin/inventario", label: "Inventario", perm: "inventario" as const },
    { href: "/admin/configuracion", label: "Configuración", perm: "configuracion" as const },
  ].filter((i) => can(user.role, i.perm));
  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const userCard = (
    <div className="border-t border-white/[0.08] pt-4">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-xs font-bold text-ink-950">{initials}</span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-white/45">{ROLES[user.role]}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <Link href="/" target="_blank" className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-2 text-white/60 hover:bg-white/[0.05] hover:text-white">
          <ExternalLink className="h-3.5 w-3.5" /> Ver sitio
        </Link>
        <form action={logout}>
          <button className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-2 text-white/60 hover:bg-white/[0.05] hover:text-white">
            <LogOut className="h-3.5 w-3.5" /> Salir
          </button>
        </form>
      </div>
    </div>
  );
  const brand = (
    <Link href="/admin" className="text-[13px]">
      <Logo />
    </Link>
  );

  return (
    <div className="admin-surface min-h-screen lg:flex">
      <aside className="no-print hidden bg-ink-950 p-4 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:self-start">
        <div className="mb-8 px-1 pt-1">{brand}</div>
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.2em] text-white/30 uppercase">Operación</p>
        <Nav items={items} />
        <div className="mt-auto">{userCard}</div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <MobileNav items={items} header={brand} footer={userCard} />
          <Link href="/admin" className="text-[13px] text-slate-900">
            <Logo />
          </Link>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-[11px] font-bold text-ink-950" title={`${user.name} · ${ROLES[user.role]}`}>
            {initials}
          </span>
        </div>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
