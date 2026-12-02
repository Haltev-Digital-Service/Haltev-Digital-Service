import { PageHeader } from "@/components/shared/page";
import { PlanList } from "@/features/content-plans/components/plan-list";
import { listPlans } from "@/features/content-plans/service";
import { requireAdmin } from "@/lib/auth";

export default async function AdminPlans() {
  const plans = await listPlans(await requireAdmin());
  return (
    <>
      <PageHeader title="Content plan" description="Semua client" />
      <PlanList rows={plans} area="admin" showClient />
    </>
  );
}
