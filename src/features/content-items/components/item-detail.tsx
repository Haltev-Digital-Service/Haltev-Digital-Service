import { Pencil } from "lucide-react";
import Link from "next/link";
import { ChangedBadge, StatusBadge, TagBadge } from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ACTIVITY_LABELS } from "@/features/activity/labels";
import { CommentThread } from "@/features/comments/components/comment-thread";
import { ApprovalBar } from "@/features/reviews/components/approval-bar";
import type { Role } from "@/lib/constants";
import { FORMAT_LABELS, KIND_LABELS, PLATFORM_LABELS, PRODUCTION_LABELS } from "@/lib/constants";
import { fmtDateTime, fmtDay } from "@/lib/format";
import type { getItemDetail, getMaster } from "../service";
import { BRIEF_FIELD_LABELS, changedFields } from "../snapshot";
import { AdminItemActions } from "./admin-item-actions";
import { ItemFormSheet } from "./item-form";
import { VersionHistory } from "./version-history";

type Detail = NonNullable<Awaited<ReturnType<typeof getItemDetail>>>;
type Master = Awaited<ReturnType<typeof getMaster>>;

function Block({ title, children, className = "bg-card shadow-card dark:border" }: {
  title: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`rounded-lg p-4 ${className}`}>
      <h2 className="label-mono mb-2 text-muted-foreground">{title}</h2>
      <div className="text-sm whitespace-pre-wrap">{children}</div>
    </section>
  );
}

export function ItemDetail({ detail, role, planHref, master }: {
  detail: Detail; role: Role; planHref: string; master?: Master;
}) {
  const { item, plan, timezone, versions, comments, activity, decisions } = detail;
  const isAdmin = role === "admin";
  const assets = item.neededAssets.split("\n").map((l) => l.trim()).filter(Boolean);
  const latest = versions[0];
  const changed = item.changedSinceReview && versions[1] ? changedFields(versions[1].snapshot, latest.snapshot) : [];
  const reviewing = item.status === "menunggu_review_brief";

  return (
    <div className="space-y-4">
      <Link href={planHref} className="text-sm text-primary">← {plan.title}</Link>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-mono rounded-sm bg-secondary px-2 py-1 text-secondary-foreground">
            {fmtDateTime(new Date(item.scheduledAt), timezone)}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {FORMAT_LABELS[item.format]} · {item.pillarName} · {item.funnelStageName}
          </span>
          <StatusBadge value={item.status} />
          {item.changedSinceReview && <ChangedBadge />}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
        <div className="flex flex-wrap gap-2">
          {item.kind === "client_slot" && <TagBadge>{KIND_LABELS.client_slot}</TagBadge>}
          {item.series && <TagBadge>{item.series}</TagBadge>}
          <TagBadge>Produksi: {PRODUCTION_LABELS[item.productionStatus]}</TagBadge>
        </div>
        {item.movedFromDate && (
          <p className="text-sm text-warning-text">Dipindah dari {fmtDay(item.movedFromDate)}: {item.moveReason}</p>
        )}
        {item.status === "dibatalkan" && <p className="text-sm text-muted-foreground">Dibatalkan: {item.cancelReason}</p>}
        {changed.length > 0 && (
          <p className="border-l-[3px] border-warning pl-3 text-sm">
            Berubah dari v{versions[1].version}: {changed.map((f) => BRIEF_FIELD_LABELS[f]).join(", ")}
          </p>
        )}
      </header>

      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          <AdminItemActions itemId={item.id} status={item.status} productionStatus={item.productionStatus} planSent={plan.status === "sent"} />
          {master && ["draft", "menunggu_review_brief", "revisi_brief", "brief_disetujui", "produksi"].includes(item.status) && (
            <ItemFormSheet
              planId={plan.id}
              item={item}
              timezone={timezone}
              period={{ start: plan.periodStart, end: plan.periodEnd }}
              pillars={master.pillars}
              funnelStages={master.funnelStages}
              trigger={<Button variant="secondary"><Pencil /> Ubah</Button>}
            />
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Block title="Visual">{item.visualDescription}</Block>
          {assets.length > 0 && (
            <Block title={`Aset yang dibutuhkan${item.assetProvider ? ` · disediakan ${item.assetProvider === "client" ? "Client" : "Haltev"}` : ""}`}>
              <ul className="list-disc pl-5">{assets.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </Block>
          )}
          {item.companionContent && <Block title="Konten pendamping">{item.companionContent}</Block>}
        </div>
        <div className="space-y-4">
          <Block title="Caption & CTA">{item.caption || <span className="text-muted-foreground">Belum diisi</span>}</Block>
          {item.clientNote && <Block title="Catatan untuk client" className="border border-[#B8D4FF] dark:border-border">{item.clientNote}</Block>}
          <Block title="Platform">{item.platforms.map((p) => PLATFORM_LABELS[p]).join(", ")}</Block>
        </div>
      </div>

      {reviewing && !isAdmin && latest && (
        <ApprovalBar
          itemId={item.id}
          versionId={latest.id}
          info={`Versi ${latest.version} · dikirim ${fmtDateTime(new Date(latest.createdAt), timezone)}`}
          disabled={role !== "owner"}
        />
      )}

      <div className="card">
        <Tabs defaultValue="comments">
          <TabsList>
            <TabsTrigger value="comments">Komentar</TabsTrigger>
            <TabsTrigger value="versions">Riwayat versi</TabsTrigger>
            <TabsTrigger value="activity">Aktivitas</TabsTrigger>
          </TabsList>
          <TabsContent value="comments" className="pt-3">
            <CommentThread comments={comments} itemId={item.id} />
          </TabsContent>
          <TabsContent value="versions" className="space-y-4 pt-3">
            <VersionHistory versions={versions} timezone={timezone} />
            {decisions.length > 0 && (
              <ul className="space-y-1 border-t pt-3 text-sm">
                {decisions.map((d) => (
                  <li key={d.id}>
                    {d.decision === "approve" ? "Disetujui" : "Revisi diminta"} oleh <b className="font-medium">{d.name}</b> pada{" "}
                    {fmtDateTime(new Date(d.createdAt), timezone)} (v{versions.find((v) => v.id === d.versionId)?.version})
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="activity" className="pt-3">
            <ul className="space-y-2 text-sm">
              {activity.map((a) => (
                <li key={a.id}>
                  <b className="font-medium">{a.actorName || a.actorEmail || "Sistem"}</b> {ACTIVITY_LABELS[a.action] ?? a.action}
                  <span className="block text-xs text-muted-foreground">{fmtDateTime(new Date(a.createdAt), timezone)}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
