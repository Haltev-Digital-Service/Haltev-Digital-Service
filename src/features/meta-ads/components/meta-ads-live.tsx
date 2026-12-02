"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Filter, MessageCircle, Sparkles, Target, TrendingUp, Users } from "lucide-react";
import type { DetailRecord } from "@/demo/dashboard";
import { loadMetaAds, lockMetaAds, unlockMetaAds, type MetaAdsResponse } from "../actions";
import { RESULT_LABEL, type Campaign, type Report } from "../report";

const DAY = 86_400_000;
// Tanggal "hari ini" menurut WIB, bukan UTC.
const jakartaDate = (time: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(time);
const dateLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...options }).format(Date.parse(`${date}T00:00:00Z`));
const count = (value: number) => value.toLocaleString("id-ID");
const compact = (value: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const percent = (value: number | null) =>
  value === null ? "—" : `${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
const moneyFormat = (currency: string) => (value: number | null) =>
  value === null
    ? "—"
    : new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: currency === "IDR" ? 0 : 2 })
        .format(value)
        .replace(/\s/g, "");

type Props = {
  /** Diisi di portal client agar hanya akun milik client itu yang dibaca. Kosong berarti admin. */
  clientId?: string;
  onShowDetails: (record: DetailRecord) => void;
  /** Tampilan data contoh, dipakai bila data asli tidak boleh atau belum diaktifkan. */
  fallback: ReactNode;
};

export function MetaAdsLive({ clientId, onShowDetails, fallback }: Props) {
  const [today] = useState(() => jakartaDate(Date.now()));
  const [query, setQuery] = useState(() => ({
    clientId,
    accountId: undefined as string | undefined,
    from: jakartaDate(Date.now() - 29 * DAY),
    to: today,
  }));
  const [loaded, setLoaded] = useState<{ query: typeof query; response: MetaAdsResponse }>();

  useEffect(() => {
    let stale = false;
    loadMetaAds(query)
      .catch((): MetaAdsResponse => ({ state: "error", message: "Server tidak merespons. Coba lagi." }))
      .then((response) => {
        if (!stale) setLoaded({ query, response });
      });
    return () => {
      stale = true;
    };
  }, [query]);

  const response = loaded?.response;
  const loading = loaded?.query !== query;

  if (response?.state === "demo" && clientId) return fallback;
  if (response?.state === "unlinked")
    return (
      <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground shadow-card">
        Akun Meta Ads belum dihubungkan. Hubungi tim Haltev.
      </p>
    );
  if (response?.state === "demo")
    return (
      <div className="space-y-4">
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Data contoh.</strong> {response.reason}
        </p>
        {response.canUnlock && <UnlockForm onUnlocked={() => setQuery((current) => ({ ...current }))} />}
        {fallback}
      </div>
    );

  const pickDate = (edge: "from" | "to", value: string) => {
    if (!value || value > today) return;
    setQuery((current) => {
      const next = { ...current, [edge]: value };
      return next.from <= next.to ? next : { ...current, from: value, to: value };
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2 text-sm">
        {response && "accounts" in response && response.accounts && response.accounts.length > 1 && (
          <select
            aria-label="Ad account"
            value={query.accountId ?? response.accountId}
            onChange={(event) => setQuery((current) => ({ ...current, accountId: event.target.value }))}
            className="select mr-auto h-9 w-auto"
          >
            {response.accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        )}
        <CalendarDays size={15} />
        {(["from", "to"] as const).map((edge) => (
          <input
            key={edge}
            type="date"
            aria-label={edge === "from" ? "Dari tanggal" : "Sampai tanggal"}
            max={today}
            value={query[edge]}
            onChange={(event) => pickDate(edge, event.target.value)}
            className="select h-9 w-auto"
          />
        ))}
      </div>
      {loading && (
        <p role="status" className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
          Mengambil data dari Meta…
        </p>
      )}
      {!loading && response?.state === "error" && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p className="font-semibold">Data Meta Ads gagal dimuat</p>
          <p className="mt-1">{response.message}</p>
          <button onClick={() => setQuery((current) => ({ ...current }))} className="mt-3 font-medium underline">
            Coba lagi
          </button>
        </div>
      )}
      {!loading && response?.state === "ok" && <ReportView report={response.report} onShowDetails={onShowDetails} />}
      {!loading && !clientId && response?.state === "ok" && response.canLock && (
        <button
          onClick={() => lockMetaAds().then(() => setQuery((current) => ({ ...current })))}
          className="text-xs font-medium text-primary underline"
        >
          Kunci lagi data asli
        </button>
      )}
    </div>
  );
}

function UnlockForm({ onUnlocked }: { onUnlocked: () => void }) {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage("");
        const result = await unlockMetaAds(password).catch(() => ({ ok: false, message: "Server tidak merespons." }));
        setBusy(false);
        if (result.ok) onUnlocked();
        else setMessage(result.message ?? "Gagal membuka data.");
      }}
      className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-4 text-sm shadow-card"
    >
      <label htmlFor="meta-ads-password" className="font-medium">
        Kata sandi admin
      </label>
      <input
        id="meta-ads-password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        className="h-9 rounded-lg border bg-background px-3"
      />
      <button disabled={busy} className="h-9 rounded-lg bg-primary px-4 font-medium text-white disabled:opacity-60">
        {busy ? "Memeriksa…" : "Tampilkan data asli"}
      </button>
      {message && (
        <p role="alert" className="text-red-700">
          {message}
        </p>
      )}
    </form>
  );
}

function ReportView({ report, onShowDetails }: { report: Report; onShowDetails: Props["onShowDetails"] }) {
  const { account, totals } = report;
  const money = moneyFormat(account.currency);
  const long: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  const period = `${dateLabel(report.from, long)} – ${dateLabel(report.to, long)}`;
  const days = report.daily.slice(-7);
  const maxSpend = Math.max(...days.map((day) => day.spend));
  const metrics = [
    {
      label: "Total spend",
      value: money(totals.spend),
      note: `${report.daily.length} hari`,
      icon: TrendingUp,
      tint: "bg-blue-50 text-blue-700",
    },
    {
      label: "Impressions",
      value: compact(totals.impressions),
      note: `${compact(totals.reach)} akun dijangkau`,
      icon: Users,
      tint: "bg-violet-50 text-violet-700",
    },
    {
      label: "Link clicks",
      value: count(totals.linkClicks),
      note: `CTR link ${percent(totals.ctr)}`,
      icon: ArrowRight,
      tint: "bg-cyan-50 text-cyan-700",
    },
    {
      label: "Leads",
      value: count(totals.leads),
      note: `Biaya/lead ${money(totals.costPerLead)}`,
      icon: Target,
      tint: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Chat WA / pesan",
      value: count(totals.chats),
      note: `Biaya/chat ${money(totals.costPerChat)}`,
      icon: MessageCircle,
      tint: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        <div className="flex items-center gap-2">
          <Sparkles size={17} />
          <span>
            <strong>Data langsung dari Meta</strong> · diambil pukul{" "}
            {new Date(report.fetchedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium">{period}</span>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Overview performa</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Akun: {account.name} <span className="mx-1">·</span>
          {account.id} <span className="mx-1">·</span>
          {account.currency}
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map(({ label, value, note, icon: Icon, tint }) => (
          <button
            key={label}
            onClick={() =>
              onShowDetails({
                title: label,
                subtitle: account.name,
                rows: [
                  { label: "Nilai", value },
                  { label: "Catatan", value: note },
                  { label: "Periode", value: period },
                ],
              })
            }
            className="rounded-2xl border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-raised"
          >
            <span className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className={`grid size-8 place-items-center rounded-lg ${tint}`}>
                <Icon size={16} />
              </span>
            </span>
            <span className="mt-4 block text-xl font-semibold tracking-tight">{value}</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">{note}</span>
          </button>
        ))}
      </section>
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.7fr)]">
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <h3 className="font-semibold">Spend harian</h3>
          <p className="mt-1 text-xs text-muted-foreground">Maks. 7 hari terakhir dari rentang</p>
          <div className="mt-6 flex h-48 items-end gap-2 border-b px-1 sm:gap-4">
            {days.map((day) => (
              <div key={day.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative flex h-[145px] w-full items-end justify-center">
                  <div
                    title={`${money(day.spend)} · ${day.leads} lead · ${day.chats} chat`}
                    className="w-full max-w-12 rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-400 transition-opacity group-hover:opacity-80"
                    style={{ height: day.spend ? `${Math.max(8, (day.spend / maxSpend) * 100)}%` : "2px" }}
                  />
                </div>
                <span className="mb-2 text-[10px] text-muted-foreground sm:text-xs">
                  {dateLabel(day.date, { day: "numeric", month: "short" })}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              <span className="mr-1.5 inline-block size-2 rounded-sm bg-primary" />
              Spend
            </span>
            <span>Rata-rata {money(totals.spend / report.daily.length)}/hari</span>
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <h3 className="font-semibold">Ringkasan akun</h3>
          <p className="mt-1 text-xs text-muted-foreground">Total spend akun dibagi tiap jenis hasil</p>
          <div className="mt-5 space-y-4">
            {[
              { label: "Biaya per klik link", value: money(totals.cpc) },
              { label: "CTR link", value: percent(totals.ctr) },
              { label: "Biaya per lead", value: money(totals.costPerLead) },
              { label: "Biaya per chat", value: money(totals.costPerChat) },
            ].map((metric) => (
              <div key={metric.label} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                <span className="text-sm text-muted-foreground">{metric.label}</span>
                <span className="text-sm font-semibold">{metric.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <CampaignTable campaigns={report.campaigns} money={money} onShowDetails={onShowDetails} />
      <section>
        <div className="mb-3">
          <h3 className="font-semibold">Iklan terbaik</h3>
          <p className="mt-1 text-xs text-muted-foreground">Lead terbanyak pada periode ini, lalu chat terbanyak</p>
        </div>
        {report.topAds.length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada iklan yang menghasilkan lead atau chat.</p>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          {report.topAds.map((ad, i) => (
            <button
              key={ad.id}
              onClick={() =>
                onShowDetails({
                  title: ad.name,
                  subtitle: ad.campaign,
                  rows: [
                    { label: "Spend", value: money(ad.spend) },
                    { label: "Lead", value: count(ad.leads) },
                    { label: "Chat dimulai", value: count(ad.chats) },
                  ],
                })
              }
              className="flex gap-3 rounded-2xl border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-raised"
            >
              {ad.thumbnailUrl ? (
                // URL gambar Meta berumur pendek dan domainnya berubah-ubah, jadi tanpa next/image.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ad.thumbnailUrl} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-sm font-bold text-white">
                  0{i + 1}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{ad.name}</span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">{ad.campaign}</span>
                <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span>
                    <strong>{count(ad.leads)}</strong> lead
                  </span>
                  <span>
                    <strong>{count(ad.chats)}</strong> chat
                  </span>
                  <span>
                    <strong>{money(ad.spend)}</strong> spend
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

function CampaignTable({
  campaigns,
  money,
  onShowDetails,
}: {
  campaigns: Campaign[];
  money: (value: number | null) => string;
  onShowDetails: Props["onShowDetails"];
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [objective, setObjective] = useState("");
  const [withoutSpend, setWithoutSpend] = useState(false);
  const visible = campaigns.filter(
    (campaign) =>
      (withoutSpend || campaign.spend > 0) &&
      (!status || campaign.status === status) &&
      (!objective || campaign.objective === objective),
  );
  const budgetLabel = (campaign: Campaign) =>
    campaign.budget
      ? `${money(campaign.budget.amount)}/${campaign.budget.period}${campaign.budget.fromAdSets ? " (ad set)" : ""}`
      : "—";

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
        <div>
          <h3 className="font-semibold">Kampanye</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {visible.length} dari {campaigns.length} kampanye · pilih untuk membuka detail
          </p>
        </div>
        <button
          onClick={() => setFilterOpen((open) => !open)}
          aria-expanded={filterOpen}
          className="rounded-lg border px-3 py-2 text-xs text-muted-foreground hover:bg-surface-2"
        >
          <Filter size={14} className="mr-1 inline" />
          Filter{status || objective ? ` (${[status, objective].filter(Boolean).join(", ")})` : ""}
        </button>
      </div>
      {filterOpen && (
        <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
          {[
            { name: "Status", value: status, set: setStatus, key: "status" as const },
            { name: "Tujuan", value: objective, set: setObjective, key: "objective" as const },
          ].map((filter) => (
            <label key={filter.key} className="flex items-center gap-2 text-xs">
              {filter.name}
              <select value={filter.value} onChange={(event) => filter.set(event.target.value)} className="select h-9 w-auto">
                <option value="">Semua</option>
                {[...new Set(campaigns.map((campaign) => campaign[filter.key]))].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          ))}
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={withoutSpend} onChange={(event) => setWithoutSpend(event.target.checked)} />
            Tampilkan tanpa spend
          </label>
          <button
            onClick={() => {
              setStatus("");
              setObjective("");
              setWithoutSpend(false);
            }}
            className="text-xs font-medium text-primary"
          >
            Reset
          </button>
        </div>
      )}
      {visible.length === 0 && (
        <p className="p-5 text-sm text-muted-foreground">Tidak ada kampanye yang cocok pada periode ini.</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-surface-2 text-xs text-muted-foreground">
            <tr>
              {["Kampanye", "Status", "Spend", "Impressions", "CTR link", "Hasil", "Biaya/hasil"].map((label) => (
                <th key={label} className="px-4 py-3 font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {visible.map((campaign) => (
              <tr
                key={campaign.id}
                onClick={() =>
                  onShowDetails({
                    title: campaign.name,
                    subtitle: campaign.objective,
                    rows: [
                      { label: "Status", value: campaign.status },
                      { label: "Budget", value: budgetLabel(campaign) },
                      { label: "Spend", value: money(campaign.spend) },
                      { label: "Impressions", value: count(campaign.impressions) },
                      { label: "Link clicks", value: count(campaign.linkClicks) },
                      { label: "CTR link", value: percent(campaign.ctr) },
                      ...campaign.results.flatMap((result) => [
                        { label: RESULT_LABEL[result.type], value: count(result.value) },
                        { label: `Biaya per ${RESULT_LABEL[result.type].toLowerCase()}`, value: money(result.cost) },
                      ]),
                    ],
                  })
                }
                className="cursor-pointer hover:bg-surface-2/70"
              >
                <td className="px-4 py-3.5">
                  <p className="font-medium">{campaign.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {campaign.objective} · budget {budgetLabel(campaign)}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${campaign.status === "Aktif" && campaign.spend > 0 ? "bg-success-tint text-success-text" : "bg-surface-2 text-muted-foreground"}`}
                  >
                    {campaign.status === "Aktif" && campaign.spend === 0 ? "Aktif · tanpa spend" : campaign.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">{money(campaign.spend)}</td>
                <td className="px-4 py-3.5">{count(campaign.impressions)}</td>
                <td className="px-4 py-3.5">{percent(campaign.ctr)}</td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  {campaign.results.length === 0 && "—"}
                  {campaign.results.map((result) => (
                    <p key={result.type}>
                      <strong>{count(result.value)}</strong>{" "}
                      <span className="text-xs text-muted-foreground">{RESULT_LABEL[result.type]}</span>
                    </p>
                  ))}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  {campaign.results.length === 0 && "—"}
                  {campaign.results.map((result) => (
                    <p key={result.type}>{money(result.cost)}</p>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
