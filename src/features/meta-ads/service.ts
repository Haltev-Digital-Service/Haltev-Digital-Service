import "server-only";
import { parseAccountIds, parseClientAccounts, tokenFor } from "./access";
import {
  toCampaigns,
  toDaily,
  toTopAds,
  toTotals,
  type RawAccount,
  type RawAdSet,
  type RawCampaign,
  type RawInsight,
  type Report,
} from "./report";

// Tahap 1: dibaca langsung dari Meta Marketing API (hanya GET) dengan cache di memori.

const HOST = "https://graph.facebook.com/";

export class MetaApiError extends Error {}

export function metaConfig() {
  return {
    enabled: process.env.DATA_SOURCE === "meta",
    token: process.env.META_ACCESS_TOKEN ?? "",
    userToken: process.env.META_USER_TOKEN ?? "",
    version: process.env.META_API_VERSION || "v24.0",
    accountIds: parseAccountIds(process.env.META_AD_ACCOUNT_IDS),
    clientAccounts: parseClientAccounts(process.env.META_CLIENT_ACCOUNTS),
    cacheMs: (Number(process.env.META_CACHE_MINUTES) || 15) * 60_000,
  };
}

async function request<T>(url: string, token: string): Promise<T> {
  // Token dikirim lewat header agar tidak ikut tercatat bersama URL.
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  const body = await response.json();
  if (!response.ok || body.error) {
    const message: string = body.error?.message ?? response.statusText;
    throw new MetaApiError(
      message.includes("NOT grant")
        ? "Token belum punya izin ads_read untuk ad account ini."
        : `${message} (kode ${body.error?.code ?? response.status})`,
    );
  }
  return body as T;
}

function endpoint(path: string, params: Record<string, string>) {
  return `${HOST}${metaConfig().version}/${path}?${new URLSearchParams(params)}`;
}

async function list<T>(path: string, params: Record<string, string>, token: string): Promise<T[]> {
  const rows: T[] = [];
  let url: string | undefined = endpoint(path, { limit: "200", ...params });
  while (url?.startsWith(HOST)) {
    const page: { data: T[]; paging?: { next?: string } } = await request(url, token);
    rows.push(...page.data);
    url = page.paging?.next;
  }
  return rows;
}

export function getAccount(accountId: string) {
  const url = endpoint(accountId, { fields: "id,name,currency,timezone_name" });
  return request<RawAccount>(url, tokenFor(metaConfig(), accountId));
}

const cache = new Map<string, { expires: number; report: Promise<Report> }>();

export function getReport(accountId: string, from: string, to: string): Promise<Report> {
  const key = `${accountId}|${from}|${to}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.report;
  for (const [old, entry] of cache) if (entry.expires <= Date.now()) cache.delete(old);
  const report = loadReport(accountId, from, to);
  cache.set(key, { expires: Date.now() + metaConfig().cacheMs, report });
  report.catch(() => cache.delete(key));
  return report;
}

async function loadReport(accountId: string, from: string, to: string): Promise<Report> {
  const time_range = JSON.stringify({ since: from, until: to });
  const metrics = "spend,impressions,reach,inline_link_clicks,actions";
  const token = tokenFor(metaConfig(), accountId);
  const read = <T>(edge: string, params: Record<string, string>) => list<T>(`${accountId}/${edge}`, params, token);
  const insights = (params: Record<string, string>) => read<RawInsight>("insights", { time_range, ...params });

  const [account, totals, daily, campaigns, adSets, campaignRows, adRows] = await Promise.all([
    getAccount(accountId),
    insights({ fields: metrics }),
    insights({ fields: "spend,actions", time_increment: "1" }),
    read<RawCampaign>("campaigns", {
      fields: "id,name,objective,effective_status,daily_budget,lifetime_budget",
    }),
    read<RawAdSet>("adsets", { fields: "campaign_id,optimization_goal,daily_budget,effective_status" }),
    insights({ level: "campaign", fields: `campaign_id,campaign_name,objective,${metrics}` }),
    insights({ level: "ad", fields: "ad_id,ad_name,campaign_name,spend,actions" }),
  ]);

  const topAds = await Promise.all(
    toTopAds(adRows).map(async (ad) => {
      // Gambar hanya pelengkap: kegagalannya tidak boleh menggagalkan laporan.
      const thumbnailUrl = await request<{ creative?: { thumbnail_url?: string } }>(
        endpoint(ad.id, { fields: "creative{thumbnail_url}" }),
        token,
      )
        .then((detail) => detail.creative?.thumbnail_url ?? null)
        .catch(() => null);
      return { ...ad, thumbnailUrl };
    }),
  );

  return {
    account: { id: account.id, name: account.name, currency: account.currency },
    from,
    to,
    fetchedAt: new Date().toISOString(),
    totals: toTotals(totals[0]),
    daily: toDaily(daily, from, to),
    campaigns: toCampaigns(campaigns, adSets, campaignRows, account.currency),
    topAds,
  };
}
