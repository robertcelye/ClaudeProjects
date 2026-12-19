import { notFound } from "next/navigation";
import { catalogController } from "@/controllers/public/catalog.controller";
import { SpecSheetView } from "@/views/public/catalog/SpecSheetView";

export default async function FichaPage({ params }: PageProps<"/catalogo/ficha/[id]">) {
  const vm = await catalogController.specSheet((await params).id);
  if (!vm) notFound();
  return <SpecSheetView {...vm} />;
}
