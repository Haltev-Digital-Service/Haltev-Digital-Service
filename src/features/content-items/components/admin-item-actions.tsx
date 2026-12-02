"use client";

import { Ban, Copy, Hammer, Send } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PRODUCTION_LABELS, PRODUCTION_STATUSES, type ItemStatus, type ProductionStatus } from "@/lib/constants";
import { cancelItemAction, duplicateItemAction, setProductionStatusAction, startProductionAction, submitItemAction } from "../actions";
import { canTransition } from "../machine";

export function AdminItemActions({ itemId, status, productionStatus, planSent }: {
  itemId: string; status: ItemStatus; productionStatus: ProductionStatus; planSent: boolean;
}) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2">
      {planSent && canTransition(status, "SUBMIT_BRIEF", "admin") && (
        <Button disabled={pending} onClick={() => run(() => submitItemAction({ itemId }), { success: "Brief dikirim" })}>
          <Send /> {status === "revisi_brief" ? "Kirim ulang" : "Kirim untuk review"}
        </Button>
      )}
      {canTransition(status, "START_PRODUCTION", "admin") && (
        <Button disabled={pending} onClick={() => run(() => startProductionAction({ itemId }), { success: "Masuk produksi" })}>
          <Hammer /> Mulai produksi
        </Button>
      )}
      {status === "produksi" && (
        <select
          aria-label="Status produksi"
          className="select !w-auto"
          disabled={pending}
          value={productionStatus}
          onChange={(e) => run(() => setProductionStatusAction({ itemId, productionStatus: e.target.value }))}
        >
          {PRODUCTION_STATUSES.map((v) => <option key={v} value={v}>{PRODUCTION_LABELS[v]}</option>)}
        </select>
      )}
      <Button variant="ghost" disabled={pending} onClick={() => run(() => duplicateItemAction({ itemId }), { success: "Konten diduplikasi sebagai draft" })}>
        <Copy /> Duplikasi
      </Button>
      {canTransition(status, "CANCEL", "admin") && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" disabled={pending}><Ban /> Batalkan</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Batalkan konten?</DialogTitle>
              <DialogDescription>Tidak bisa diurungkan. Konten tetap tercatat di riwayat.</DialogDescription>
            </DialogHeader>
            <Textarea aria-label="Alasan pembatalan" placeholder="Alasan pembatalan" value={reason} onChange={(e) => setReason(e.target.value)} />
            <DialogFooter>
              <Button
                variant="destructive"
                disabled={!reason.trim() || pending}
                onClick={() => run(() => cancelItemAction({ itemId, reason }), { success: "Konten dibatalkan", onSuccess: () => setOpen(false) })}
              >
                Batalkan konten
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
