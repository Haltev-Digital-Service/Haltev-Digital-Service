import { PageHeader } from "@/components/shared/page";
import { MasterPanel } from "@/features/content-items/components/master-panel";
import { getMaster } from "@/features/content-items/service";
import { requireAdmin } from "@/lib/auth";

export default async function AdminSettings() {
  const master = await getMaster(await requireAdmin());
  return (
    <>
      <PageHeader title="Pengaturan" description="Master data untuk semua client" />
      <div className="grid gap-4 md:grid-cols-2">
        <MasterPanel type="pillar" title="Pilar konten" entries={master.pillars} />
        <MasterPanel type="funnel" title="Tahap funnel" entries={master.funnelStages} />
      </div>
    </>
  );
}
