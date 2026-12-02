import { Plus, Settings } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { getClient } from "@/features/clients/service";
import { PlanFormDialog } from "@/features/content-plans/components/plan-dialogs";
import { PlanList } from "@/features/content-plans/components/plan-list";
import { listPlans } from "@/features/content-plans/service";
import { assertUuid, requireAdmin } from "@/lib/auth";

export default async function ClientOverview({ params }: { params: Promise<{ clientId: string }> }) {
  const clientId = assertUuid((await params).clientId);
  const session = await requireAdmin();
  const client = await getClient(session, clientId);
  if (!client) notFound();
  const plans = await listPlans(session, clientId);
  return (
    <>
      <PageHeader title={client.name} description="Content plan">
        <Button variant="outline" asChild>
          <Link href={`/admin/clients/${clientId}/settings`}><Settings /> Profil & tim</Link>
        </Button>
        <PlanFormDialog clientId={clientId} trigger={<Button><Plus /> Buat content plan</Button>} />
      </PageHeader>
      <PlanList rows={plans} area="admin" />
    </>
  );
}
