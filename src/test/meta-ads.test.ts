import { describe, expect, it } from "vitest";
import { allowedAccounts, parseClientAccounts, tokenFor } from "@/features/meta-ads/access";
import { createUnlockToken, isUnlockToken, UNLOCK_SECONDS } from "@/features/meta-ads/unlock";
import { toCampaigns, toDaily, toTopAds, toTotals } from "@/features/meta-ads/report";

const actions = (values: Record<string, number>) =>
  Object.entries(values).map(([action_type, value]) => ({ action_type, value: String(value) }));

describe("laporan Meta Ads", () => {
  it("tidak menjumlahkan nama aksi yang duplikat", () => {
    const totals = toTotals({
      spend: "1000",
      impressions: "200",
      inline_link_clicks: "4",
      actions: actions({ lead: 10, "onsite_conversion.lead_grouped": 10, "offsite_search_add_meta_leads": 10 }),
    });
    expect(totals).toMatchObject({ leads: 10, costPerLead: 100, chats: 0, costPerChat: null, ctr: 2, cpc: 250 });
  });

  it("mengisi hari tanpa data dengan nol", () => {
    expect(toDaily([{ date_start: "2026-11-02", spend: "5" }], "2026-11-01", "2026-11-03").map((d) => d.spend)).toEqual([
      0, 5, 0,
    ]);
  });

  it("menentukan jenis hasil dari ad set dan budget dari ad set bila kampanye tidak punya", () => {
    const [campaign] = toCampaigns(
      [{ id: "1", name: "A", objective: "OUTCOME_LEADS", effective_status: "ACTIVE" }],
      [{ campaign_id: "1", optimization_goal: "CONVERSATIONS", daily_budget: "25000", effective_status: "ACTIVE" }],
      [{ campaign_id: "1", spend: "600", actions: actions({ "onsite_conversion.messaging_conversation_started_7d": 3 }) }],
      "IDR",
    );
    expect(campaign.results).toEqual([{ type: "chat", value: 3, cost: 200 }]);
    expect(campaign.budget).toEqual({ amount: 25000, period: "hari", fromAdSets: true });
  });

  it("memakai tujuan kampanye untuk kampanye yang sudah tidak ada di daftar", () => {
    const [campaign] = toCampaigns([], [], [{ campaign_id: "9", objective: "OUTCOME_LEADS", spend: "10" }], "USD");
    expect(campaign).toMatchObject({ status: "Diarsipkan", results: [{ type: "lead", value: 0, cost: null }] });
  });

  it("mengurutkan iklan menurut lead lalu chat, tanpa iklan kosong", () => {
    const ads = toTopAds([
      { ad_id: "a", actions: actions({ lead: 1 }) },
      { ad_id: "b", actions: actions({ lead: 5 }) },
      { ad_id: "c", spend: "99" },
    ]);
    expect(ads.map((ad) => ad.id)).toEqual(["b", "a"]);
  });
});

describe("hak akses Meta Ads", () => {
  const config = { accountIds: ["act_1"], clientAccounts: parseClientAccounts("bestkids:2, salah-format") };

  it("memakai token pribadi hanya untuk akun client", () => {
    const tokens = { token: "sistem", userToken: "pribadi", accountIds: ["act_1"] };
    expect([tokenFor(tokens, "act_1"), tokenFor(tokens, "act_2")]).toEqual(["sistem", "pribadi"]);
    expect(tokenFor({ ...tokens, userToken: "" }, "act_2")).toBe("sistem");
  });

  it("admin melihat semua akun", () => {
    expect(allowedAccounts(config)).toEqual(["act_1", "act_2"]);
  });

  it("client hanya melihat akunnya sendiri", () => {
    expect(allowedAccounts(config, "bestkids")).toEqual(["act_2"]);
    expect(allowedAccounts(config, "kopi-senja")).toEqual([]);
  });
});

describe("kunci admin Meta Ads", () => {
  const password = "kata-sandi-uji-panjang";
  const token = createUnlockToken(password, 0);

  it("hanya menerima token asli yang belum kedaluwarsa", () => {
    expect(isUnlockToken(token, password, 1)).toBe(true);
    expect(isUnlockToken(token, password, UNLOCK_SECONDS * 1000 + 1)).toBe(false);
    expect(isUnlockToken(token, "kata-sandi-lain-panjang", 1)).toBe(false);
    expect(isUnlockToken(`9999999999999.${token.split(".")[1]}`, password, 1)).toBe(false);
    expect(isUnlockToken(undefined, password, 1)).toBe(false);
  });
});
