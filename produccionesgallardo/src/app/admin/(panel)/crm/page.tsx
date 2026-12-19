import { requireUser } from "@/lib/auth";
import { crmController } from "@/controllers/admin/crm.controller";
import { CrmView } from "@/views/admin/crm/CrmView";

export default async function CrmPage() {
  await requireUser("crm");
  return <CrmView cards={await crmController.board()} />;
}
