import type { ItemView } from "@/features/content-items/service";
import { BRIEF_APPROVED_STATUSES } from "@/features/content-items/machine";
import { FORMAT_LABELS, FORMATS } from "@/lib/constants";
import { fmtNumber } from "@/lib/format";

export function PlanSummary({ items, notes }: { items: ItemView[]; notes: string }) {
  const active = items.filter((i) => i.status !== "dibatalkan");
  const pillars = Object.entries(
    active.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.pillarName]: (acc[i.pillarName] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const stats: [string, number][] = [
    ["Total konten", active.length],
    ...FORMATS.map((f): [string, number] => [FORMAT_LABELS[f], active.filter((i) => i.format === f).length]),
  ];

  const approved = active.filter((i) => BRIEF_APPROVED_STATUSES.includes(i.status)).length;
  const waiting = active.filter((i) => i.status === "menunggu_review_brief").length;
  const revising = active.filter((i) => i.status === "revisi_brief").length;
  const width = (n: number) => ({ width: `${active.length ? (n / active.length) * 100 : 0}%` });

  return (
    <section className="card space-y-4">
      <h2 className="text-lg font-semibold">Ringkasan plan</h2>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="text-[22px] font-medium tabular-nums">{fmtNumber(value)}</dd>
          </div>
        ))}
      </dl>
      <div>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-surface-2">
          <span className="bg-success" style={width(approved)} />
          <span className="bg-warning" style={width(waiting)} />
          <span className="bg-danger" style={width(revising)} />
        </div>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          {approved} dari {active.length} brief disetujui · {waiting} menunggu · {revising} revisi
        </p>
      </div>
      {pillars.length > 0 && (
        <p className="text-sm">
          <span className="text-muted-foreground">Pilar: </span>
          {pillars.map(([name, n]) => `${name} ${n}`).join(" · ")}
        </p>
      )}
      {notes && (
        <div className="rounded-lg bg-surface-2 p-3 text-sm whitespace-pre-wrap">{notes}</div>
      )}
    </section>
  );
}
