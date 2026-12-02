"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/errors";

/** Jalankan Server Action dengan status pending dan toast. */
export function useAction() {
  const [pending, start] = useTransition();
  const run = useCallback(
    <T,>(action: () => Promise<ActionResult<T>>, options: { success?: string; onSuccess?: (data: T) => void } = {}) =>
      start(async () => {
        try {
          const result = await action();
          if (!result.ok) {
            toast.error(result.error.message);
            return;
          }
          if (options.success) toast.success(options.success);
          options.onSuccess?.(result.data);
        } catch {
          toast.error("Gagal terhubung ke server.");
        }
      }),
    [],
  );
  return { run, pending };
}
