"use client";

import Link from "next/link";
import { useState } from "react";
import { ChangedBadge, FormatBadge, StatusBadge } from "@/components/shared/badges";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { ItemView } from "@/features/content-items/service";
import { fmtDateTime } from "@/lib/format";
import { approveWithUndo } from "./approve-with-undo";

/** Daftar konten; `canApprove` menampilkan checkbox untuk bulk approve (Owner). */
export function ReviewList({ items, timezone, itemBase, canApprove }: {
  items: ItemView[]; timezone: string; itemBase: string; canApprove?: boolean;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const { run, pending } = useAction();
  const approvable = (i: ItemView) => canApprove && i.status === "menunggu_review_brief" && i.currentVersionId;
  const chosen = items.filter((i) => approvable(i) && selected.includes(i.id));

  return (
    <div className="space-y-2">
      <ul className="card divide-y !p-0">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            {canApprove && (
              <Checkbox
                aria-label={`Pilih ${item.title}`}
                disabled={!approvable(item)}
                checked={selected.includes(item.id)}
                onCheckedChange={(on) => setSelected((s) => (on ? [...s, item.id] : s.filter((id) => id !== item.id)))}
              />
            )}
            <Link href={`${itemBase}/${item.id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="w-36 shrink-0 text-[13px] text-muted-foreground">{fmtDateTime(new Date(item.scheduledAt), timezone)}</span>
              <span className="min-w-40 flex-1 truncate text-sm font-medium">{item.title}</span>
              <FormatBadge value={item.format} />
              <StatusBadge value={item.status} />
              {item.changedSinceReview && <ChangedBadge />}
            </Link>
          </li>
        ))}
      </ul>
      {chosen.length > 0 && (
        <div className="sticky bottom-20 z-20 mx-auto flex w-fit items-center gap-3 rounded-full border bg-card py-2 pr-2 pl-4 shadow-overlay md:bottom-4">
          <span className="text-sm">{chosen.length} dipilih</span>
          <Button
            disabled={pending}
            onClick={() =>
              approveWithUndo(run, chosen.map((i) => ({ itemId: i.id, versionId: i.currentVersionId! })), () => setSelected([]))
            }
          >
            Approve semua
          </Button>
        </div>
      )}
    </div>
  );
}
