import { requireUser } from "@/lib/auth";
import { inventoryController } from "@/controllers/admin/inventory.controller";
import { InventoryView } from "@/views/admin/inventory/InventoryView";

export default async function InventarioPage() {
  const user = await requireUser("inventario");
  return <InventoryView {...await inventoryController.index(user)} />;
}
