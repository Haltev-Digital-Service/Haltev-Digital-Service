// Mengubah jawaban mentah Meta Marketing API menjadi laporan yang dipakai layar Meta Ads.
// Fungsi murni (tanpa jaringan) supaya bisa diuji.

export type ResultType = "lead" | "chat" | "landing_page_view" | "link_click" | "engagement" | "reach" | "purchase";

export const RESULT_LABEL: Record<ResultType, string> = {
  lead: "Lead",
  chat: "Chat dimulai",
  landing_page_view: "Landing page view",
  link_click: "Klik link",
  engagement: "Interaksi post",
  reach: "Jangkauan",
  purchase: "Pembelian",
};

// Meta mengirim peristiwa yang sama dengan banyak nama (lead, onsite_conversion.lead_grouped,
// offsite_*_add_meta_leads, ...). Ambil satu nama per jenis; jangan pernah menjumlahkan semuanya.
const ACTION_TYPE: Record<Exclude<ResultType, "reach">, string> = {
  lead: "lead",
  chat: "onsite_conversion.messaging_conversation_started_7d",
  landing_page_view: "landing_page_view",
  link_click: "link_click",
  engagement: "post_engagement",
  purchase: "purchase",
};

const GOAL_RESULT: Record<string, ResultType> = {
  LEAD_GENERATION: "lead",
  QUALITY_LEAD: "lead",
  CONVERSATIONS: "chat",
  LANDING_PAGE_VIEWS: "landing_page_view",
  LINK_CLICKS: "link_click",
  POST_ENGAGEMENT: "engagement",
  REACH: "reach",
  OFFSITE_CONVERSIONS: "purchase",
  VALUE: "purchase",
};

// Dipakai bila ad set kampanye tidak ikut terambil (misalnya sudah diarsipkan).
const OBJECTIVE_RESULT: Record<string, ResultType> = {
  OUTCOME_LEADS: "lead",
  OUTCOME_ENGAGEMENT: "engagement",
  OUTCOME_TRAFFIC: "link_click",
  OUTCOME_AWARENESS: "reach",
  OUTCOME_SALES: "purchase",
  LINK_CLICKS: "link_click",
  MESSAGES: "chat",
};

const OBJECTIVE_LABEL: Record<string, string> = {
  OUTCOME_LEADS: "Leads",
  OUTCOME_ENGAGEMENT: "Engagement",
  OUTCOME_TRAFFIC: "Traffic",
  OUTCOME_AWARENESS: "Awareness",
  OUTCOME_SALES: "Sales",
  OUTCOME_APP_PROMOTION: "Promosi aplikasi",
  LINK_CLICKS: "Traffic",
  MESSAGES: "Pesan",
};

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Aktif",
  PAUSED: "Dijeda",
  ARCHIVED: "Diarsipkan",
  DELETED: "Dihapus",
  IN_PROCESS: "Diproses",
  WITH_ISSUES: "Bermasalah",
};

// Budget dari API memakai satuan terkecil mata uang; mata uang ini tidak punya pecahan.
const WHOLE_UNIT_CURRENCIES = ["CLP", "COP", "CRC", "HUF", "ISK", "IDR", "JPY", "KRW", "PYG", "TWD", "VND"];

export type RawAction = { action_type: string; value: string };
export type RawInsight = {
  spend?: string;
  impressions?: string;
  reach?: string;
  inline_link_clicks?: string;
  actions?: RawAction[];
  date_start?: string;
  campaign_id?: string;
  campaign_name?: string;
  objective?: string;
  ad_id?: string;
  ad_name?: string;
};
export type RawCampaign = {
  id: string;
  name: string;
  objective?: string;
  effective_status?: string;
  daily_budget?: string;
  lifetime_budget?: string;
};
export type RawAdSet = { campaign_id: string; optimization_goal?: string; daily_budget?: string; effective_status?: string };
export type RawAccount = { id: string; name: string; currency: string; timezone_name?: string };

export type Totals = {
  spend: number;
  impressions: number;
  reach: number;
  linkClicks: number;
  ctr: number | null;
  cpc: number | null;
  leads: number;
  costPerLead: number | null;
  chats: number;
  costPerChat: number | null;
};
export type CampaignResult = { type: ResultType; value: number; cost: number | null };
export type Campaign = {
  id: string;
  name: string;
  objective: string;
  status: string;
  budget: { amount: number; period: "hari" | "total"; fromAdSets: boolean } | null;
  spend: number;
  impressions: number;
  linkClicks: number;
  ctr: number | null;
  results: CampaignResult[];
};
export type Day = { date: string; spend: number; leads: number; chats: number };
export type TopAd = {
  id: string;
  name: string;
  campaign: string;
  spend: number;
  leads: number;
  chats: number;
  thumbnailUrl: string | null;
};
export type Report = {
  account: { id: string; name: string; currency: string };
  from: string;
  to: string;
  fetchedAt: string;
  totals: Totals;
  daily: Day[];
  campaigns: Campaign[];
  topAds: TopAd[];
};

const num = (value: string | undefined) => Number(value ?? 0) || 0;
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

export function actionValue(row: RawInsight | undefined, type: Exclude<ResultType, "reach">) {
  return num(row?.actions?.find((action) => action.action_type === ACTION_TYPE[type])?.value);
}

export function toTotals(row: RawInsight | undefined): Totals {
  const spend = num(row?.spend);
  const impressions = num(row?.impressions);
  const linkClicks = num(row?.inline_link_clicks);
  const leads = actionValue(row, "lead");
  const chats = actionValue(row, "chat");
  const ctr = ratio(linkClicks, impressions);
  return {
    spend,
    impressions,
    reach: num(row?.reach),
    linkClicks,
    ctr: ctr === null ? null : ctr * 100,
    cpc: ratio(spend, linkClicks),
    leads,
    costPerLead: ratio(spend, leads),
    chats,
    costPerChat: ratio(spend, chats),
  };
}

/** Meta tidak mengirim hari tanpa penayangan, jadi diisi nol agar grafik tidak melompat. */
export function toDaily(rows: RawInsight[], from: string, to: string): Day[] {
  const byDate = new Map(rows.map((row) => [row.date_start, row]));
  const days: Day[] = [];
  for (let time = Date.parse(`${from}T00:00:00Z`); time <= Date.parse(`${to}T00:00:00Z`); time += 86_400_000) {
    const date = new Date(time).toISOString().slice(0, 10);
    const row = byDate.get(date);
    days.push({ date, spend: num(row?.spend), leads: actionValue(row, "lead"), chats: actionValue(row, "chat") });
  }
  return days;
}

function resultsFor(row: RawInsight | undefined, goals: string[], objective: string): CampaignResult[] {
  const fromGoals = goals.flatMap((goal) => GOAL_RESULT[goal] ?? []);
  const fallback = OBJECTIVE_RESULT[objective];
  const types = [...new Set(fromGoals.length ? fromGoals : fallback ? [fallback] : [])];
  const results = types.map((type) => {
    const value = type === "reach" ? num(row?.reach) : actionValue(row, type);
    return { type, value, cost: ratio(num(row?.spend), value) };
  });
  // Ad set lama dengan tujuan lain tidak perlu tampil sebagai baris nol.
  const filled = results.filter((result) => result.value > 0);
  return filled.length ? filled : results.slice(0, 1);
}

function budgetFor(campaign: RawCampaign | undefined, adSets: RawAdSet[], currency: string): Campaign["budget"] {
  const unit = WHOLE_UNIT_CURRENCIES.includes(currency) ? 1 : 100;
  if (num(campaign?.daily_budget)) return { amount: num(campaign?.daily_budget) / unit, period: "hari", fromAdSets: false };
  if (num(campaign?.lifetime_budget))
    return { amount: num(campaign?.lifetime_budget) / unit, period: "total", fromAdSets: false };
  const running = adSets.filter((set) => set.effective_status === "ACTIVE");
  const total = (running.length ? running : adSets).reduce((sum, set) => sum + num(set.daily_budget), 0);
  return total ? { amount: total / unit, period: "hari", fromAdSets: true } : null;
}

export function toCampaigns(
  campaigns: RawCampaign[],
  adSets: RawAdSet[],
  insights: RawInsight[],
  currency: string,
): Campaign[] {
  const known = new Map(campaigns.map((campaign) => [campaign.id, campaign]));
  const rows = new Map(insights.map((row) => [row.campaign_id!, row]));
  return [...new Set([...known.keys(), ...rows.keys()])]
    .map((id) => {
      const campaign = known.get(id);
      const row = rows.get(id);
      const sets = adSets.filter((set) => set.campaign_id === id);
      const objective = campaign?.objective ?? row?.objective ?? "";
      // Kampanye yang punya insight tetapi tidak ada di daftar sudah diarsipkan atau dihapus.
      const status = campaign?.effective_status ?? "ARCHIVED";
      const impressions = num(row?.impressions);
      const linkClicks = num(row?.inline_link_clicks);
      const ctr = ratio(linkClicks, impressions);
      return {
        id,
        name: campaign?.name ?? row?.campaign_name ?? id,
        objective: OBJECTIVE_LABEL[objective] ?? objective,
        status: STATUS_LABEL[status] ?? status,
        budget: budgetFor(campaign, sets, currency),
        spend: num(row?.spend),
        impressions,
        linkClicks,
        ctr: ctr === null ? null : ctr * 100,
        results: resultsFor(row, sets.flatMap((set) => set.optimization_goal ?? []), objective),
      };
    })
    .sort((a, b) => b.spend - a.spend);
}

/** Diurutkan menurut lead, lalu chat. Keduanya tidak dijumlahkan. */
export function toTopAds(rows: RawInsight[], limit = 3): Omit<TopAd, "thumbnailUrl">[] {
  return rows
    .map((row) => ({
      id: row.ad_id!,
      name: row.ad_name ?? row.ad_id!,
      campaign: row.campaign_name ?? "",
      spend: num(row.spend),
      leads: actionValue(row, "lead"),
      chats: actionValue(row, "chat"),
    }))
    .filter((ad) => ad.leads > 0 || ad.chats > 0)
    .sort((a, b) => b.leads - a.leads || b.chats - a.chats || a.spend - b.spend)
    .slice(0, limit);
}
