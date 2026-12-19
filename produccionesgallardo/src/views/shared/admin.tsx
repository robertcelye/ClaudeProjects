import type { LucideIcon } from "lucide-react";
import { STATUSES } from "@/models/domain/constants";

export function PageHeader({ title, subtitle, eyebrow, children }: { title: string; subtitle?: string; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-wider text-amber-600 uppercase">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Encabezado de tarjeta con icono opcional y acción a la derecha. */
export function CardHeader({ title, icon: Icon, tone = "slate", children }: { title: React.ReactNode; icon?: LucideIcon; tone?: keyof typeof TONES; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
      {Icon && (
        <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <h2 className="min-w-0 flex-1 font-semibold text-slate-900">{title}</h2>
      {children}
    </div>
  );
}

export const TONES = {
  slate: "bg-slate-100 text-slate-600",
  sky: "bg-sky-50 text-sky-600",
  blue: "bg-blue-50 text-blue-600",
  indigo: "bg-indigo-50 text-indigo-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
  violet: "bg-violet-50 text-violet-600",
} as const;

export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-700">{title}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  NUEVO: "bg-sky-50 text-sky-700 ring-sky-600/20",
  IA_RESPONDIDO: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  CITA_AGENDADA: "bg-blue-50 text-blue-700 ring-blue-600/20",
  COTIZACION_ENVIADA: "bg-amber-50 text-amber-800 ring-amber-600/25",
  CONFIRMADO: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  FINALIZADO: "bg-slate-100 text-slate-600 ring-slate-500/20",
  CANCELADO: "bg-red-50 text-red-700 ring-red-600/20",
};

const STATUS_DOT: Record<string, string> = {
  NUEVO: "bg-sky-500",
  IA_RESPONDIDO: "bg-indigo-500",
  CITA_AGENDADA: "bg-blue-500",
  COTIZACION_ENVIADA: "bg-amber-500",
  CONFIRMADO: "bg-emerald-500",
  FINALIZADO: "bg-slate-400",
  CANCELADO: "bg-red-500",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`chip ring-1 ring-inset ${STATUS_STYLE[status] ?? "bg-slate-100 ring-slate-500/20"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] ?? "bg-slate-400"}`} />
      {STATUSES[status as keyof typeof STATUSES] ?? status}
    </span>
  );
}
