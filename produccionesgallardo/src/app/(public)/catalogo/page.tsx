import { connection } from "next/server";
import type { Metadata } from "next";
import { FileCheck2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings, parseBandFormats } from "@/lib/settings";
import { CatalogBrowser } from "./CatalogBrowser";

export const metadata: Metadata = {
  title: "Catálogo técnico y galería",
  description: "Fichas técnicas reales de nuestro inventario propio de audio, pantallas LED, tarimas, estructuras y banda en vivo.",
};

export default async function CatalogoPage({ searchParams }: PageProps<"/catalogo">) {
  await connection();
  const { cat } = await searchParams;
  const [assets, settings] = await Promise.all([
    prisma.asset.findMany({
      where: { active: true, publicVisible: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: { id: true, name: true, category: true, unit: true, description: true, specs: true, imageUrl: true, specSheetUrl: true, recommendedCapacity: true },
    }),
    getSettings(),
  ]);
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div aria-hidden className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_0%,black,transparent_70%)]" />
        <div aria-hidden className="absolute -top-32 left-1/4 h-64 w-[40rem] rounded-full bg-gold-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-12 sm:px-6 lg:px-8">
          <p className="eyebrow">Catálogo técnico</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Equipos y especificaciones</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/60">
            Especificaciones reales de nuestro inventario propio. Planners y clientes corporativos pueden verificar fichas técnicas sin intermediarios.
          </p>
          <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/50">
            <FileCheck2 className="h-4 w-4 text-gold-400" /> {assets.length} equipos con ficha técnica descargable
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CatalogBrowser assets={assets} initial={typeof cat === "string" ? cat : "TODOS"} bandFormats={parseBandFormats(settings.bandFormats)} />
      </div>
    </>
  );
}
