"use client";

import { SendHorizontal } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/shared/use-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fmtRelative, initials } from "@/lib/format";
import { addCommentAction } from "../actions";

export type CommentView = {
  id: string;
  body: string;
  kind: "normal" | "revision";
  createdAt: Date;
  authorName: string;
  authorEmail: string;
  authorIsAdmin: boolean;
};

export function CommentThread({ comments, itemId, planId }: { comments: CommentView[]; itemId?: string; planId?: string }) {
  const [body, setBody] = useState("");
  const { run, pending } = useAction();
  return (
    <div className="space-y-3">
      {comments.length === 0 && <p className="text-sm text-muted-foreground">Belum ada komentar.</p>}
      {comments.map((c) => {
        const name = c.authorName || c.authorEmail;
        return (
          <div key={c.id} className="flex gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-[11px] text-secondary-foreground">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-sm font-medium">{name}</span>
                <span className="label-mono rounded-sm bg-neutral-tint px-1.5 text-neutral-text">{c.authorIsAdmin ? "Admin" : "Client"}</span>
                {c.kind === "revision" && <span className="label-mono rounded-sm bg-danger-tint px-1.5 text-danger-text">Revisi</span>}
                <span className="text-muted-foreground" suppressHydrationWarning>{fmtRelative(new Date(c.createdAt))}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{c.body}</p>
            </div>
          </div>
        );
      })}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addCommentAction({ itemId, planId, body }), { onSuccess: () => setBody("") });
        }}
      >
        <Textarea aria-label="Tulis komentar" placeholder="Tulis komentar" rows={2} value={body} onChange={(e) => setBody(e.target.value)} />
        <Button type="submit" size="icon" variant="secondary" aria-label="Kirim komentar" disabled={pending || !body.trim()}>
          <SendHorizontal />
        </Button>
      </form>
    </div>
  );
}
