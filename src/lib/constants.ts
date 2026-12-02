export const ITEM_STATUSES = [
  "draft",
  "menunggu_review_brief",
  "revisi_brief",
  "brief_disetujui",
  "produksi",
  "menunggu_review_preview",
  "revisi_preview",
  "terjadwal",
  "tayang",
  "perlu_posting_manual",
  "gagal_publish",
  "terlewat",
  "dibatalkan",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const STATUS_LABELS: Record<ItemStatus, string> = {
  draft: "Draft",
  menunggu_review_brief: "Menunggu review brief",
  revisi_brief: "Revisi brief",
  brief_disetujui: "Brief disetujui",
  produksi: "Produksi",
  menunggu_review_preview: "Menunggu review preview",
  revisi_preview: "Revisi preview",
  terjadwal: "Terjadwal",
  tayang: "Tayang",
  perlu_posting_manual: "Perlu posting manual",
  gagal_publish: "Gagal publish",
  terlewat: "Terlewat",
  dibatalkan: "Dibatalkan",
};

export const FORMATS = ["reels", "carousel", "static", "story"] as const;
export type ContentFormat = (typeof FORMATS)[number];
export const FORMAT_LABELS: Record<ContentFormat, string> = {
  reels: "Reels",
  carousel: "Carousel",
  static: "Static",
  story: "Story",
};

export const PLATFORMS = ["instagram", "facebook", "threads"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  threads: "Threads",
};

export const PRODUCTION_STATUSES = ["belum_dibuat", "editing", "sudah_dibuat"] as const;
export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];
export const PRODUCTION_LABELS: Record<ProductionStatus, string> = {
  belum_dibuat: "Belum dibuat",
  editing: "Editing",
  sudah_dibuat: "Sudah dibuat",
};

export const ITEM_KINDS = ["haltev", "client_slot"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export const KIND_LABELS: Record<ItemKind, string> = {
  haltev: "Konten Haltev",
  client_slot: "Slot Client",
};

export const ASSET_PROVIDERS = ["haltev", "client"] as const;
export type AssetProvider = (typeof ASSET_PROVIDERS)[number];

export const PLAN_STATUSES = ["draft", "sent", "archived"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const MEMBER_ROLES = ["owner", "staff"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
export type Role = "admin" | MemberRole;
export const ROLE_LABELS: Record<Role, string> = { admin: "Admin", owner: "Owner", staff: "Staf" };

export const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"] as const;
export const TIMEZONE_LABELS: Record<(typeof TIMEZONES)[number], string> = {
  "Asia/Jakarta": "WIB (GMT+7)",
  "Asia/Makassar": "WITA (GMT+8)",
  "Asia/Jayapura": "WIT (GMT+9)",
};
