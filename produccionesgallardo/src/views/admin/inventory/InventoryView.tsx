import type { InventoryViewModel } from "@/controllers/admin/inventory.controller";
import { PageHeader } from "@/views/shared/admin";
import { AssetTable, TransferRules } from "./InventoryClient";

export function InventoryView({ canEdit, assets, rules }: InventoryViewModel) {
  return (
    <>
      <PageHeader eyebrow="Logística" title="Inventario y activos propios" subtitle="Alimenta el validador de disponibilidad. Stock operativo = stock total − unidades en mantenimiento." />
      <div className="space-y-6">
        <AssetTable canEdit={canEdit} assets={assets} />
        <TransferRules canEdit={canEdit} rules={rules} />
      </div>
    </>
  );
}
