Link URL Live VERCEL
https://haltev-digital-service.vercel.app/

# Haltev Digital Service Dashboard

Dokumen: [PRD](PRD.md) · [Arsitektur](ARCHITECTURE.md) · [Design system](DESIGN-SYSTEM.md)

Status: **Tahap 0 (fondasi) dan Tahap 1 (content plan & review brief)**.

## Setup (Supabase cloud)

1. Buat proyek di [supabase.com](https://supabase.com).
2. `cp .env.example .env.local`, lalu isi:
   - Project URL, anon/publishable key, service_role/secret key (Settings → API)
   - `DATABASE_URL`: Connect → **Transaction pooler** (port 6543)
   - `DATABASE_URL_DIRECT`: Connect → **Session pooler** (port 5432) atau Direct connection
   - `SEED_PASSWORD`: password akun demo
3. Pengaturan Auth di dashboard Supabase:
   - **Matikan** "Allow new users to sign up" (akun hanya lewat undangan).
   - URL Configuration: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/**`.
   - Email template **Invite user**, ganti tautannya menjadi:
     `<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=invite">Terima undangan</a>`
   - Untuk mengirim email ke alamat di luar anggota tim Supabase, pasang SMTP (Resend).
4. Jalankan:

```bash
pnpm install
pnpm db:migrate   # tabel, RLS, fungsi, trigger
pnpm db:seed      # akun demo + client Bestkids
pnpm dev
```

Akun demo: `admin@haltev.test`, `owner@bestkids.test`, `staff@bestkids.test`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm test` | State machine, izin, format, serta alur & RLS di Postgres in-memory (PGlite) |
| `pnpm typecheck` · `pnpm lint` · `pnpm build` | Pemeriksaan kode |
| `pnpm db:generate` | Buat migrasi setelah mengubah `src/db/schema` |

## Aturan penting

- Query dari user selalu lewat `rlsDb` (RLS berlaku). `adminDb` hanya untuk seed dan job.
- Keputusan review (`review_decisions`) diterapkan oleh **trigger database**: status item, komentar
  revisi, aktivitas, dan notifikasi dibuat di sana. Lihat `src/db/migrations/0002_triggers.sql`.
- Perubahan status lain mengikuti `src/features/content-items/machine.ts`.

## Berbeda dari ARCHITECTURE.md

| Dokumen | Implementasi | Alasan |
|---|---|---|
| `src/middleware.ts` | `src/proxy.ts` | Next.js 16 mengganti nama middleware menjadi proxy |
| `drizzle-zod` untuk skema dasar | Skema Zod ditulis langsung | Field form berbeda dari kolom (tanggal + jam, alasan pindah) |
| TanStack Query + prefetch untuk data interaktif | Server Component + Server Action; TanStack Query hanya untuk notifikasi | Lebih sederhana untuk Tahap 1 |
| `@tanstack/react-table` | Daftar biasa | Belum perlu |
| Detail konten di Sheet dari kalender (DESIGN-SYSTEM §8.8) | Halaman penuh | Belum dibuat |
| Komentar hanya per item | Juga per plan | PRD F2: jadwal syuting/ringkasan bisa dikomentari |

## Belum dikerjakan

- Koneksi akun Meta (bagian F1) dan kalender publikasi gabungan: Tahap 3.
- Aset & upload, review preview: Tahap 2. Publish & job `terlewat`: Tahap 3. Report: Tahap 4.
- Logo asli Haltev (sementara heksagon "H"), pencarian global, lampiran pada dialog revisi.
