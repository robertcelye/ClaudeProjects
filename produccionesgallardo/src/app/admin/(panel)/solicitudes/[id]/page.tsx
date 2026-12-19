import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { requestController } from "@/controllers/admin/request.controller";
import { RequestDetailView } from "@/views/admin/request/RequestDetailView";

export default async function SolicitudPage({ params }: PageProps<"/admin/solicitudes/[id]">) {
  const user = await requireUser("solicitudes");
  const vm = await requestController.show(user, (await params).id);
  if (!vm) notFound();
  return <RequestDetailView {...vm} />;
}
