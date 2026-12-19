import { connection } from "next/server";
import type { Metadata } from "next";
import { leadController } from "@/controllers/public/lead.controller";
import { QuoteView } from "@/views/public/quote/QuoteView";

export const metadata: Metadata = { title: "Cotizar y agendar cita" };

export default async function CotizarPage({ searchParams }: PageProps<"/cotizar">) {
  await connection();
  const { equipo } = await searchParams;
  return <QuoteView {...await leadController.form(typeof equipo === "string" ? equipo : undefined)} />;
}
