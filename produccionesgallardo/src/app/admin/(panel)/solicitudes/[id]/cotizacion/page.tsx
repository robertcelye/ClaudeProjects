import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { requestController } from "@/controllers/admin/request.controller";
import { QuotePrintView } from "@/views/admin/request/QuotePrintView";

export default async function CotizacionPrint({ params }: PageProps<"/admin/solicitudes/[id]/cotizacion">) {
  const user = await requireUser("presupuesto");
  const vm = await requestController.printableQuote(user, (await params).id);
  if (!vm) notFound();
  return <QuotePrintView {...vm} />;
}
