# ARCHITECTURE — Haltev Digital Service Dashboard

| | |
|---|---|
| **Versi** | 0.1 (1 Des 2026) |
| **Tahap** | **Dummy / prototipe MVP**: semua layanan paket gratis, integrasi Meta bisa berjalan dengan data tiruan |
| **Tim** | 1 developer |
| **Dokumen terkait** | `PRD-Haltev-Digital-Service-Dashboard.md` · `DESIGN-SYSTEM-Haltev.md` |

---

## 1. Prinsip arsitektur

1. **Sederhana dulu.** Satu aplikasi Next.js, satu database, tanpa layanan tambahan yang tidak wajib. Semua berjalan di paket gratis.
2. **Satu bahasa.** Semua logika (UI, aksi, job terjadwal, integrasi Meta) ditulis dalam TypeScript di satu repo. Tidak ada kode terpisah di Edge Functions (Deno).
3. **Data client terisolasi berlapis.** Lapis pertama: pemeriksaan izin di kode. Lapis kedua: RLS di Postgres. Query dari user selalu berjalan dengan identitas user tersebut.
4. **Dipisah per fitur.** Kode dikelompokkan per domain bisnis (plan, review, publishing, report), bukan per jenis file.
5. **Integrasi bisa ditukar.** Meta API diakses lewat satu antarmuka dengan dua driver: `mock` (data tiruan) dan `live` (API asli). Prototipe bisa dibangun dan didemokan tanpa menunggu App Review Meta.

---

## 2. Tech stack

### 2.1 Inti (pilihan user)

| Lapisan | Teknologi | Peran |
|---|---|---|
| Framework | **Next.js** (App Router, TypeScript) | UI, Server Components, Server Actions, Route Handlers, endpoint job |
| Backend-as-a-service | **Supabase** | Postgres, Auth, Storage, Realtime, pg_cron, Vault |
| ORM | **Drizzle ORM** + drizzle-kit | Skema, migrasi, query bertipe (dengan RLS, lihat §5) |
| UI | **Tailwind CSS v4 + shadcn/ui** | Sesuai `DESIGN-SYSTEM` |
| Data client-side | **TanStack Query** | Cache, refetch, invalidasi setelah aksi |
| Form | **React Hook Form** | State form |
| Validasi | **Zod** | Satu skema dipakai form (client) dan Server Action (server) |

### 2.2 Tambahan yang dibutuhkan PRD

| Kebutuhan | Library / layanan | Catatan |
|---|---|---|
| Auth di Next.js | `@supabase/ssr` | Sesi berbasis cookie |
| Skema Zod dari tabel | `drizzle-zod` | Skema dasar, lalu diperluas manual |
| Tabel data | `@tanstack/react-table` | Daftar konten, kampanye |
| Filter di URL | `nuqs` | Filter periode, status, format tersimpan di URL |
| Grafik | Recharts (via komponen Chart shadcn) | Live report |
| Tanggal & zona waktu | `date-fns` + `@date-fns/tz` | Jadwal tayang WIB |
| Diff versi | `diff` (jsdiff) | Version diff brief |
| Upload | `react-dropzone` | Dropzone + progress |
| PDF laporan | `@react-pdf/renderer` | Laporan bulanan, termasuk grafik sederhana berbasis SVG |
| Email undangan & login | Resend (paket gratis) sebagai SMTP Supabase Auth | SMTP bawaan Supabase sangat dibatasi |
| Toast | `sonner` | — |
| Ikon | `lucide-react` | — |
| Font | `geist` | — |
| Validasi env | `zod` (`src/lib/env.ts`) | Aplikasi gagal start bila env kurang |
| Testing ringan | Vitest | Hanya untuk logika kritis (state machine, izin, format) |

> Tidak dipakai di MVP: CI/CD, staging, Sentry, Playwright, state manager global (Zustand/Redux). TanStack Query + URL state sudah cukup.

---

## 3. Gambaran sistem

```mermaid
flowchart LR
    subgraph Browser
        UI[Next.js UI<br/>RSC + Client Components<br/>TanStack Query]
    end

    subgraph Vercel["Vercel (Hobby)"]
        RSC[Server Components]
        SA[Server Actions<br/>mutasi]
        RH[Route Handlers<br/>baca data, PDF, OAuth]
        JOB[/api/jobs/*<br/>endpoint job/]
        SVC[features/*/service<br/>logika bisnis]
        INT[integrations/meta<br/>driver mock | live]
    end

    subgraph Supabase["Supabase (Free)"]
        AUTH[Auth]
        DB[(Postgres + RLS)]
        ST[Storage<br/>bucket media]
        RT[Realtime]
        CRON[pg_cron + pg_net]
        VAULT[Vault<br/>token Meta]
    end

    META[Meta Graph API<br/>IG · FB · Threads · Ads]

    UI --> RSC & SA & RH
    UI -- upload langsung<br/>signed URL --> ST
    UI -- subscribe --> RT
    RSC & SA & RH --> SVC
    SVC --> DB
    JOB --> SVC
    SVC --> INT --> META
    CRON -- HTTP tiap menit --> JOB
    SVC --> VAULT
    AUTH --> DB
    DB --> RT
```

---

## 4. Batasan paket gratis (perlu diketahui sejak awal)

| Layanan | Batas yang berpengaruh | Dampak & penanganan |
|---|---|---|
| **Supabase Free** | DB 500 MB · Storage 1 GB · **maksimal 50 MB per file** | Video Reels harus ≤ 50 MB (kompres dulu). Media dihapus otomatis 30 hari setelah tayang (§9.5). |
| | **Proyek di-pause setelah 7 hari tidak aktif** | Saat di-pause, cron dan publish ikut berhenti. Cukup untuk dummy; untuk dipakai sungguhan perlu paket Pro. |
| | 2 proyek aktif | Cukup untuk 1 proyek "production" + pengembangan lokal via Supabase CLI |
| **Vercel Hobby** | Hanya untuk penggunaan **non-komersial** | OK untuk dummy; pindah ke Pro saat dipakai client sungguhan |
| | Cron bawaan Vercel hanya sekali sehari | Penjadwalan memakai **pg_cron** Supabase, bukan cron Vercel |
| | Batas durasi eksekusi fungsi | Job diproses per batch kecil dan bertahap (§9) |
| **Resend Free** | Kuota email harian/bulanan terbatas | Cukup untuk undangan dan login |
| **Meta** | Izin publish & insights butuh App Review | Gunakan driver `mock` sampai App Review disetujui |

---

## 5. Akses database: Drizzle + RLS

Drizzle terhubung langsung ke Postgres. Supaya RLS tetap berlaku, ada **dua koneksi** dengan aturan ketat.

| Koneksi | Dipakai di | Cara kerja | RLS |
|---|---|---|---|
| `rlsDb(session)` | Semua permintaan dari user (RSC, Server Action, Route Handler) | Setiap query dibungkus transaksi yang menjalankan `set local role authenticated` dan mengisi `request.jwt.claims` dari token user | ✅ Berlaku |
| `adminDb` | **Hanya** `src/jobs/*`, seed, dan operasi Vault | Koneksi role postgres | ❌ Dilewati, dipakai sangat terbatas |

```ts
// src/db/client.ts (ringkas)
export function rlsDb(token: DecodedJwt) {
  return {
    tx<T>(fn: (tx: Tx) => Promise<T>) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('request.jwt.claims', ${JSON.stringify(token)}, true)`);
        await tx.execute(sql`set local role authenticated`);
        return fn(tx);
      });
    },
  };
}
export const adminDb = db; // import hanya diizinkan dari src/jobs/** dan src/db/seed/**
```

**Aturan:**
- Kebijakan RLS ditulis di skema Drizzle (`pgPolicy`, `authenticatedRole` dari `drizzle-orm/supabase`), sehingga satu sumber kebenaran.
- Fungsi bantu SQL (security definer) dipakai di kebijakan: `is_haltev_admin()`, `is_client_member(client_id)`, `is_client_owner(client_id)`.
- ESLint `no-restricted-imports` mencegah `adminDb` di-import di luar folder yang diizinkan.
- Supabase Auth, Storage, dan Realtime tetap memakai `supabase-js`. Drizzle hanya untuk tabel aplikasi.
- **Migrasi hanya lewat drizzle-kit** (`src/db/migrations`). Hal yang tidak bisa dinyatakan Drizzle (jadwal pg_cron, kebijakan Storage, trigger profil, fungsi bantu) ditulis sebagai *custom migration* SQL (`drizzle-kit generate --custom`). Folder `supabase/migrations` tidak dipakai supaya tidak ada dua sumber migrasi.

---

## 6. Struktur folder

Prinsip: **`app/` hanya routing dan komposisi halaman. Logika bisnis ada di `features/`. Akses ke luar sistem ada di `integrations/`.**

```
haltev-dashboard/
├─ src/
│  ├─ app/                                  # ROUTING SAJA
│  │  ├─ (auth)/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ invite/[token]/page.tsx          # terima undangan
│  │  │  └─ auth/callback/route.ts           # callback Supabase Auth
│  │  ├─ (admin)/admin/                      # area Admin Haltev
│  │  │  ├─ layout.tsx                       # sidebar admin + client switcher + panel tugas
│  │  │  ├─ page.tsx                         # ringkasan semua client
│  │  │  ├─ calendar/page.tsx                # kalender publikasi gabungan
│  │  │  └─ clients/
│  │  │     ├─ page.tsx                      # daftar client
│  │  │     ├─ new/page.tsx
│  │  │     └─ [clientId]/
│  │  │        ├─ page.tsx                   # overview client
│  │  │        ├─ plans/page.tsx
│  │  │        ├─ plans/[planId]/page.tsx    # kalender + ringkasan + jadwal syuting
│  │  │        ├─ content/[itemId]/page.tsx  # detail, versi, preview, publish
│  │  │        ├─ assets/page.tsx
│  │  │        ├─ report/page.tsx            # live report
│  │  │        ├─ reports/page.tsx           # daftar laporan bulanan
│  │  │        ├─ reports/[reportId]/page.tsx# editor laporan
│  │  │        └─ settings/page.tsx          # user client, koneksi Meta
│  │  ├─ (portal)/portal/                    # area Client (Owner/Staf)
│  │  │  ├─ layout.tsx                       # sidebar client / bottom nav + panel ringkasan
│  │  │  ├─ page.tsx                         # beranda
│  │  │  ├─ plans/[planId]/page.tsx
│  │  │  ├─ content/[itemId]/page.tsx        # review brief & preview
│  │  │  ├─ review/page.tsx                  # semua yang menunggu keputusan
│  │  │  ├─ assets/page.tsx
│  │  │  ├─ report/page.tsx
│  │  │  ├─ reports/[reportId]/page.tsx
│  │  │  └─ team/page.tsx
│  │  ├─ api/
│  │  │  ├─ [...]/route.ts                   # endpoint BACA untuk TanStack Query (per fitur)
│  │  │  ├─ jobs/tick/route.ts               # dipanggil pg_cron tiap menit
│  │  │  ├─ jobs/hourly/route.ts
│  │  │  ├─ jobs/daily/route.ts
│  │  │  ├─ integrations/meta/callback/route.ts
│  │  │  └─ reports/[reportId]/pdf/route.ts
│  │  ├─ layout.tsx                          # font, ThemeProvider, QueryProvider, Toaster
│  │  └─ globals.css                         # token DESIGN-SYSTEM
│  │
│  ├─ features/                             # LOGIKA BISNIS PER DOMAIN
│  │  ├─ clients/                            # client, anggota, undangan
│  │  ├─ content-plans/                      # plan, ringkasan, jadwal syuting
│  │  ├─ content-items/                      # item, state machine, versi
│  │  ├─ reviews/                            # approve, revisi, diff versi
│  │  ├─ comments/
│  │  ├─ assets/                             # permintaan aset, upload, media
│  │  ├─ publishing/                         # jadwal, publish, posting manual
│  │  ├─ analytics/                          # live report
│  │  ├─ monthly-reports/                    # draf, catatan, terbit, PDF
│  │  ├─ notifications/
│  │  └─ activity/                           # riwayat aktivitas
│  │
│  ├─ components/
│  │  ├─ ui/                                 # shadcn (hasil generate, jangan diubah berat)
│  │  ├─ layout/                             # Sidebar, Topbar, BottomNav, RightPanel, ClientSwitcher
│  │  └─ shared/                             # StatusBadge, FormatBadge, KpiStrip, DataTable,
│  │                                         # EmptyState, Dropzone, PreviewViewer, ApprovalBar ...
│  │
│  ├─ db/
│  │  ├─ schema/                             # satu file per domain + kebijakan RLS
│  │  │  ├─ auth.ts  clients.ts  plans.ts  items.ts  reviews.ts  assets.ts
│  │  │  ├─ publishing.ts  analytics.ts  reports.ts  notifications.ts  activity.ts
│  │  │  └─ index.ts
│  │  ├─ migrations/                         # output drizzle-kit (+ custom SQL)
│  │  ├─ seed/                               # data dummy (contoh Bestkids)
│  │  └─ client.ts                           # rlsDb, adminDb
│  │
│  ├─ integrations/
│  │  ├─ meta/
│  │  │  ├─ types.ts                         # antarmuka MetaDriver
│  │  │  ├─ index.ts                         # pilih driver dari env META_DRIVER
│  │  │  ├─ live/                            # graph-client.ts, instagram.ts, facebook.ts, threads.ts, ads.ts
│  │  │  └─ mock/                            # data tiruan deterministik
│  │  ├─ storage/                            # signed upload/download URL
│  │  └─ email/                              # Resend (bila butuh email di luar Auth)
│  │
│  ├─ jobs/                                 # LOGIKA JOB (dipanggil oleh app/api/jobs)
│  │  ├─ tick.ts                             # publish yang jatuh tempo, polling container, tandai terlewat
│  │  ├─ sync-post-insights.ts               # per jam
│  │  ├─ sync-account-daily.ts               # harian: akun, audiens, iklan
│  │  ├─ check-connections.ts                # harian: token mau kedaluwarsa
│  │  └─ cleanup-media.ts                    # harian: hapus media > 30 hari setelah tayang
│  │
│  ├─ lib/
│  │  ├─ supabase/ (server.ts, browser.ts, middleware.ts)
│  │  ├─ auth.ts                             # getSession, requireAdmin, requireClientRole
│  │  ├─ permissions.ts                      # matriks hak akses PRD §4.2
│  │  ├─ format.ts                           # format angka/tanggal Indonesia
│  │  ├─ dates.ts                            # zona waktu client
│  │  ├─ env.ts                              # validasi env dengan Zod
│  │  ├─ errors.ts                           # AppError, hasil aksi standar
│  │  └─ utils.ts                            # cn()
│  ├─ providers/                            # QueryProvider, ThemeProvider
│  └─ middleware.ts                         # refresh sesi + penjaga rute
│
├─ drizzle.config.ts
├─ components.json                          # konfigurasi shadcn
├─ .env.example
└─ package.json
```

### 6.1 Isi standar satu folder fitur

Contoh `src/features/reviews/`:

```
reviews/
├─ components/        # komponen khusus fitur: ApprovalBar, RevisionDialog, VersionDiff
├─ schemas.ts         # Zod: approveSchema, requestRevisionSchema
├─ service.ts         # 'server-only': logika bisnis + query Drizzle
├─ actions.ts         # 'use server': Server Actions (validasi → izin → service → revalidate)
├─ queries.ts         # hook TanStack Query + query keys (client)
└─ types.ts
```

| File | Boleh dipanggil dari | Tidak boleh |
|---|---|---|
| `service.ts` | `actions.ts`, Route Handler, RSC, `jobs/` | Komponen client |
| `actions.ts` | Komponen client (form, tombol) | — |
| `queries.ts` | Komponen client | Server |
| `schemas.ts` | Di mana saja | — |

Aturan antar fitur: sebuah fitur boleh memanggil `service.ts` fitur lain (misal `reviews` memanggil `content-items/service.transition()`), tetapi **tidak** mengakses tabel milik fitur lain secara langsung.

---

## 7. Pola alur data

| Jenis | Cara | Contoh |
|---|---|---|
| **Data awal halaman** | Server Component memanggil `service` dengan `rlsDb`, lalu `prefetchQuery` + `HydrationBoundary` | Buka kalender plan |
| **Data interaktif** | TanStack Query → Route Handler `GET /api/...` → `service` | Ganti filter report, buka item di Sheet |
| **Mutasi** | Server Action: validasi Zod → cek izin → `service` → catat aktivitas → kirim notifikasi → kembalikan hasil | Approve, minta revisi, upload preview |
| **Setelah mutasi** | `queryClient.invalidateQueries` (key per fitur) + toast | Badge status berubah |
| **Real-time** | Supabase Realtime pada tabel `notifications` → invalidasi query terkait | Badge "Perlu Review" bertambah tanpa refresh |

Bentuk hasil Server Action seragam:

```ts
type ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } };
```

---

## 8. Model data

Semua tabel milik client memiliki `client_id` (untuk RLS). Waktu disimpan sebagai `timestamptz` (UTC) dan ditampilkan sesuai zona waktu client.

```mermaid
erDiagram
    clients ||--o{ client_members : has
    profiles ||--o{ client_members : joins
    clients ||--o{ invitations : has
    clients ||--o{ social_accounts : connects
    clients ||--o{ ad_accounts : connects
    clients ||--o{ content_plans : has
    content_plans ||--o{ content_items : contains
    content_plans ||--o{ shoot_days : has
    shoot_days }o--o{ content_items : produces
    content_items ||--o{ content_item_versions : versions
    content_items ||--o{ review_decisions : decided
    content_items ||--o{ comments : has
    content_items ||--o{ asset_requests : needs
    content_items ||--o{ media_files : has
    content_items ||--o{ publications : published_as
    social_accounts ||--o{ posts : owns
    publications |o--o| posts : becomes
    posts ||--o{ post_metrics : measured
    social_accounts ||--o{ account_daily_metrics : measured
    ad_accounts ||--o{ ad_campaign_daily : measured
    clients ||--o{ monthly_reports : has
    profiles ||--o{ notifications : receives
    clients ||--o{ activity_logs : logs
```

### 8.1 Tabel utama

| Tabel | Kolom penting |
|---|---|
| `profiles` | `id` (= auth.users), `full_name`, `avatar_url`, `is_haltev_admin` |
| `clients` | `name`, `slug`, `logo_path`, `timezone` (default `Asia/Jakarta`), `status` |
| `client_members` | `client_id`, `user_id`, `role` (`owner` \| `staff`) |
| `invitations` | `client_id`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at` |
| `social_accounts` | `platform` (`instagram` \| `facebook` \| `threads`), `external_id`, `username`, `status`, `vault_secret_id`, `token_expires_at` |
| `ad_accounts` | `external_id`, `name` (portofolio), `status`, `vault_secret_id` |
| `content_pillars`, `funnel_stages` | Master data (global, bisa ditambah per client) |
| `content_plans` | `title`, `period_start`, `period_end`, `summary_notes`, `status` (`draft` \| `sent` \| `archived`), `sent_at` |
| `content_items` | `plan_id`, `kind` (`haltev` \| `client_slot`), `scheduled_at`, `title`, `format`, `platforms[]`, `pillar_id`, `funnel_stage_id`, `series`, `production_status`, `status` (12 status PRD §7), `current_brief_version`, `current_preview_version`, `changed_since_review`, `moved_from_date`, `cancel_reason` |
| `content_item_versions` | `item_id`, `stage` (`brief` \| `preview`), `version`, `snapshot` (jsonb: seluruh field brief / media + caption), `created_by` |
| `review_decisions` | `item_id`, `version_id`, `stage`, `decision` (`approve` \| `revise`), `comment`, `decided_by` |
| `comments` | `item_id`, `author_id`, `body`, `kind` (`normal` \| `revision`), `version_id` |
| `shoot_days` (+ `shoot_day_items`) | `plan_id`, `date`, `title`, `notes`, `checklist` (jsonb) |
| `asset_requests` | `item_id`, `description`, `due_date`, `status` (`requested` \| `uploaded` \| `accepted`) |
| `media_files` | `item_id`, `asset_request_id?`, `purpose` (`asset` \| `preview`), `preview_version`, `storage_path`, `mime`, `size`, `width`, `height`, `duration_s`, `deleted_at` |
| `publications` | `item_id`, `platform`, `status` (`queued` \| `container_created` \| `processing` \| `published` \| `manual_required` \| `failed` \| `cancelled`), `scheduled_at`, `container_id`, `external_post_id`, `permalink`, `manual_reasons[]`, `attempts`, `next_attempt_at`, `last_error` |
| `posts` | Semua post di akun (termasuk yang tidak dibuat lewat dashboard): `social_account_id`, `external_id`, `type`, `caption`, `published_at`, `permalink`, `content_item_id?` |
| `post_metrics` | `post_id`, `captured_at`, `metrics` (jsonb: views, likes, comments, shares, saves, …) |
| `account_daily_metrics` | `social_account_id`, `date`, `metrics` (jsonb), `audience` (jsonb, opsional) |
| `ad_campaign_daily` | `ad_account_id`, `campaign_id`, `campaign_name`, `date`, `spend`, `reach`, `frequency`, `link_clicks`, `results` (jsonb: leads, chat WA, LPV), `delivery_status` |
| `monthly_reports` | `period_start`, `period_end`, `status` (`draft` \| `published`), `data_snapshot` (jsonb, dikunci saat terbit), `sections` (jsonb: catatan, tersembunyi), `recommendations` (jsonb), `published_at`, `version` |
| `notifications` | `user_id`, `client_id`, `type`, `payload`, `read_at` |
| `activity_logs` | `client_id`, `actor_id`, `entity_type`, `entity_id`, `action`, `meta`, `created_at` |

> Metrik disimpan sebagai `jsonb` karena daftar metrik Meta sering berubah. Kolom yang sering difilter atau dijumlah (spend, tanggal) dibuat kolom biasa.

### 8.2 Ringkasan kebijakan RLS

| Tabel | Baca | Tulis |
|---|---|---|
| Tabel milik client | Admin, atau anggota client tersebut | Admin (kecuali di bawah) |
| `review_decisions` | Admin, anggota client | **Insert hanya Owner** client tersebut |
| `comments` | Admin, anggota client | Admin, anggota client (hanya milik sendiri untuk ubah/hapus) |
| `media_files` purpose `asset` | Admin, anggota client | Admin, anggota client |
| `client_members`, `invitations` | Admin, anggota client | Admin; Owner hanya untuk role `staff` |
| `content_items` dengan status `draft` | **Hanya Admin** | Admin |
| `social_accounts`, `ad_accounts` | Admin, anggota (tanpa kolom token) | Admin |
| `notifications` | Pemiliknya | Sistem; pemilik hanya ubah `read_at` |
| Storage bucket `media` | Folder pertama = `client_id` milik user | Sama |

---

## 9. Alur teknis kunci

### 9.1 State machine konten

Satu pintu untuk semua perubahan status: `features/content-items/service.transition(itemId, event, actor)`.

```ts
const transitions = {
  SUBMIT_BRIEF:     { from: ['draft', 'revisi_brief'],              to: 'menunggu_review_brief',   by: ['admin'] },
  APPROVE_BRIEF:    { from: ['menunggu_review_brief'],              to: 'brief_disetujui',         by: ['owner'] },
  REVISE_BRIEF:     { from: ['menunggu_review_brief'],              to: 'revisi_brief',            by: ['owner'] },
  START_PRODUCTION: { from: ['brief_disetujui'],                    to: 'produksi',                by: ['system', 'admin'] },
  SUBMIT_PREVIEW:   { from: ['produksi', 'revisi_preview'],         to: 'menunggu_review_preview', by: ['admin'] },
  APPROVE_PREVIEW:  { from: ['menunggu_review_preview'],            to: 'terjadwal',               by: ['owner'] },
  REVISE_PREVIEW:   { from: ['menunggu_review_preview'],            to: 'revisi_preview',          by: ['owner'] },
  PUBLISHED:        { from: ['terjadwal', 'perlu_posting_manual'],  to: 'tayang',                  by: ['system', 'admin'] },
  NEEDS_MANUAL:     { from: ['terjadwal'],                          to: 'perlu_posting_manual',    by: ['system'] },
  PUBLISH_FAILED:   { from: ['terjadwal'],                          to: 'gagal_publish',           by: ['system'] },
  RESCHEDULE:       { from: ['gagal_publish', 'terlewat'],          to: 'terjadwal',               by: ['admin'] },
  MISSED:           { from: ['menunggu_review_brief', 'revisi_brief', 'brief_disetujui', 'produksi',
                             'menunggu_review_preview', 'revisi_preview'], to: 'terlewat',        by: ['system'] },
  CANCEL:           { from: ['*kecuali tayang'],                    to: 'dibatalkan',              by: ['admin'] },
} as const;
```

Setiap transisi dalam **satu transaksi**: ubah status → simpan keputusan/versi → tulis `activity_logs` → buat `notifications`.

Aturan PRD §9.7: bila admin mengubah isi/jadwal item yang sudah disetujui, `service.updateItem` otomatis membuat versi baru, mengembalikan status ke `menunggu_review_*`, dan menyalakan `changed_since_review`.

### 9.2 Upload media

```mermaid
sequenceDiagram
    participant U as Browser
    participant SA as Server Action
    participant ST as Supabase Storage
    participant DB as Postgres
    U->>SA: requestUpload(itemId, nama, ukuran, mime)
    SA->>SA: Zod + cek izin + cek ≤ 50 MB
    SA->>ST: createSignedUploadUrl(client_id/item_id/uuid.ext)
    SA-->>U: signed URL
    U->>ST: upload file langsung (tidak lewat Vercel)
    U->>SA: confirmUpload(path, metadata: lebar, tinggi, durasi)
    SA->>DB: insert media_files + update asset_request
```

Metadata gambar/video (rasio, durasi) dibaca di browser sebelum upload untuk validasi format (Reels 9:16, feed 4:5).

### 9.3 Publish otomatis

pg_cron memanggil `POST /api/jobs/tick` **setiap menit** lewat `pg_net`, dengan header rahasia `JOB_SECRET`.

```mermaid
sequenceDiagram
    participant C as pg_cron
    participant J as /api/jobs/tick
    participant DB as Postgres
    participant M as Meta API (driver)
    C->>J: POST (tiap menit)
    J->>DB: ambil publications jatuh tempo<br/>(FOR UPDATE SKIP LOCKED, batch kecil)
    alt Ada bagian yang tidak didukung API
        J->>DB: status manual_required + notifikasi admin
    else Didukung
        J->>M: buat media container (signed URL media, berlaku 1 jam)
        J->>DB: status container_created / processing
    end
    Note over J,M: Tick berikutnya
    J->>M: cek status container (video bisa butuh beberapa menit)
    J->>M: publish bila siap
    J->>DB: status published, simpan external_post_id + permalink
    J->>DB: transisi item → tayang + notifikasi client
```

- **Bertahap per tick**: tidak ada proses yang menunggu lama, sehingga aman terhadap batas durasi fungsi Vercel Hobby.
- **Retry**: gagal → `attempts + 1`, `next_attempt_at` mundur bertahap (1, 5, 15 menit). Setelah 3 kali gagal → `failed` + notifikasi admin.
- **Idempoten**: `FOR UPDATE SKIP LOCKED` mencegah satu publikasi diproses dua kali.
- **Konten terlewat**: di setiap tick, item yang jam tayangnya lewat tetapi belum `terjadwal` ditandai `terlewat`.
- **Deteksi posting manual** (`publishing/manual-rules.ts`): Story dengan stiker interaktif, musik dari library platform, dan hal lain yang tidak didukung API, berdasarkan field item.

### 9.4 Sinkronisasi data report

| Job | Jadwal (WIB) | Isi |
|---|---|---|
| `sync-post-insights` | Tiap jam | Metrik post 30 hari terakhir |
| `sync-account-daily` | 02.00 | Metrik akun harian, audiens, kampanye iklan (kemarin + koreksi 3 hari ke belakang) |
| `check-connections` | 03.00 | Token yang akan kedaluwarsa → status *Perlu Hubungkan Ulang* + notifikasi admin |
| `cleanup-media` | 04.00 | Hapus file media 30 hari setelah tayang (catatan di DB tetap ada) |

Data disimpan harian sejak akun terhubung, sehingga perbandingan antar bulan tetap tersedia meski riwayat dari API Meta terbatas.

### 9.5 Laporan bulanan
1. Admin membuat laporan → `service.createDraft` menghitung semua angka dari tabel metrik dan menyimpannya ke `data_snapshot`.
2. Admin mengisi catatan per bagian dan rekomendasi (React Hook Form + Zod, autosave).
3. **Terbitkan** → status `published`, snapshot dikunci, notifikasi ke Owner dan Staf.
4. `GET /api/reports/[id]/pdf` merender PDF dengan `@react-pdf/renderer` dari snapshot: KPI, tabel, grafik garis/batang sederhana (SVG), catatan, dan rekomendasi.

### 9.6 Integrasi Meta: driver mock & live

```ts
// src/integrations/meta/types.ts
export interface MetaDriver {
  publish: {
    createContainer(input: PublishInput): Promise<{ containerId: string }>;
    getContainerStatus(containerId: string): Promise<'IN_PROGRESS' | 'FINISHED' | 'ERROR'>;
    publishContainer(containerId: string): Promise<{ postId: string; permalink: string }>;
  };
  insights: {
    getPosts(accountId: string, since: Date): Promise<ExternalPost[]>;
    getPostMetrics(postId: string): Promise<PostMetrics>;
    getAccountDaily(accountId: string, date: Date): Promise<AccountDailyMetrics>;
  };
  ads: {
    getCampaignDaily(adAccountId: string, from: Date, to: Date): Promise<CampaignDaily[]>;
  };
  auth: {
    getConnectUrl(clientId: string): string;
    exchangeCode(code: string): Promise<ConnectedAssets>;
  };
}
```

- `META_DRIVER=mock`: publish selalu berhasil setelah 1–2 tick (atau gagal sesuai skenario uji), dan insights dihasilkan secara deterministik dari seed. Seluruh alur bisa didemokan tanpa akun Meta.
- `META_DRIVER=live`: memanggil Graph API dengan token dari Vault.
- Token Meta disimpan di **Supabase Vault**. Tabel hanya menyimpan `vault_secret_id`, dan token hanya dibaca oleh `jobs/` lewat `adminDb`.

### 9.7 Auth & undangan
- Supabase Auth: login email + password, plus magic link sebagai opsi.
- Admin dibuat lewat seed (`is_haltev_admin = true`).
- Undangan: Admin/Owner membuat undangan → email (Supabase Auth invite via SMTP Resend) → user set password → `client_members` dibuat.
- `middleware.ts`: refresh sesi; `/admin/*` hanya admin; `/portal/*` hanya anggota client; tanpa sesi → `/login`.
- Untuk MVP, satu user client hanya menjadi anggota satu client.

---

## 10. Keamanan

| Aspek | Penanganan |
|---|---|
| Isolasi data client | Cek izin di `lib/permissions.ts` **dan** RLS di DB |
| Approve hanya Owner | Dicek di Server Action dan di kebijakan insert `review_decisions` |
| Kunci rahasia | `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `JOB_SECRET`, `META_APP_SECRET` hanya di server (tanpa prefiks `NEXT_PUBLIC_`) |
| Endpoint job | Wajib header `JOB_SECRET`; tolak selain dari pg_net |
| Token Meta | Vault (terenkripsi), tidak pernah dikirim ke browser |
| Media | Bucket privat; akses lewat signed URL berumur pendek |
| Validasi input | Zod di setiap Server Action dan Route Handler |
| Upload | Batas tipe MIME dan ukuran di server sebelum memberi signed URL |

---

## 11. Environment variables

```bash
# .env.example
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=                 # connection pooler (transaction mode) untuk Vercel
DATABASE_URL_DIRECT=          # koneksi langsung, untuk drizzle-kit migrate

JOB_SECRET=                   # dicocokkan dengan pg_cron

META_DRIVER=mock              # mock | live
META_APP_ID=
META_APP_SECRET=
META_GRAPH_VERSION=           # versi Graph API yang dipakai
THREADS_APP_ID=
THREADS_APP_SECRET=

RESEND_API_KEY=               # juga diisi sebagai SMTP di dashboard Supabase Auth
```

> Di Vercel, Drizzle memakai koneksi **pooler mode transaksi** dengan `prepare: false` (postgres-js).

---

## 12. Alur kerja pengembangan (1 developer)

| Langkah | Perintah / cara |
|---|---|
| Supabase lokal | `supabase start` (Docker) |
| Ubah skema | Edit `src/db/schema/*` → `drizzle-kit generate` → `drizzle-kit migrate` |
| SQL khusus (cron, storage policy, fungsi) | `drizzle-kit generate --custom` → tulis SQL |
| Isi data dummy | `pnpm db:seed` (admin, client Bestkids, plan 23 Nov – 21 Des berisi 20 konten, metrik tiruan) |
| Jalankan job lokal | `pnpm jobs:tick` (memanggil endpoint job), atau biarkan pg_cron lokal |
| Tambah komponen UI | `pnpm dlx shadcn@latest add <komponen>` |
| Deploy | Push ke `main` → Vercel build otomatis; migrasi ke Supabase cloud dijalankan manual `pnpm db:migrate` |
| Test | `pnpm test`: state machine, izin, format angka |

---

## 13. Urutan pembangunan (selaras PRD §14)

| Tahap | Pekerjaan teknis |
|---|---|
| 0. Fondasi | Setup Next.js, Tailwind/shadcn + token, Supabase lokal, Drizzle + `rlsDb`, auth + middleware, layout admin/portal, seed |
| 1. Plan & review brief | `clients`, `content-plans`, `content-items` (state machine + versi), `reviews`, `comments`, `notifications`, `activity` |
| 2. Aset & preview | `assets` (Storage + signed upload), `PreviewViewer`, review preview |
| 3. Publish | `publishing` + pg_cron tick + driver **mock**, popup posting manual |
| 4. Report | `analytics` (data mock), `monthly-reports` + PDF |
| 5. Live | Driver **live** Meta setelah App Review; pindah ke paket berbayar bila dipakai client sungguhan |

---

## 14. Keputusan yang diambil & pertanyaan terbuka

**Keputusan (bisa ditinjau ulang):**
1. Background job memakai **pg_cron + pg_net Supabase** yang memanggil endpoint Next.js, bukan Trigger.dev/Inngest, karena gratis dan tidak menambah vendor.
2. **Drizzle dengan RLS** lewat transaksi berklaim JWT; `adminDb` hanya untuk job dan seed.
3. Media dihapus otomatis **30 hari setelah tayang** untuk menjaga kuota Storage gratis.
4. Tanpa CI/CD dan staging di MVP; hanya lokal + satu proyek cloud.

**Pertanyaan terbuka:**
1. Domain aplikasi (misal `app.haltev.id`) sudah ada? Dibutuhkan untuk redirect OAuth Meta dan email undangan.
2. Apakah satu user client nantinya bisa menjadi anggota lebih dari satu client (misal pemilik beberapa brand)?
3. Kapan target pindah dari dummy ke pemakaian sungguhan? Saat itu Supabase Pro dan Vercel Pro dibutuhkan (batas 50 MB/file, proyek tidak di-pause, dan izin penggunaan komersial).
