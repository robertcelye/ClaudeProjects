import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { settingsController } from "@/controllers/admin/settings.controller";
import { SettingsView } from "@/views/admin/settings/SettingsView";

export default async function ConfiguracionPage() {
  const me = await requireUser("configuracion");
  const [vm, h] = await Promise.all([settingsController.index(me), headers()]);
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  return <SettingsView meId={me.id} origin={origin} vm={vm} />;
}
