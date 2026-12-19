import { notFound } from "next/navigation";
import { leadController } from "@/controllers/public/lead.controller";
import { ConfirmationView } from "@/views/public/quote/ConfirmationView";

export default async function ConfirmacionPage({ params }: PageProps<"/cotizar/confirmacion/[ticket]">) {
  const vm = await leadController.confirmation((await params).ticket);
  if (!vm) notFound();
  return <ConfirmationView {...vm} />;
}
