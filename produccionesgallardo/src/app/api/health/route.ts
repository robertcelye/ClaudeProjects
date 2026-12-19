import { NextResponse } from "next/server";
import { healthController } from "@/controllers/system/health.controller";

// Chequeo de salud para Docker / balanceadores: app viva y base de datos accesible.
export async function GET() {
  const r = await healthController.check();
  return NextResponse.json(r.body, { status: r.status });
}
