import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Bot, CalendarDays, KanbanSquare, PackageCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { StageScene } from "@/components/StageScene";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingreso al panel" };

const FEATURES = [
  { Icon: KanbanSquare, text: "Pipeline comercial de solicitudes" },
  { Icon: CalendarDays, text: "Calendario de citas y montajes" },
  { Icon: PackageCheck, text: "Inventario con disponibilidad real" },
  { Icon: Bot, text: "Asistente IA por WhatsApp" },
];

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden p-12 lg:flex">
        <StageScene />
        <Logo tagline className="text-[15px]" />
        <div className="max-w-md">
          <h2 className="font-display text-4xl leading-tight font-bold tracking-tight">Toda la operación de tus eventos, en un solo panel.</h2>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/75">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] ring-1 ring-white/10">
                  <Icon className="h-4 w-4 text-gold-400" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/35">Acceso exclusivo para el equipo interno.</p>
      </aside>
      <main className="flex flex-col justify-center bg-ink-900 px-6 py-12 sm:px-12 lg:border-l lg:border-white/[0.08]">
        <div className="mx-auto w-full max-w-sm">
          <div className="lg:hidden">
            <Logo className="text-[15px]" />
          </div>
          <h1 className="mt-10 font-display text-2xl font-bold tracking-tight lg:mt-0">Ingresa al panel</h1>
          <p className="mt-2 mb-8 text-sm text-white/55">Usa tu cuenta del equipo de Producciones Gallardo.</p>
          <LoginForm />
          <Link href="/" className="mt-10 inline-flex items-center gap-1.5 text-sm text-white/45 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Volver al sitio
          </Link>
        </div>
      </main>
    </div>
  );
}
