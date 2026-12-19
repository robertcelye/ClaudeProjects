// Webhook de WhatsApp Cloud API → whatsappWebhookController.
import { after, NextResponse, type NextRequest } from "next/server";
import { whatsappWebhookController } from "@/controllers/webhook/whatsapp.controller";

export async function GET(req: NextRequest) {
  const r = whatsappWebhookController.verify(req.nextUrl.searchParams);
  return new NextResponse(r.body, { status: r.status });
}

export async function POST(req: NextRequest) {
  const r = await whatsappWebhookController.receive(await req.text(), req.headers.get("x-hub-signature-256"));
  // Meta exige responder 200 rápido; el agente responde en segundo plano.
  if (r.toReply.length) after(() => whatsappWebhookController.replyAll(r.toReply));
  return new NextResponse(r.body, { status: r.status, headers: r.status === 200 ? { "Content-Type": "application/json" } : undefined });
}
