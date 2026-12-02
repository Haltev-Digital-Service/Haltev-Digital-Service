import { notFound } from "next/navigation";
import { PlanView } from "@/features/content-plans/components/plan-view";
import { getPlanDetail } from "@/features/content-plans/service";
import { assertUuid, requireMember } from "@/lib/auth";

export default async function PortalPlanPage({ params }: { params: Promise<{ planId: string }> }) {
  const session = await requireMember();
  const detail = await getPlanDetail(session, assertUuid((await params).planId));
  if (!detail) notFound();
  return <PlanView detail={detail} role={session.membership.role} itemBase="/portal/content" />;
}
