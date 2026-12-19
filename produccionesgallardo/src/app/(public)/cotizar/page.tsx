import { connection } from "next/server";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { QuoteWizard } from "./QuoteWizard";

export const metadata: Metadata = { title: "Cotizar y agendar cita" };

export default async function CotizarPage({ searchParams }: PageProps<"/cotizar">) {
  await connection();
  const { equipo } = await searchParams;
  const [assets, rules] = await Promise.all([
    prisma.asset.findMany({
      where: { active: true, publicVisible: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, category: true, unit: true, recommendedCapacity: true },
    }),
    prisma.transferRule.findMany({ where: { covered: true, province: "El Oro", NOT: { canton: "Machala" } }, orderBy: { canton: "asc" } }),
  ]);
  return (
    <div className="relative">
      <div aria-hidden className="bg-grid absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="eyebrow">Cotización sin compromiso</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Solicitud de cita y requerimiento</h1>
          <p className="mt-3 text-lg text-white/60">
            4 pasos rápidos. Al finalizar recibirás tu número de ticket y un mensaje por WhatsApp para agendar la reunión técnica.
          </p>
        </div>
        <QuoteWizard assets={assets} cantons={rules.map((r) => r.canton)} preselect={typeof equipo === "string" ? equipo : undefined} />
      </div>
    </div>
  );
}
