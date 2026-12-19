import { requireUser } from "@/lib/auth";
import { dashboardController } from "@/controllers/admin/dashboard.controller";
import { DashboardView } from "@/views/admin/dashboard/DashboardView";

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser("dashboard");
  const { denegado } = await searchParams;
  return <DashboardView userName={user.name} denied={Boolean(denegado)} vm={await dashboardController.index()} />;
}
