import { requireUser } from "@/lib/auth";
import { AdminShell } from "@/views/admin/AdminShell";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
