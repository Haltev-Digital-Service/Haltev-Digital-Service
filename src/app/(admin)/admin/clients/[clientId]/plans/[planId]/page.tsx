import { notFound } from "next/navigation";
import { PlanView } from "@/features/content-plans/components/plan-view";
import { getPlanDetail } from "@/features/content-plans/service";
import { assertUuid, requireAdmin } from "@/lib/auth";

export default async function AdminPlanPage({ params }: { params: Promise<{ clientId: string; planId: string }> }) {
  const { clientId, planId } = await params;
  const detail = await getPlanDetail(await requireAdmin(), assertUuid(planId));
  if (!detail || detail.plan.clientId !== clientId) notFound();
  return <PlanView detail={detail} role="admin" itemBase={`/admin/clients/${clientId}/content`} />;
}
