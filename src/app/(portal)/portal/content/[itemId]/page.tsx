import { notFound } from "next/navigation";
import { ItemDetail } from "@/features/content-items/components/item-detail";
import { getItemDetail } from "@/features/content-items/service";
import { assertUuid, requireMember } from "@/lib/auth";

export default async function PortalItemPage({ params }: { params: Promise<{ itemId: string }> }) {
  const session = await requireMember();
  const detail = await getItemDetail(session, assertUuid((await params).itemId));
  if (!detail) notFound();
  return <ItemDetail detail={detail} role={session.membership.role} planHref={`/portal/plans/${detail.plan.id}`} />;
}
