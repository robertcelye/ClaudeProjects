import { connection } from "next/server";
import type { Metadata } from "next";
import { catalogController } from "@/controllers/public/catalog.controller";
import { CatalogView } from "@/views/public/catalog/CatalogView";

export const metadata: Metadata = {
  title: "Catálogo técnico y galería",
  description: "Fichas técnicas reales de nuestro inventario propio de audio, pantallas LED, tarimas, estructuras y banda en vivo.",
};

export default async function CatalogoPage({ searchParams }: PageProps<"/catalogo">) {
  await connection();
  const { cat } = await searchParams;
  return <CatalogView {...await catalogController.index(typeof cat === "string" ? cat : undefined)} />;
}
