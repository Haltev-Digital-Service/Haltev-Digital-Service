import { Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { listClientsOverview } from "@/features/clients/service";
import { requireAdmin } from "@/lib/auth";

export default async function ClientsPage() {
  const clients = await listClientsOverview(await requireAdmin());
  return (
    <>
      <PageHeader title="Client">
        <Button asChild><Link href="/admin/clients/new"><Plus /> Tambah client</Link></Button>
      </PageHeader>
      {!clients.length ? (
        <EmptyState title="Belum ada client" description="Tambahkan client pertama." />
      ) : (
        <ul className="card divide-y !p-0">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-surface-2">
                <span className="text-sm font-medium">{c.name}</span>
                <span className="text-[13px] text-muted-foreground">
                  {c.waitingReview} menunggu · {c.needsRevision} revisi
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
