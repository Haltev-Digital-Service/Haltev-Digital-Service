"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fmtRelative } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { markReadAction } from "../actions";

type Item = {
  id: string;
  clientId: string | null;
  payload: { title: string; itemId?: string; planId?: string };
  readAt: string | null;
  createdAt: string;
};

const KEY = ["notifications"];

function href(area: "admin" | "portal", n: Item) {
  const { itemId, planId } = n.payload;
  const root = area === "admin" ? `/admin/clients/${n.clientId}` : "/portal";
  if (itemId) return `${root}/content/${itemId}`;
  if (planId) return `${root}/plans/${planId}`;
  return `/${area}`;
}

export function NotificationBell({ userId, area }: { userId: string; area: "admin" | "portal" }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data, isError, isPending } = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<{ items: Item[]; unread: number }> => {
      const response = await fetch("/api/notifications");
      if (!response.ok) throw new Error("gagal");
      return response.json();
    },
    refetchInterval: 60_000, // cadangan bila Realtime terputus
  });

  useEffect(() => {
    const supabase = supabaseBrowser();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let cancelled = false;
    // Token login harus terpasang sebelum subscribe. Tanpa ini channel bergabung
    // sebagai tamu dan RLS menahan semua notifikasi.
    void supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel = supabase
        .channel(`notifications:${userId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => {
          queryClient.invalidateQueries({ queryKey: KEY });
          router.refresh();
        })
        .subscribe();
    });
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [userId, queryClient, router]);

  const markRead = async (ids: string[]) => {
    await markReadAction({ ids });
    await queryClient.invalidateQueries({ queryKey: KEY });
  };

  const items = data?.items ?? [];
  const today = new Date().toDateString();
  const groups = [
    ["Hari ini", items.filter((n) => new Date(n.createdAt).toDateString() === today)],
    ["Sebelumnya", items.filter((n) => new Date(n.createdAt).toDateString() !== today)],
  ] as const;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative bg-card" aria-label={`Notifikasi, ${data?.unread ?? 0} belum dibaca`}>
          <Bell />
          {!!data?.unread && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70svh] w-[min(380px,92vw)] overflow-y-auto p-2">
        <div className="flex items-center justify-between px-2 py-1">
          <h2 className="font-semibold">Notifikasi</h2>
          {!!data?.unread && <Button variant="ghost" size="sm" onClick={() => markRead([])}>Tandai semua dibaca</Button>}
        </div>
        {isPending && <p className="p-3 text-sm text-muted-foreground">Memuat…</p>}
        {isError && <p className="p-3 text-sm text-danger-text">Notifikasi gagal dimuat.</p>}
        {data && items.length === 0 && <p className="p-3 text-sm text-muted-foreground">Belum ada notifikasi.</p>}
        {groups.map(([label, list]) =>
          list.length ? (
            <div key={label}>
              <p className="label-mono px-2 pt-2 pb-1 text-muted-foreground">{label}</p>
              {list.map((n) => (
                <Link
                  key={n.id}
                  href={href(area, n)}
                  onClick={() => {
                    setOpen(false);
                    if (!n.readAt) void markRead([n.id]);
                  }}
                  className="flex gap-2 rounded-md p-2 hover:bg-surface-2"
                >
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", !n.readAt && "bg-primary")} />
                  <span className="min-w-0">
                    <span className={cn("block text-sm", !n.readAt && "font-medium")}>{n.payload.title}</span>
                    <span className="text-xs text-muted-foreground">{fmtRelative(new Date(n.createdAt))}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : null,
        )}
      </PopoverContent>
    </Popover>
  );
}
