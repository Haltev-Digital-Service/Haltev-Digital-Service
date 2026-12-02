import Link from "next/link";
import { EmptyState } from "@/components/shared/page";
import { fmtRange } from "@/lib/format";
import type { listPlans } from "../service";

const STATUS = { draft: "Draft", sent: "Terkirim", archived: "Arsip" };

export function PlanList({ rows, area, showClient }: {
  rows: Awaited<ReturnType<typeof listPlans>>; area: "admin" | "portal"; showClient?: boolean;
}) {
  if (!rows.length) {
    return (
      <EmptyState
        title="Belum ada content plan"
        description={area === "admin" ? "Buat plan dari halaman client." : "Plan akan muncul setelah dikirim Haltev."}
      />
    );
  }
  return (
    <ul className="card divide-y !p-0">
      {rows.map(({ plan, clientName }) => (
        <li key={plan.id}>
          <Link
            href={area === "admin" ? `/admin/clients/${plan.clientId}/plans/${plan.id}` : `/portal/plans/${plan.id}`}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-surface-2"
          >
            <span>
              <span className="block text-sm font-medium">{plan.title}</span>
              <span className="text-[13px] text-muted-foreground">
                {showClient ? `${clientName} · ` : ""}{fmtRange(plan.periodStart, plan.periodEnd)}
              </span>
            </span>
            <span className="label-mono text-muted-foreground">{STATUS[plan.status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
