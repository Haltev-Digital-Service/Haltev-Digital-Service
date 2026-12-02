"use client";

import { Check, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { requestRevisionAction } from "../actions";
import { approveWithUndo } from "./approve-with-undo";

export function ApprovalBar({ itemId, versionId, info, disabled }: {
  itemId: string; versionId: string; info: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const { run, pending } = useAction();
  return (
    <div className="sticky bottom-16 z-20 flex flex-col gap-2 rounded-lg border bg-card p-3 shadow-overlay md:bottom-4 md:flex-row md:items-center md:justify-between">
      <p className="text-[13px] text-muted-foreground">{disabled ? "Hanya Owner yang dapat menyetujui" : info}</p>
      <div className="grid grid-cols-2 gap-2 md:flex">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="lg" disabled={disabled || pending}>
              <MessageSquareWarning /> Minta revisi
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Minta revisi</DialogTitle></DialogHeader>
            <Textarea aria-label="Apa yang perlu diubah?" placeholder="Apa yang perlu diubah?" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
            <DialogFooter>
              <Button
                disabled={!comment.trim() || pending}
                onClick={() =>
                  run(() => requestRevisionAction({ itemId, versionId, comment }), {
                    success: "Permintaan revisi terkirim",
                    onSuccess: () => {
                      setOpen(false);
                      setComment("");
                    },
                  })
                }
              >
                Kirim permintaan revisi
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button size="lg" disabled={disabled || pending} onClick={() => approveWithUndo(run, [{ itemId, versionId }])}>
          <Check /> Approve
        </Button>
      </div>
    </div>
  );
}
