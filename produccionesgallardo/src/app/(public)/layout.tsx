import { connection } from "next/server";
import { siteController } from "@/controllers/public/site.controller";
import { PublicShell } from "@/views/public/PublicShell";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  await connection();
  return <PublicShell shell={await siteController.shell()}>{children}</PublicShell>;
}
