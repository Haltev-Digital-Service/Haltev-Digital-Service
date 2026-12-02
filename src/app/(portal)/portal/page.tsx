import { PageHeader } from "@/components/shared/page";
import { PlanList } from "@/features/content-plans/components/plan-list";
import { listPlans } from "@/features/content-plans/service";
import { requireMember } from "@/lib/auth";

export default async function PortalHome() {
  const session = await requireMember();
  const plans = await listPlans(session, session.membership.clientId);
  return (
    <>
      <PageHeader title={`Halo, ${session.fullName}`} description={session.membership.clientName} />
      <PlanList rows={plans.slice(0, 3)} area="portal" />
    </>
  );
}
