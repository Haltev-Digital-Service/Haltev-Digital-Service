"use client";

import { toast } from "sonner";
import type { useAction } from "@/components/shared/use-action";
import { approveAction, undoApprovalAction } from "../actions";

/** Approve tanpa dialog konfirmasi; toast "Urungkan" 5 detik (DESIGN-SYSTEM §8.10). */
export function approveWithUndo(
  run: ReturnType<typeof useAction>["run"],
  items: { itemId: string; versionId: string }[],
  onDone?: () => void,
) {
  run(() => approveAction({ items }), {
    onSuccess: ({ decisionIds }) => {
      onDone?.();
      toast.success(items.length > 1 ? `${items.length} brief disetujui` : "Brief disetujui", {
        duration: 5000,
        action: {
          label: "Urungkan",
          onClick: async () => {
            const result = await undoApprovalAction({ decisionIds });
            if (result.ok) toast.success("Persetujuan diurungkan");
            else toast.error(result.error.message);
          },
        },
      });
    },
  });
}
