import type { AssetProvider, ContentFormat, ItemKind, Platform } from "../../lib/constants";

/** Isi brief yang dibekukan per versi. Status produksi sengaja tidak termasuk. */
export type BriefSnapshot = {
  kind: ItemKind;
  scheduledAt: string;
  title: string;
  format: ContentFormat;
  platforms: Platform[];
  pillarId: string;
  pillarName: string;
  funnelStageId: string;
  funnelStageName: string;
  visualDescription: string;
  caption: string;
  clientNote: string;
  series: string;
  companionContent: string;
  neededAssets: string;
  assetProvider: AssetProvider | null;
};

export const BRIEF_FIELD_LABELS: Record<keyof BriefSnapshot, string> = {
  kind: "Jenis item",
  scheduledAt: "Tanggal & jam tayang",
  title: "Judul",
  format: "Format",
  platforms: "Platform",
  pillarId: "Pilar",
  pillarName: "Pilar",
  funnelStageId: "Tahap funnel",
  funnelStageName: "Tahap funnel",
  visualDescription: "Deskripsi visual",
  caption: "Caption & CTA",
  clientNote: "Catatan untuk client",
  series: "Seri/kampanye",
  companionContent: "Konten pendamping",
  neededAssets: "Aset yang dibutuhkan",
  assetProvider: "Penanggung jawab aset",
};

// pillarId/funnelStageId diwakili nama-nya saat dibandingkan.
const IGNORED: (keyof BriefSnapshot)[] = ["pillarId", "funnelStageId"];

export function changedFields(before: BriefSnapshot, after: BriefSnapshot): (keyof BriefSnapshot)[] {
  return (Object.keys(after) as (keyof BriefSnapshot)[]).filter((key) => {
    if (IGNORED.includes(key)) return false;
    const normalize = (v: unknown) => JSON.stringify(Array.isArray(v) ? [...v].sort() : v);
    return normalize(before[key]) !== normalize(after[key]);
  });
}
