# DESIGN SYSTEM — Haltev Digital Service Dashboard

| | |
|---|---|
| **Versi** | 0.1 (1 Des 2026) |
| **Stack** | Tailwind CSS v4 + shadcn/ui · Lucide icons · Geist & Geist Mono |
| **Tema** | Light (default) + Dark |
| **Dokumen terkait** | `PRD-Haltev-Digital-Service-Dashboard.md` |

---

## 1. Karakter visual

Logo Haltev berupa **rubah low-poly biru-cyan di dalam bingkai heksagon bergaya sirkuit**. Dari situ, karakter dashboard diterjemahkan sebagai:

| Karakter | Arti di UI |
|---|---|
| **Cerdas & sigap** (rubah) | Informasi padat tapi rapi; aksi penting (Approve, Revisi) selalu satu klik dan jelas |
| **Teknologi** (sirkuit, cyan) | Detail monospace untuk label, badge, dan angka; garis tipis dan presisi |
| **Tepercaya** (biru tua) | Biru sebagai warna utama, latar netral tenang, tanpa dekorasi berlebihan |

Nuansa layout mengikuti referensi: **latar abu-abu muda, kartu putih bersudut besar, nyaris tanpa border, bayangan sangat tipis, satu warna aksen**. Di referensi aksennya oranye; di Haltev diganti **biru brand**.

**Prinsip:**
1. **Satu warna aksen.** Biru primary hanya untuk aksi utama, item aktif, dan data utama. Cyan hanya aksen kecil (fokus di dark mode, garis grafik kedua, highlight).
2. **Tenang dulu, warna belakangan.** Warna kuat dipakai untuk status dan perubahan angka, bukan untuk dekorasi.
3. **Status tidak boleh hanya warna.** Selalu ada teks dan/atau ikon.
4. **Efek glow di logo tidak dibawa ke UI.** Glow, gradien neon, dan pola sirkuit hanya untuk logo dan materi marketing.

---

## 2. Logo

| Konteks | Aturan |
|---|---|
| Sidebar (desktop) | Logo 36–40px + wordmark "Haltev" (Geist 600, 18px) |
| Sidebar collapsed / mobile header | Logo saja, 32px |
| Favicon / app icon | **Butuh versi sederhana** (kepala rubah saja, tanpa bingkai sirkuit). Versi lengkap terlalu detail di bawah 48px |
| Latar | Logo di atas kartu putih (light) atau `#111A2E` (dark). Jangan di atas warna primary |
| Ruang kosong | Minimal ¼ lebar logo di setiap sisi |

> Rekomendasi: siapkan logo dalam SVG (atau PNG transparan 512px) plus versi sederhana untuk ukuran kecil.

---

## 3. Warna

### 3.1 Palet brand (diambil dari logo)

**Primary — Haltev Blue**

| Token | Hex | Pemakaian |
|---|---|---|
| `blue-50` | `#EEF5FF` | Latar tipis tombol secondary, baris terpilih |
| `blue-100` | `#D9E8FF` | Hover latar tipis |
| `blue-200` | `#B8D4FF` | Border item terpilih |
| `blue-300` | `#86B6FC` | Garis Slot Client (putus-putus) |
| `blue-400` | `#4F90F5` | — |
| `blue-500` | `#2A6FEB` | Focus ring (light) |
| **`blue-600`** | **`#1A56D6`** | **Primary**: tombol utama, link, nav aktif, grafik utama |
| `blue-700` | `#1645AD` | Hover tombol primary, teks di atas `blue-50` |
| `blue-800` | `#173C8A` | Pressed |
| `blue-900` | `#172F66` | — |
| `blue-950` | `#0E1D42` | — |

**Accent — Circuit Cyan** (pakai hemat)

| Token | Hex | Pemakaian |
|---|---|---|
| `cyan-300` | `#67E8F9` | — |
| `cyan-400` | `#22D3EE` | Focus ring (dark), highlight kecil |
| `cyan-500` | `#06B6D4` | Garis grafik kedua |
| `cyan-600` | `#0891B2` | Teks cyan di latar terang (jarang) |

### 3.2 Netral

| Token | Light | Dark | Pemakaian |
|---|---|---|---|
| `background` | `#EEF0F3` | `#0A1020` | Latar aplikasi |
| `card` | `#FFFFFF` | `#111A2E` | Kartu, panel, tabel |
| `surface-2` | `#F6F7F9` | `#16213A` | Kartu di dalam kartu, baris diperluas, input |
| `border` | `#E3E6EB` | `#22304D` | Pemisah baris, border input |
| `foreground` | `#0F172A` | `#E6ECF5` | Teks utama |
| `muted-foreground` | `#5B667D` | `#8B98B2` | Teks sekunder, label, placeholder |

### 3.3 Semantik

| Token | Warna utama | Teks di atas tint | Tint (latar) | Pemakaian |
|---|---|---|---|---|
| `success` | `#16A34A` | `#15803D` | `#E8F7EE` | Disetujui, tayang, delta naik |
| `warning` | `#D97706` | `#A15C07` | `#FEF4E2` | Menunggu review, perlu tindakan |
| `danger` | `#DC2626` | `#B91C1C` | `#FDECEC` | Revisi diminta, gagal, delta turun |
| `info` | `#1A56D6` | `#1645AD` | `#EEF5FF` | Produksi, terjadwal |
| `neutral` | `#64748B` | `#475569` | `#EEF1F5` | Draft, dibatalkan |

> Delta angka (contoh `+47,5%`) di atas kartu putih memakai warna **teks** (`#15803D` / `#B91C1C`), bukan warna utama, supaya kontrasnya cukup.

### 3.4 Warna format konten

Primary sekarang biru, jadi Carousel tidak lagi biru supaya tidak tertukar dengan tombol dan link. Reels dan Static tetap mirip slide lama supaya client tetap familiar.

| Format | Warna | Teks di atas tint | Tint | Ikon Lucide |
|---|---|---|---|---|
| **Reels** | `#E2572F` | `#B93E1A` | `#FDECE6` | `Clapperboard` |
| **Carousel** | `#7C5CE0` | `#5B3CC4` | `#F0ECFD` | `GalleryHorizontal` |
| **Static** | `#D99A1E` | `#8A5A00` | `#FDF3DC` | `Image` |
| **Story** | `#DB2777` | `#B0175E` | `#FCE7F3` | `CircleDashed` |
| **Slot Client** | border putus-putus `blue-300` | `muted-foreground` | `transparent` | `UserRound` |

### 3.5 Warna status konten (12 status → 5 grup)

| Grup | Token | Status |
|---|---|---|
| Abu-abu | `neutral` | Draft · Dibatalkan |
| Kuning | `warning` | Menunggu Review Brief · Menunggu Review Preview · Perlu Posting Manual |
| Merah | `danger` | Revisi Brief · Revisi Preview · Gagal Publish · Terlewat |
| Biru | `info` | Produksi · Terjadwal |
| Hijau | `success` | Brief Disetujui · Tayang |

Ikon per status (Lucide): Draft `PencilLine` · Menunggu Review `Clock` · Revisi `MessageSquareWarning` · Disetujui `CircleCheck` · Produksi `Hammer` · Terjadwal `CalendarClock` · Tayang `Send` · Perlu Posting Manual `Hand` · Gagal `TriangleAlert` · Terlewat `CalendarX` · Dibatalkan `Ban`.

### 3.6 Warna grafik

| Token | Light | Dark | Pemakaian |
|---|---|---|---|
| `chart-1` | `#1A56D6` | `#5B9BFF` | Seri utama (periode ini, views) |
| `chart-2` | `#06B6D4` | `#22D3EE` | Seri kedua |
| `chart-3` | `#94A3B8` | `#64748B` | Periode pembanding (garis putus-putus) |
| `chart-4` | `#7C5CE0` | `#9F87F0` | Seri tambahan |
| `chart-5` | `#D99A1E` | `#F0B84A` | Seri tambahan |

Grafik per format konten memakai warna format (§3.4).

### 3.7 Kontras (sudah dicek, WCAG AA)

| Pasangan | Rasio |
|---|---|
| Primary `#1A56D6` di putih / teks putih di primary | 6,3 : 1 |
| Teks utama di latar | 15,6 : 1 |
| Muted `#5B667D` di latar `#EEF0F3` | 5,1 : 1 |
| Semua teks badge di atas tint-nya | ≥ 4,5 : 1 |
| Dark: muted di card | 6,0 : 1 |
| Focus ring `#2A6FEB` vs putih | 4,6 : 1 |

---

## 4. Tipografi

**Font:** `Geist` (teks) dan `Geist Mono` (label teknis dan angka). Keduanya gratis (Google Fonts / paket `geist`).

### 4.1 Skala

| Token | Ukuran / line-height | Weight | Font | Pemakaian |
|---|---|---|---|---|
| `display` | 32 / 40 | 600, tracking −0.02em | Geist | Judul laporan bulanan |
| `h1` | 24 / 32 | 600, −0.01em | Geist | Judul halaman |
| `h2` | 18 / 26 | 600 | Geist | Judul kartu/section ("Trends", "Instagram") |
| `h3` | 15 / 22 | 600 | Geist | Sub-judul, judul item konten di daftar |
| `kpi-lg` | 28 / 34 | 500, tabular | Geist | Angka kartu KPI utama |
| `kpi-md` | 22 / 28 | 500, tabular | Geist | Angka KPI panel kanan |
| `body` | 14 / 20 | 400 | Geist | Teks default |
| `body-strong` | 14 / 20 | 500 | Geist | Nama perusahaan/judul di tabel |
| `small` | 13 / 18 | 400 | Geist | Deskripsi, meta |
| `caption` | 12 / 16 | 400 | Geist | Keterangan sumber, timestamp |
| `label-mono` | 11 / 16 | 500, UPPERCASE, +0.06em | Geist Mono | Header tabel, badge status, label sumbu grafik |
| `num-mono` | 13 / 18 | 400, tabular | Geist Mono | Kolom angka di tabel (Rp, %, jumlah) |

### 4.2 Aturan
- Teks antarmuka memakai **sentence case** ("Minta revisi", bukan "Minta Revisi").
- Badge status dan header tabel memakai `label-mono` (huruf kapital monospace), seperti referensi.
- Semua angka memakai `font-variant-numeric: tabular-nums` supaya kolom rata.
- Konten client (judul, caption, deskripsi visual) tetap ditampilkan apa adanya, misalnya Bahasa Inggris untuk Bestkids.

---

## 5. Spacing, radius, bayangan

### 5.1 Spacing (dasar 4px)
`1=4` · `2=8` · `3=12` · `4=16` · `5=20` · `6=24` · `8=32` · `10=40` · `12=48`

| Konteks | Nilai |
|---|---|
| Jarak antar kartu | 16px (desktop 20px) |
| Padding kartu | 20px (mobile 16px) |
| Padding kartu KPI | 16px 20px |
| Tinggi baris tabel | 48px (padat: 40px) |
| Gap ikon + teks | 8px |

### 5.2 Radius

| Token | Nilai | Pemakaian |
|---|---|---|
| `radius-sm` | 6px | Badge, chip, tag layanan |
| `radius-md` | 10px | Tombol, input form, menu item |
| `radius-lg` | 16px | Kartu di dalam kartu, sel kalender, thumbnail |
| `radius-xl` | 20px | Kartu utama |
| `radius-2xl` | 24px | Panel besar / kontainer halaman |
| `radius-full` | 9999px | Search bar, tombol ikon bulat, avatar, tab aktif |

### 5.3 Bayangan (sangat tipis)

| Token | Nilai (light) | Pemakaian |
|---|---|---|
| `shadow-card` | `0 1px 2px rgb(15 23 42 / 0.04)` | Kartu |
| `shadow-raised` | `0 2px 8px rgb(15 23 42 / 0.06)` | Tab aktif, nav aktif, kartu hover |
| `shadow-overlay` | `0 12px 32px rgb(15 23 42 / 0.12)` | Popover, dialog, dropdown |

Dark mode: tanpa bayangan. Kedalaman ditunjukkan lewat beda warna `background` → `card` → `surface-2`.

---

## 6. Layout

### 6.1 Struktur desktop (≥ 1280px), tiga kolom seperti referensi

```
┌──────────────┬─────────────────────────────────────┬──────────────┐
│ Sidebar      │ Topbar: search (pill) · notif · avatar               │
│ 264px        ├─────────────────────────────────────┬──────────────┤
│ logo         │ Konten utama (fluid)                │ Panel kanan  │
│ client       │                                     │ 340px        │
│ switcher*    │                                     │              │
│ navigasi     │                                     │              │
│ ...          │                                     │              │
│ theme toggle │                                     │              │
└──────────────┴─────────────────────────────────────┴──────────────┘
```
\* Client switcher hanya untuk Admin.

| Breakpoint | Sidebar | Panel kanan | Navigasi |
|---|---|---|---|
| `< 768` (mobile) | Tidak ada | Jadi section di bawah konten / sheet | **Bottom nav** |
| `768–1279` (tablet/laptop kecil) | Rail ikon 72px, bisa dibuka | Disembunyikan, dibuka lewat tombol (Sheet) | Sidebar rail |
| `≥ 1280` | Penuh 264px | Tampil 340px | Sidebar |
| `≥ 1536` | Penuh | 380px | Sidebar |

### 6.2 Navigasi

**Admin (sidebar):** Ringkasan · Client · Content Plan · Kalender Publikasi · Aset · Live Report · Laporan Bulanan · Pengaturan

**Client (sidebar):** Beranda · Content Plan · Perlu Review *(badge jumlah)* · Aset · Live Report · Laporan Bulanan · Tim

**Client mobile (bottom nav, 5 item):** Beranda · Plan · Review *(badge)* · Laporan · Akun

Item nav aktif: latar `card` + `shadow-raised` + teks `foreground` 500 + ikon primary, seperti "Realtime Overview" di referensi.

### 6.3 Isi panel kanan

| Peran | Isi |
|---|---|
| Client | Ringkasan IG / FB / Threads 7 hari (followers, interaksi, delta) · Top posts · "Menunggu persetujuanmu" (3 item teratas) |
| Admin | Tugas hari ini: Perlu posting manual · Aset baru masuk · Revisi baru · Gagal publish · Akun perlu dihubungkan ulang |

---

## 7. Ikon

- Set: **Lucide** (`lucide-react`)
- Ukuran: 16px (dalam tombol/tabel), 20px (navigasi), 24px (empty state header)
- `strokeWidth={1.75}`
- Warna mengikuti teks (`currentColor`). Ikon nav aktif berwarna primary.

| Area | Ikon |
|---|---|
| Ringkasan / Beranda | `LayoutDashboard` |
| Client | `Building2` |
| Content Plan | `CalendarRange` |
| Kalender Publikasi | `CalendarClock` |
| Perlu Review | `ListChecks` |
| Aset | `FolderUp` |
| Live Report | `ChartLine` |
| Laporan Bulanan | `FileChartColumn` |
| Tim / Pengaturan | `Users` / `Settings` |
| Instagram / Facebook / Threads | `Instagram` / `Facebook` / `AtSign` |

---

## 8. Komponen

Semua komponen dibangun di atas shadcn/ui. Bagian ini menjelaskan varian dan aturan pakainya di Haltev.

### 8.1 Button

| Varian | Tampilan | Pakai untuk |
|---|---|---|
| `default` (primary) | Latar `blue-600`, teks putih, hover `blue-700` | **Satu aksi utama per area**: Approve, Kirim plan, Terbitkan |
| `secondary` | Latar `blue-50`, teks `blue-700`, hover `blue-100` | Aksi pendamping: Lihat preview, Tambah item |
| `outline` | Latar `card`, border `border`, teks `foreground` | Minta revisi, Batal, Arsip |
| `ghost` | Transparan, hover `surface-2` | Aksi di toolbar/tabel |
| `destructive` | Latar `danger`, teks putih | Hapus, Batalkan jadwal (selalu lewat konfirmasi) |

| Ukuran | Tinggi | Padding | Radius |
|---|---|---|---|
| `sm` | 32px | 12px | `radius-md` |
| `default` | 40px | 16px | `radius-md` |
| `lg` | 44px | 20px | `radius-md` (dipakai di mobile) |
| `icon` | 40×40 | — | `radius-full`, latar `card` (seperti tombol notif di referensi) |

Ikon di tombol berada di kanan teks untuk aksi "pergi ke" (`ArrowUpRight`), dan di kiri untuk aksi lain.

### 8.2 Badge

| Varian | Gaya |
|---|---|
| **Status** | `label-mono`, latar tint grup, teks warna teks grup, radius 6px, padding 2px 8px, ikon 12px opsional |
| **Format** | Seperti status, warna format (§3.4), plus ikon format |
| **Delta** | Tanpa latar. Teks `small` 500, `+` hijau / `−` merah, opsional ikon `ArrowUp`/`ArrowDown` 12px |
| **Count** | Bulat, latar `danger`, teks putih 11px, dipakai di nav "Perlu Review" |
| **Tag** | Outline `blue-200`, teks `blue-700` (pilar, seri; seperti chip "UI/UX Design") |

### 8.3 Card
- Latar `card`, radius `radius-xl`, `shadow-card`, tanpa border di light (border `border` di dark).
- Header: judul `h2` + tombol ikon `MoreHorizontal` + filter periode di kanan ("7H ▾").
- Kartu di dalam kartu: latar `surface-2` atau `card` dengan radius `radius-lg`.

### 8.4 KPI Card / KPI Strip
- Strip horizontal di dalam satu kartu, dipisah garis vertikal `border`, seperti baris Traffic–CPA di referensi.
- Isi: label `small` muted → angka `kpi-lg` + delta di samping angka.
- Mobile: grid 2 kolom.
- Contoh: `Views 83.132 +47,5%` · `Followers 1.492 +22` · `Leads 58` · `Spend Rp3,97 jt`.

### 8.5 Table
- Header: `label-mono` muted, tanpa latar, garis bawah `border`.
- Baris: tinggi 48px, pemisah `border`. Hover `surface-2`.
- Kolom angka rata kanan, `num-mono`.
- **Baris bisa diperluas** (detail konten/kampanye): kartu `card` dengan **garis atas 2px primary** dan `shadow-raised`. Isi detail berupa label muted di kiri dan nilai di kanan, lalu baris aksi di bawah (primary + secondary di kiri, outline di kanan). Pola ini diambil langsung dari referensi.
- Titik indikator 6px di kiri baris untuk item baru atau belum dibaca (primary).
- Mobile: tabel berubah menjadi daftar kartu.

### 8.6 Tabs
- Gaya segmented: kontainer `surface-2` radius-full. Tab aktif berupa latar `card` + `shadow-raised`, teks 500.
- Dipakai untuk: Kalender / Daftar, Brief / Preview, IG / FB / Threads, sub-tab Report.

### 8.7 Search & Input
- Search global: pill (`radius-full`), latar `card`, ikon `Search` di kiri, tinggi 44px.
- Input form: radius `radius-md`, latar `card`, border `border`, tinggi 40px; fokus = ring 2px `blue-500` (dark: `cyan-400`).
- Textarea komentar revisi: minimal 3 baris, wajib diisi sebelum tombol aktif.

### 8.8 Calendar Cell (Content Plan)
- Grid 7 kolom Senin–Minggu, gap 8px, sel radius `radius-lg`, latar `surface-2`.
- Isi sel dari atas ke bawah: **tanggal** (`body-strong`) + jam (`small` muted, kanan) → **judul** (`small` 500, maks 2 baris) → **badge format** + titik status di bawah.
- **Slot Client**: latar transparan, border 1.5px putus-putus `blue-300`, teks miring muted ("Slot Reels progres anak").
- **Kosong/dipindah**: latar `card`, teks muted ("Dikosongkan, pindah ke 21 Des").
- **Berubah sejak review terakhir**: garis kiri 3px `warning` + badge kecil `BERUBAH`. Ini pengganti stabilo kuning.
- Klik sel → buka detail konten di Sheet kanan (desktop) atau halaman penuh (mobile).
- Mobile: kalender menjadi daftar per minggu.

### 8.9 Content Detail (Brief)
Tata letak mengikuti slide brief yang sudah dikenal client:
- **Header**: pill tanggal-jam (latar `blue-50`, teks `blue-700`, `label-mono`) · meta inline "Static · Education · Problem Aware" · badge status.
- **Judul** `h1`.
- Kiri (2/3): kartu `surface-2` **Visual**, lalu **Aset yang dibutuhkan** (checklist, siapa yang menyediakan).
- Kanan (1/3): **Caption**, kartu outline `blue-200` **Catatan untuk client**, **Platform**.
- Bawah: tab **Komentar** dan **Riwayat versi**.

### 8.10 Approval Bar
- Desktop: bar sticky di bawah detail konten. Kiri: info "Versi 2 · dikirim 1 Des 09.20". Kanan: `outline` **Minta revisi** + `default` **Approve**.
- Mobile: bar sticky di bawah layar, dua tombol `lg` sama lebar.
- **Minta revisi** membuka Dialog berisi textarea wajib (placeholder: "Apa yang perlu diubah?") + lampiran opsional.
- Approve tidak memakai dialog konfirmasi. Sebagai gantinya muncul Toast dengan tombol **Urungkan** selama 5 detik.
- Bulk approve: checkbox di daftar dan bar aksi melayang "3 dipilih · Approve semua".
- Staf melihat bar yang sama dalam keadaan nonaktif, dengan teks "Hanya Owner yang dapat menyetujui".

### 8.11 Version Diff
- Tab "Riwayat versi" berisi daftar versi (v1, v2, …) dengan penulis dan waktu.
- Mode bandingkan: hanya field yang berubah yang ditampilkan. Teks lama dicoret dengan latar `danger` tint, teks baru dengan latar `success` tint.
- Di tampilan detail, field yang berubah diberi garis kiri `warning` dan label "Berubah dari v1".

### 8.12 Comment Thread
- Avatar 28px + nama + peran (chip kecil "Owner"/"Admin") + waktu relatif.
- Komentar dari permintaan revisi diberi tanda badge `REVISI` merah.
- Input di bawah dengan tombol kirim ikon `SendHorizontal`.

### 8.13 Asset Request & Upload
- Kartu permintaan: judul, deskripsi, tenggat (merah bila lewat), badge status (`DIMINTA` / `DIUNGGAH` / `DITERIMA`).
- Dropzone: border putus-putus `border`, radius `radius-lg`, ikon `UploadCloud`, teks "Tarik file ke sini atau pilih file". Saat file diseret masuk, border dan latar berubah ke `blue-300` / `blue-50`.
- Progress upload: bar tipis primary + nama file + ukuran.

### 8.14 Preview Viewer
- Mockup bingkai ponsel netral (tanpa merek perangkat), ditampilkan sesuai rasio: Reels/Story 9:16, Feed 4:5, Square 1:1.
- Carousel: geser dan indikator titik.
- Tab platform (IG / FB / Threads) di atas jika caption berbeda per platform.
- Caption di bawah bingkai, dengan tautan "Lihat selengkapnya".
- Video: kontrol putar standar, tanpa autoplay bersuara.

### 8.15 Publish Status & Posting Manual
- Item **Terjadwal**: badge biru + hitung mundur ("tayang dalam 3 jam").
- **Popup posting manual** (AlertDialog, untuk Admin): ikon `Hand` di lingkaran `warning` tint, judul "Perlu diposting manual", daftar hal yang tidak bisa lewat API (contoh: "Story dengan stiker poll"), jam tayang, tombol **Salin caption**, **Unduh media**, dan **Tandai sudah tayang** (meminta link post).
- **Gagal publish**: Alert `danger` di detail item + tombol **Coba lagi**.

### 8.16 Charts
Memakai komponen `Chart` dari shadcn (Recharts).
- Garis 2px, tanpa titik. Titik muncul saat hover (lingkaran 8px berisi putih dengan outline warna seri, seperti referensi).
- Periode pembanding: garis putus-putus `chart-3`.
- Grid horizontal saja, `border` putus-putus tipis. Tanpa grid vertikal.
- Label sumbu: `label-mono` muted.
- Garis penanda tanggal (hover) vertikal putus-putus, dengan tanggal dalam pill primary di sumbu X.
- Tooltip: kartu `card`, `shadow-overlay`, radius `radius-md`, isi `num-mono`.
- Bar: radius atas 6px. Untuk bar harian kecil (seperti panel X di referensi) pakai bar pill penuh.
- Ring metric (seperti "Interactions" di referensi): lingkaran 48px, stroke 4px, primary di atas `border`.

### 8.17 Lainnya

| Komponen | Aturan |
|---|---|
| **Toast** (`sonner`) | Kanan bawah (desktop), atas (mobile); sukses tanpa ikon berlebihan; aksi "Urungkan" bila relevan |
| **Empty state** | Ikon Lucide 24px di lingkaran `surface-2` 48px, judul `h3`, satu kalimat, satu tombol. Contoh: "Belum ada plan bulan ini — Buat content plan" |
| **Skeleton** | Latar `surface-2`, animasi pulse halus, bentuk mengikuti konten |
| **Progress approval** | Bar 6px radius-full: hijau (disetujui), kuning (menunggu), merah (revisi) bertumpuk, plus teks "14 dari 20 brief disetujui" |
| **Avatar** | Bulat; inisial di latar `blue-50` teks `blue-700` bila tanpa foto |
| **Client switcher** | Combobox di atas sidebar: logo client 24px + nama + jumlah item menunggu |
| **Notification panel** | Popover 380px dari ikon lonceng; item belum dibaca diberi titik primary; dikelompokkan Hari ini / Sebelumnya |
| **Theme toggle** | Segmented dua ikon (`Sun` / `Moon`) di bawah sidebar, seperti referensi |

---

## 9. Format angka, tanggal, dan bahasa

Mengikuti gaya Indonesia, sama dengan laporan manual Haltev.

| Data | Format | Contoh |
|---|---|---|
| Angka | Titik pemisah ribuan | `83.132` |
| Desimal | Koma | `2,59` |
| Persen | Koma, tanpa spasi | `89,2%` |
| Delta | Tanda selalu tampil | `+47,5%` · `−27` |
| Rupiah penuh | `Rp` tanpa spasi | `Rp2.186.694` |
| Rupiah ringkas | `rb` / `jt` / `M` | `Rp68,4 rb` · `Rp3,97 jt` |
| Angka ringkas (grafik) | `rb` / `jt` | `15 rb` |
| Tanggal | Hari singkat, tanggal, bulan singkat | `Sen, 23 Nov 2026` |
| Jam | Titik, 24 jam | `19.00` |
| Tanggal + jam | | `Sen, 23 Nov · 19.00` |
| Relatif | | `5 menit lalu` · `kemarin` |
| Rentang | En dash | `21 Sep – 23 Nov` |

```ts
// lib/format.ts
const id = 'id-ID';
export const fmtNumber = (n: number) => new Intl.NumberFormat(id).format(n);
export const fmtPercent = (n: number, d = 1) =>
  new Intl.NumberFormat(id, { maximumFractionDigits: d }).format(n) + '%';
export const fmtDelta = (n: number, unit = '') =>
  (n > 0 ? '+' : n < 0 ? '−' : '') + new Intl.NumberFormat(id, { maximumFractionDigits: 1 }).format(Math.abs(n)) + unit;
export const fmtRupiah = (n: number) => 'Rp' + new Intl.NumberFormat(id).format(Math.round(n));
export const fmtRupiahShort = (n: number) => {
  const f = (v: number) => new Intl.NumberFormat(id, { maximumFractionDigits: 2 }).format(v);
  if (n >= 1e9) return `Rp${f(n / 1e9)} M`;
  if (n >= 1e6) return `Rp${f(n / 1e6)} jt`;
  if (n >= 1e3) return `Rp${f(n / 1e3)} rb`;
  return fmtRupiah(n);
};
export const fmtTime = (d: Date) =>
  new Intl.DateTimeFormat(id, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' })
    .format(d).replace(':', '.');
```

**Bahasa antarmuka:** Bahasa Indonesia, kalimat pendek dan aktif. Istilah yang sudah lazim di tim tetap dalam bahasa Inggris: *Reels, Carousel, Static, Story, Brief, Content Plan, Approve, Leads*.

---

## 10. Interaksi, gerak, aksesibilitas

| Aspek | Aturan |
|---|---|
| Durasi | 150ms (hover, warna) · 200ms (popover, dropdown) · 250ms (Sheet, Dialog) |
| Easing | `cubic-bezier(0.2, 0, 0, 1)` |
| Reduced motion | Hormati `prefers-reduced-motion`: animasi diganti fade |
| Focus | Ring 2px + offset 2px: `blue-500` (light), `cyan-400` (dark). Selalu terlihat saat navigasi keyboard |
| Target sentuh | Minimal 44×44px di mobile |
| Warna | Status selalu disertai teks/ikon. Kontras teks ≥ 4,5:1 |
| Konfirmasi | Hanya untuk aksi yang tidak bisa diurungkan (hapus, batalkan jadwal, terbitkan laporan) |

---

## 11. Token untuk Tailwind v4 + shadcn/ui

Tempel di `app/globals.css`. Nama variabel mengikuti konvensi shadcn, ditambah token khusus Haltev.

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.625rem; /* 10px = radius-md */

  /* Netral */
  --background: #EEF0F3;
  --foreground: #0F172A;
  --card: #FFFFFF;
  --card-foreground: #0F172A;
  --popover: #FFFFFF;
  --popover-foreground: #0F172A;
  --surface-2: #F6F7F9;
  --muted: #F6F7F9;
  --muted-foreground: #5B667D;
  --border: #E3E6EB;
  --input: #E3E6EB;

  /* Brand */
  --primary: #1A56D6;
  --primary-foreground: #FFFFFF;
  --primary-hover: #1645AD;
  --secondary: #EEF5FF;
  --secondary-foreground: #1645AD;
  --accent: #EEF5FF;
  --accent-foreground: #1645AD;
  --brand-cyan: #06B6D4;
  --ring: #2A6FEB;

  /* Semantik */
  --destructive: #DC2626;
  --success: #16A34A;   --success-text: #15803D; --success-tint: #E8F7EE;
  --warning: #D97706;   --warning-text: #A15C07; --warning-tint: #FEF4E2;
  --danger: #DC2626;    --danger-text: #B91C1C;  --danger-tint: #FDECEC;
  --info: #1A56D6;      --info-text: #1645AD;    --info-tint: #EEF5FF;
  --neutral: #64748B;   --neutral-text: #475569; --neutral-tint: #EEF1F5;

  /* Format konten */
  --fmt-reels: #E2572F;    --fmt-reels-text: #B93E1A;    --fmt-reels-tint: #FDECE6;
  --fmt-carousel: #7C5CE0; --fmt-carousel-text: #5B3CC4; --fmt-carousel-tint: #F0ECFD;
  --fmt-static: #D99A1E;   --fmt-static-text: #8A5A00;   --fmt-static-tint: #FDF3DC;
  --fmt-story: #DB2777;    --fmt-story-text: #B0175E;    --fmt-story-tint: #FCE7F3;

  /* Grafik */
  --chart-1: #1A56D6;
  --chart-2: #06B6D4;
  --chart-3: #94A3B8;
  --chart-4: #7C5CE0;
  --chart-5: #D99A1E;

  /* Sidebar */
  --sidebar: #EEF0F3;
  --sidebar-foreground: #0F172A;
  --sidebar-primary: #1A56D6;
  --sidebar-primary-foreground: #FFFFFF;
  --sidebar-accent: #FFFFFF;
  --sidebar-accent-foreground: #0F172A;
  --sidebar-border: #E3E6EB;
  --sidebar-ring: #2A6FEB;

  /* Bayangan */
  --shadow-card: 0 1px 2px rgb(15 23 42 / 0.04);
  --shadow-raised: 0 2px 8px rgb(15 23 42 / 0.06);
  --shadow-overlay: 0 12px 32px rgb(15 23 42 / 0.12);
}

.dark {
  --background: #0A1020;
  --foreground: #E6ECF5;
  --card: #111A2E;
  --card-foreground: #E6ECF5;
  --popover: #111A2E;
  --popover-foreground: #E6ECF5;
  --surface-2: #16213A;
  --muted: #16213A;
  --muted-foreground: #8B98B2;
  --border: #22304D;
  --input: #22304D;

  --primary: #5B9BFF;
  --primary-foreground: #0A1020;
  --primary-hover: #86B6FC;
  --secondary: #16264A;
  --secondary-foreground: #B8D4FF;
  --accent: #16264A;
  --accent-foreground: #B8D4FF;
  --brand-cyan: #22D3EE;
  --ring: #22D3EE;

  --destructive: #F87171;
  --success: #4ADE80;   --success-text: #86EFAC; --success-tint: #12301F;
  --warning: #FBBF24;   --warning-text: #FCD34D; --warning-tint: #33270C;
  --danger: #F87171;    --danger-text: #FCA5A5;  --danger-tint: #3A1518;
  --info: #5B9BFF;      --info-text: #B8D4FF;    --info-tint: #16264A;
  --neutral: #94A3B8;   --neutral-text: #CBD5E1; --neutral-tint: #1E293B;

  --fmt-reels: #F47A55;    --fmt-reels-text: #FDBA9F;    --fmt-reels-tint: #3A1C12;
  --fmt-carousel: #9F87F0; --fmt-carousel-text: #CDBEFA; --fmt-carousel-tint: #241B45;
  --fmt-static: #F0B84A;   --fmt-static-text: #FAD98F;   --fmt-static-tint: #35270A;
  --fmt-story: #F472B6;    --fmt-story-text: #FBB6D9;    --fmt-story-tint: #3A1229;

  --chart-1: #5B9BFF;
  --chart-2: #22D3EE;
  --chart-3: #64748B;
  --chart-4: #9F87F0;
  --chart-5: #F0B84A;

  --sidebar: #0A1020;
  --sidebar-foreground: #E6ECF5;
  --sidebar-primary: #5B9BFF;
  --sidebar-primary-foreground: #0A1020;
  --sidebar-accent: #111A2E;
  --sidebar-accent-foreground: #E6ECF5;
  --sidebar-border: #22304D;
  --sidebar-ring: #22D3EE;

  --shadow-card: none;
  --shadow-raised: none;
  --shadow-overlay: 0 12px 32px rgb(0 0 0 / 0.4);
}

@theme inline {
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-surface-2: var(--surface-2);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-brand-cyan: var(--brand-cyan);
  --color-destructive: var(--destructive);

  --color-success: var(--success);
  --color-success-text: var(--success-text);
  --color-success-tint: var(--success-tint);
  --color-warning: var(--warning);
  --color-warning-text: var(--warning-text);
  --color-warning-tint: var(--warning-tint);
  --color-danger: var(--danger);
  --color-danger-text: var(--danger-text);
  --color-danger-tint: var(--danger-tint);
  --color-info: var(--info);
  --color-info-text: var(--info-text);
  --color-info-tint: var(--info-tint);
  --color-neutral: var(--neutral);
  --color-neutral-text: var(--neutral-text);
  --color-neutral-tint: var(--neutral-tint);

  --color-fmt-reels: var(--fmt-reels);
  --color-fmt-reels-text: var(--fmt-reels-text);
  --color-fmt-reels-tint: var(--fmt-reels-tint);
  --color-fmt-carousel: var(--fmt-carousel);
  --color-fmt-carousel-text: var(--fmt-carousel-text);
  --color-fmt-carousel-tint: var(--fmt-carousel-tint);
  --color-fmt-static: var(--fmt-static);
  --color-fmt-static-text: var(--fmt-static-text);
  --color-fmt-static-tint: var(--fmt-static-tint);
  --color-fmt-story: var(--fmt-story);
  --color-fmt-story-text: var(--fmt-story-text);
  --color-fmt-story-tint: var(--fmt-story-tint);

  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);

  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);

  --radius-sm: 6px;
  --radius-md: var(--radius);
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-2xl: 24px;

  --shadow-card: var(--shadow-card);
  --shadow-raised: var(--shadow-raised);
  --shadow-overlay: var(--shadow-overlay);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body {
    @apply bg-background text-foreground font-sans antialiased;
    font-feature-settings: "tnum" 1; /* angka tabular */
  }
}

@layer utilities {
  .label-mono {
    @apply font-mono text-[11px] leading-4 font-medium uppercase tracking-[0.06em];
  }
}
```

**Font (Next.js):**
```ts
// app/layout.tsx
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
// <html className={`${GeistSans.variable} ${GeistMono.variable}`}>
```

**Contoh pemetaan varian (StatusBadge):**
```ts
const statusTone = {
  DRAFT: 'neutral', DIBATALKAN: 'neutral',
  MENUNGGU_REVIEW_BRIEF: 'warning', MENUNGGU_REVIEW_PREVIEW: 'warning', PERLU_POSTING_MANUAL: 'warning',
  REVISI_BRIEF: 'danger', REVISI_PREVIEW: 'danger', GAGAL_PUBLISH: 'danger', TERLEWAT: 'danger',
  PRODUKSI: 'info', TERJADWAL: 'info',
  BRIEF_DISETUJUI: 'success', TAYANG: 'success',
} as const;

const toneClass = {
  neutral: 'bg-neutral-tint text-neutral-text',
  warning: 'bg-warning-tint text-warning-text',
  danger:  'bg-danger-tint text-danger-text',
  info:    'bg-info-tint text-info-text',
  success: 'bg-success-tint text-success-text',
};
// <span className={cn('label-mono rounded-sm px-2 py-0.5 inline-flex items-center gap-1', toneClass[tone])}>
```

---

## 12. Checklist sebelum komponen/halaman dianggap selesai
- [ ] Hanya ada satu tombol primary per area
- [ ] Tampil benar di light **dan** dark
- [ ] Tampil benar di 375px, 768px, dan 1440px
- [ ] Angka memakai format Indonesia (§9) dan tabular
- [ ] Status punya teks/ikon, bukan hanya warna
- [ ] Fokus keyboard terlihat
- [ ] Ada state kosong, loading (skeleton), dan error
- [ ] Teks antarmuka Bahasa Indonesia, sentence case

---

## 13. Pertanyaan terbuka
1. Apakah ada **versi SVG** dan **versi sederhana** logo untuk favicon dan ukuran kecil?
2. Wordmark "Haltev" di samping logo: cukup teks Geist, atau ada logotype khusus?
3. Apakah client bisa memasang **logo brand mereka sendiri** di dashboard client (misalnya di header atau laporan PDF)?
