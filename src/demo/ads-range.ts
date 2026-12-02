import demoData from "@/demo/data.json";

type Ads = typeof demoData.metaAds;

// Data contoh: total November dari data.json dibagi ke tiap hari dengan bobot tetap,
// sehingga rentang tanggal mana pun bisa dihitung. Rasio (CTR, ROAS, dst.) tidak berubah.
export const ADS_MIN = "2026-09-01";
export const ADS_MAX = "2026-11-30";

const DAY = 86_400_000;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
const weight = (t: number) => {
    const day = Math.round(t / DAY);
    return 1 + 0.2 * Math.sin(day * 1.7) + (0.4 * (t - time(ADS_MIN))) / (time(ADS_MAX) - time(ADS_MIN));
};
const days = (from: string, to: string) =>
    Array.from({ length: Math.round((time(to) - time(from)) / DAY) + 1 }, (_, i) => time(from) + i * DAY);
const sum = (list: number[]) => list.reduce((total, t) => total + weight(t), 0);
const label = (t: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...options }).format(t);

export function adsForRange(base: Ads, from: string, to: string): Ads & { dayCount: number } {
    const range = days(from, to);
    const november = sum(days("2026-11-01", "2026-11-30"));
    const share = sum(range) / november;
    const scale = (value: number) => Math.round(value * share);
    const long: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
    return {
        ...base,
        dayCount: range.length,
        period: `${label(time(from), long)} – ${label(time(to), long)}`,
        summary: {
            ...base.summary,
            spend: scale(base.summary.spend),
            impressions: scale(base.summary.impressions),
            reach: scale(base.summary.reach),
            clicks: scale(base.summary.clicks),
            results: scale(base.summary.results),
        },
        // Grafik menampilkan paling banyak 7 hari terakhir dari rentang yang dipilih.
        daily: range.slice(-7).map((t) => ({
            day: label(t, { day: "numeric", month: "short" }),
            spend: Math.round((base.summary.spend * weight(t)) / november),
            results: Math.round((base.summary.results * weight(t)) / november),
        })),
        campaigns: base.campaigns.map((campaign) => ({
            ...campaign,
            spend: scale(campaign.spend),
            impressions: scale(campaign.impressions),
            clicks: scale(campaign.clicks),
            results: scale(campaign.results),
        })),
        topAds: base.topAds.map((ad) => ({ ...ad, results: scale(ad.results) })),
    };
}
