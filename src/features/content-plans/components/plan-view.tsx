import { Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { CommentThread } from "@/features/comments/components/comment-thread";
import { ItemFormSheet } from "@/features/content-items/components/item-form";
import type { Role } from "@/lib/constants";
import { fmtRange } from "@/lib/format";
import type { getPlanDetail } from "../service";
import { PlanBoard } from "./plan-board";
import { DuplicatePlanDialog, PlanFormDialog, SendPlanButton } from "./plan-dialogs";
import { PlanSummary } from "./plan-summary";
import { ShootSchedule } from "./shoot-schedule";

export function PlanView({ detail, role, itemBase }: {
  detail: NonNullable<Awaited<ReturnType<typeof getPlanDetail>>>;
  role: Role;
  itemBase: string;
}) {
  const { plan, items, timezone, master, clientName } = detail;
  const isAdmin = role === "admin";
  const period = { start: plan.periodStart, end: plan.periodEnd };
  return (
    <>
      <PageHeader
        title={plan.title}
        description={`${clientName} · ${fmtRange(plan.periodStart, plan.periodEnd)} ${plan.periodEnd.slice(0, 4)}${plan.status === "draft" ? " · Draft, belum terlihat client" : ""}`}
      >
        {isAdmin && (
          <>
            <DuplicatePlanDialog clientId={plan.clientId} planId={plan.id} title={plan.title} />
            <PlanFormDialog
              clientId={plan.clientId}
              plan={plan}
              trigger={<Button variant="outline"><Pencil /> Ubah plan</Button>}
            />
            <ItemFormSheet
              planId={plan.id}
              timezone={timezone}
              period={period}
              pillars={master.pillars}
              funnelStages={master.funnelStages}
              trigger={<Button variant="secondary"><Plus /> Tambah konten</Button>}
            />
            <SendPlanButton planId={plan.id} drafts={items.filter((i) => i.status === "draft").length} />
          </>
        )}
      </PageHeader>
      <PlanSummary items={items} notes={plan.summaryNotes} />
      <PlanBoard
        items={items}
        period={period}
        timezone={timezone}
        itemBase={itemBase}
        canApprove={role === "owner"}
        pillars={master.pillars}
      />
      <ShootSchedule
        planId={plan.id}
        days={detail.shootDays}
        items={items.map((i) => ({ id: i.id, title: i.title }))}
        itemBase={itemBase}
        canEdit={isAdmin}
      />
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Komentar plan</h2>
        <CommentThread comments={detail.comments} planId={plan.id} />
      </section>
    </>
  );
}
