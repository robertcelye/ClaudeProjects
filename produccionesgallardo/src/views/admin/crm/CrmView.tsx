import type { KanbanCard } from "@/controllers/admin/crm.controller";
import { PageHeader } from "@/views/shared/admin";
import { Kanban } from "./Kanban";

export function CrmView({ cards }: { cards: KanbanCard[] }) {
  return (
    <>
      <PageHeader eyebrow="Comercial" title="CRM de solicitudes" subtitle="Pipeline comercial: mueve cada solicitud según su avance." />
      <Kanban initial={cards} />
    </>
  );
}
