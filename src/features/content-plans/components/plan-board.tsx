"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { ChangedBadge, FormatBadge, StatusDot } from "@/components/shared/badges";
import { Button } from "@/components/ui/button";
import type { ItemView } from "@/features/content-items/service";
import { ReviewList } from "@/features/reviews/components/review-list";
import { FORMAT_LABELS, FORMATS, ITEM_STATUSES, STATUS_LABELS } from "@/lib/constants";
import { calendarWeeks, utcToZonedParts } from "@/lib/dates";
import { fmtDay, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  items: ItemView[];
  period: { start: string; end: string };
  timezone: string;
  itemBase: string;
  canApprove?: boolean;
  pillars: { id: string; name: string }[];
};

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function Cell({ item, timezone, href }: { item: ItemView; timezone: string; href: string }) {
  const cancelled = item.status === "dibatalkan";
  const slot = item.kind === "client_slot";
  return (
    <Link
      href={href}
      className={cn(
        "block space-y-1 rounded-lg bg-surface-2 p-2 hover:shadow-raised",
        slot && "border-[1.5px] border-dashed border-[#86B6FC] bg-transparent",
        cancelled && "bg-card text-muted-foreground",
        item.changedSinceReview && "border-l-[3px] border-l-warning",
      )}
    >
      <span className="flex justify-between text-xs text-muted-foreground">
        {slot ? <span className="flex items-center gap-1"><UserRound className="size-3" />Slot Client</span> : <span />}
        {fmtTime(new Date(item.scheduledAt), timezone)}
      </span>
      <span className={cn("line-clamp-2 text-[13px] leading-[18px] font-medium", slot && "text-muted-foreground italic", cancelled && "line-through")}>
        {item.title}
      </span>
      <span className="flex flex-wrap items-center gap-1">
        {/* ikon disembunyikan agar label muat di sel sempit */}
        <FormatBadge value={item.format} className="max-w-full overflow-hidden !px-1 !tracking-normal [&>svg]:hidden 2xl:[&>svg]:block" />
        <StatusDot value={item.status} />
        {item.changedSinceReview && <ChangedBadge />}
      </span>
      <span className="block text-[11px] text-muted-foreground">{cancelled ? "Dikosongkan" : STATUS_LABELS[item.status]}</span>
    </Link>
  );
}

export function PlanBoard({ items, period, timezone, itemBase, canApprove, pillars }: Props) {
  const [query, setQuery] = useQueryStates({
    view: parseAsStringLiteral(["calendar", "list"]).withDefault("calendar"),
    status: parseAsString.withDefault(""),
    format: parseAsString.withDefault(""),
    pillar: parseAsString.withDefault(""),
  });
  const filtered = items.filter(
    (i) =>
      (!query.status || i.status === query.status) &&
      (!query.format || i.format === query.format) &&
      (!query.pillar || i.pillarId === query.pillar),
  );
  const dayOf = (i: ItemView) => utcToZonedParts(new Date(i.scheduledAt), timezone).date;

  const filter = (key: "status" | "format" | "pillar", label: string, options: [string, string][]) => (
    <select aria-label={label} className="select !w-auto" value={query[key]} onChange={(e) => setQuery({ [key]: e.target.value || null })}>
      <option value="">{label}: semua</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-surface-2 p-1">
          {(["calendar", "list"] as const).map((view) => (
            <Button
              key={view}
              variant="ghost"
              size="sm"
              aria-pressed={query.view === view}
              className={cn("rounded-full", query.view === view && "bg-card shadow-raised")}
              onClick={() => setQuery({ view })}
            >
              {view === "calendar" ? "Kalender" : "Daftar"}
            </Button>
          ))}
        </div>
        {filter("status", "Status", ITEM_STATUSES.map((s) => [s, STATUS_LABELS[s]]))}
        {filter("format", "Format", FORMATS.map((f) => [f, FORMAT_LABELS[f]]))}
        {filter("pillar", "Pilar", pillars.map((p) => [p.id, p.name]))}
      </div>

      {query.view === "list" ? (
        filtered.length ? (
          <ReviewList items={filtered} timezone={timezone} itemBase={itemBase} canApprove={canApprove} />
        ) : (
          <p className="card text-sm text-muted-foreground">Tidak ada konten yang cocok.</p>
        )
      ) : (
        <div className="card !p-3">
          <div className="mb-2 hidden grid-cols-7 gap-2 md:grid">
            {WEEKDAYS.map((d) => <span key={d} className="label-mono text-muted-foreground">{d}</span>)}
          </div>
          <div className="space-y-2">
            {calendarWeeks(period.start, period.end).map((week) => (
              <div key={week[0]} className="grid gap-2 md:grid-cols-7">
                {week.map((day) => {
                  const dayItems = filtered.filter((i) => dayOf(i) === day);
                  const movedAway = items.filter((i) => i.movedFromDate === day && i.status !== "dibatalkan");
                  const outside = day < period.start || day > period.end;
                  const empty = !dayItems.length && !movedAway.length;
                  return (
                    <div key={day} className={cn("min-w-0 space-y-1", empty && "hidden md:block", outside && "opacity-40")}>
                      <p className="text-sm font-medium">{fmtDay(day)}</p>
                      {dayItems.map((item) => (
                        <Cell key={item.id} item={item} timezone={timezone} href={`${itemBase}/${item.id}`} />
                      ))}
                      {movedAway.map((item) => (
                        <Link key={`moved-${item.id}`} href={`${itemBase}/${item.id}`} className="block rounded-lg bg-card p-2 text-xs text-muted-foreground ring-1 ring-border">
                          Dikosongkan, pindah ke {fmtDay(dayOf(item))}
                        </Link>
                      ))}
                      {empty && <div className="h-10 rounded-lg border border-dashed" />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
