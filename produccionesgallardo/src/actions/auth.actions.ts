"use server";
// Adaptador de inicio/cierre de sesión → authController + cookie de sesión.

import { redirect } from "next/navigation";
import { authController } from "@/controllers/admin/auth.controller";
import { createSession, destroySession } from "@/lib/auth";

export async function login(_: string | null, formData: FormData): Promise<string | null> {
  const res = await authController.login(String(formData.get("email") ?? ""), String(formData.get("password") ?? ""));
  if (!res.ok) return res.error;
  await createSession(res.user);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
