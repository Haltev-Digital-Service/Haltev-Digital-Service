"use server";

import { z } from "zod";
import { getSession } from "@/lib/auth";
import { allowedAccounts, tokenFor } from "./access";
import type { Report } from "./report";
import { getAccount, getReport, MetaApiError, metaConfig } from "./service";

type AccountOption = { id: string; name: string };

export type MetaAdsResponse =
  | { state: "demo"; reason: string }
  | { state: "unlinked" }
  | { state: "error"; message: string; accountId?: string; accounts?: AccountOption[] }
  | { state: "ok"; accountId: string; accounts: AccountOption[]; report: Report };

const isoDate = z.iso.date();
const input = z
  .object({ clientId: z.string().min(1).optional(), accountId: z.string().optional(), from: isoDate, to: isoDate })
  .refine(({ from, to }) => from <= to && Date.parse(to) - Date.parse(from) <= 366 * 86_400_000);

// Server function bisa dipanggil langsung lewat POST, dan beranda demo tidak punya login server.
// Karena itu di luar `next dev` data asli hanya untuk sesi admin Supabase.
// Pemisahan per client lewat `clientId` hanya simulasi demo: nilainya dikirim oleh browser.
async function mayReadLiveData() {
  if (process.env.NODE_ENV === "development") return true;
  const session = await getSession().catch(() => null);
  return Boolean(session?.isAdmin);
}

export async function loadMetaAds(request: z.input<typeof input>): Promise<MetaAdsResponse> {
  const config = metaConfig();
  if (!config.enabled) return { state: "demo", reason: "DATA_SOURCE belum diatur ke meta." };
  if (!(await mayReadLiveData())) return { state: "demo", reason: "Data asli hanya untuk admin yang sudah login." };

  const parsed = input.safeParse(request);
  if (!parsed.success) return { state: "error", message: "Rentang tanggal tidak valid (maksimal 1 tahun)." };
  const { clientId, from, to } = parsed.data;

  const allowed = allowedAccounts(config, clientId);
  if (clientId && !allowed.length) return { state: "unlinked" };
  if (!allowed.length || !tokenFor(config, parsed.data.accountId ?? allowed[0])) return { state: "error", message: "Token atau ad account Meta belum diisi." };

  const accountId = parsed.data.accountId ?? allowed[0];
  // Hanya akun yang didaftarkan untuk peminta ini, sekalipun token bisa membaca akun lain.
  if (!allowed.includes(accountId)) return { state: "error", message: "Ad account tidak terdaftar." };

  // Daftar pilihan tetap dikirim saat gagal, supaya bisa pindah ke akun lain.
  const accounts: AccountOption[] =
    allowed.length > 1
      ? await Promise.all(
          allowed.map(async (id) => {
            const name = await getAccount(id).then((account) => account.name, () => id);
            const owner = config.clientAccounts.find((link) => link.accountId === id)?.clientId;
            return { id, name: owner ? `${name} · client ${owner}` : name };
          }),
        )
      : [];

  try {
    return { state: "ok", accountId, accounts, report: await getReport(accountId, from, to) };
  } catch (error) {
    console.error("Meta Ads:", error instanceof Error ? error.message : error);
    return {
      state: "error",
      accountId,
      accounts,
      message: error instanceof MetaApiError ? error.message : "Tidak bisa menghubungi Meta. Coba lagi.",
    };
  }
}
