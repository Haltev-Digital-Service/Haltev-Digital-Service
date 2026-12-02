import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { listClientsOverview } from "@/features/clients/service";
import { requireAdmin } from "@/lib/auth";
import { fmtNumber } from "@/lib/format";

export default async function AdminHome() {
  const clients = await listClientsOverview(await requireAdmin());
  return (
    <>
      <PageHeader title="Ringkasan" description="Semua client" />
      {!clients.length && (
        <EmptyState title="Belum ada client" description="Tambahkan client pertama untuk mulai menyusun content plan.">
          <Button asChild><Link href="/admin/clients/new">Tambah client</Link></Button>
        </EmptyState>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {clients.map((c) => (
          <Link key={c.id} href={`/admin/clients/${c.id}`} className="card space-y-3 hover:shadow-raised">
            <h2 className="text-lg font-semibold">{c.name}</h2>
            <p className="text-[13px] text-muted-foreground">{c.activePlan ? c.activePlan.title : "Belum ada plan terkirim"}</p>
            <dl className="grid grid-cols-2 divide-x">
              <div>
                <dt className="text-[13px] text-muted-foreground">Menunggu review</dt>
                <dd className="text-[22px] font-medium">{fmtNumber(c.waitingReview)}</dd>
              </div>
              <div className="pl-4">
                <dt className="text-[13px] text-muted-foreground">Revisi diminta</dt>
                <dd className="text-[22px] font-medium">{fmtNumber(c.needsRevision)}</dd>
              </div>
            </dl>
          </Link>
        ))}
      </div>
    </>
  );
}
