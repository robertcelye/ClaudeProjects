import { NextResponse } from "next/server";
import { feedController } from "@/controllers/admin/feed.controller";
import { getSession } from "@/lib/auth";

export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json(await feedController.latest());
}
