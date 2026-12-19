import type { Metadata } from "next";
import { LoginView } from "@/views/admin/auth/LoginView";

export const metadata: Metadata = { title: "Ingreso al panel" };

export default function LoginPage() {
  return <LoginView />;
}
