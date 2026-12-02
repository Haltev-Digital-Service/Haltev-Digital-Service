import { notFound } from "next/navigation";
import { ItemDetail } from "@/features/content-items/components/item-detail";
import { getItemDetail, getMaster } from "@/features/content-items/service";
import { assertUuid, requireAdmin } from "@/lib/auth";

export default async function AdminItemPage({ params }: { params: Promise<{ clientId: string; itemId: string }> }) {
  const { clientId, itemId } = await params;
  const session = await requireAdmin();
  const detail = await getItemDetail(session, assertUuid(itemId));
  if (!detail || detail.item.clientId !== clientId) notFound();
  const master = await getMaster(session, clientId);
  return <ItemDetail detail={detail} role="admin" master={master} planHref={`/admin/clients/${clientId}/plans/${detail.plan.id}`} />;
}
