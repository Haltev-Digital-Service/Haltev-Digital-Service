import {
  Ban, CalendarClock, CalendarX, CircleCheck, CircleDashed, Clapperboard, Clock, GalleryHorizontal, Hammer, Hand,
  Image as ImageIcon, MessageSquareWarning, PencilLine, Send, TriangleAlert,
} from "lucide-react";
import { FORMAT_LABELS, STATUS_LABELS, type ContentFormat, type ItemStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "warning" | "danger" | "info" | "success";

const tone: Record<Tone, string> = {
  neutral: "bg-neutral-tint text-neutral-text",
  warning: "bg-warning-tint text-warning-text",
  danger: "bg-danger-tint text-danger-text",
  info: "bg-info-tint text-info-text",
  success: "bg-success-tint text-success-text",
};
const dot: Record<Tone, string> = {
  neutral: "bg-neutral", warning: "bg-warning", danger: "bg-danger", info: "bg-info", success: "bg-success",
};

const status: Record<ItemStatus, [Tone, React.ElementType]> = {
  draft: ["neutral", PencilLine],
  menunggu_review_brief: ["warning", Clock],
  revisi_brief: ["danger", MessageSquareWarning],
  brief_disetujui: ["success", CircleCheck],
  produksi: ["info", Hammer],
  menunggu_review_preview: ["warning", Clock],
  revisi_preview: ["danger", MessageSquareWarning],
  terjadwal: ["info", CalendarClock],
  tayang: ["success", Send],
  perlu_posting_manual: ["warning", Hand],
  gagal_publish: ["danger", TriangleAlert],
  terlewat: ["danger", CalendarX],
  dibatalkan: ["neutral", Ban],
};

const base = "label-mono inline-flex items-center gap-1 rounded-sm px-2 py-0.5";

export function StatusBadge({ value, className }: { value: ItemStatus; className?: string }) {
  const [group, Icon] = status[value];
  return (
    <span className={cn(base, tone[group], className)}>
      <Icon className="size-3" aria-hidden />
      {STATUS_LABELS[value]}
    </span>
  );
}

export function StatusDot({ value }: { value: ItemStatus }) {
  return (
    <span className={cn("inline-block size-2 shrink-0 rounded-full", dot[status[value][0]])} title={STATUS_LABELS[value]}>
      <span className="sr-only">{STATUS_LABELS[value]}</span>
    </span>
  );
}

const format: Record<ContentFormat, [string, React.ElementType]> = {
  reels: ["bg-fmt-reels-tint text-fmt-reels-text", Clapperboard],
  carousel: ["bg-fmt-carousel-tint text-fmt-carousel-text", GalleryHorizontal],
  static: ["bg-fmt-static-tint text-fmt-static-text", ImageIcon],
  story: ["bg-fmt-story-tint text-fmt-story-text", CircleDashed],
};

export function FormatBadge({ value, className }: { value: ContentFormat; className?: string }) {
  const [classes, Icon] = format[value];
  return (
    <span className={cn(base, classes, className)}>
      <Icon className="size-3" aria-hidden />
      {FORMAT_LABELS[value]}
    </span>
  );
}

export function ChangedBadge() {
  return <span className={cn(base, tone.warning)}>Berubah</span>;
}

export function TagBadge({ children }: { children: React.ReactNode }) {
  return <span className="label-mono rounded-sm border border-[#B8D4FF] px-2 py-0.5 text-info-text dark:border-border">{children}</span>;
}
