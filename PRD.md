# PRD — Haltev Digital Service Dashboard (MVP)

| | |
|---|---|
| **Produk** | Haltev Digital Service Dashboard |
| **Jenis** | Web dashboard, mirip CRM, untuk relasi agensi dan client social media |
| **Versi dokumen** | 0.1 (draft hasil diskusi, 1 Des 2026) |
| **Fokus dokumen** | Alur bisnis. Detail teknis dan desain UI dibahas di dokumen terpisah. |

---

## 1. Ringkasan

Haltev mengelola konten social media dan iklan Meta untuk beberapa client. Saat ini prosesnya tersebar di slide, WhatsApp, Drive, dan laporan manual. Prosesnya: content plan dikirim sebagai slide, persetujuan lewat chat, aset dikirim lewat WhatsApp/Drive, posting dilakukan manual, dan laporan bulanan dibuat dari screenshot Instagram Insights dan Meta Ads Manager.

Dashboard ini menyatukan seluruh siklus itu dalam satu tempat:

**Content Plan & Brief → Review client → Produksi → Review preview → Publish otomatis → Live report → Laporan bulanan**

Setiap client punya ruang data sendiri. Admin Haltev mengelola semua client, sedangkan user client hanya melihat dan menyetujui milik perusahaannya.

---

## 2. Masalah yang diselesaikan

| Masalah saat ini | Dampak | Solusi di dashboard |
|---|---|---|
| Content plan dikirim sebagai slide, persetujuan lewat chat | Sulit melacak konten mana yang sudah di-approve atau masih revisi | Approve atau revisi per item konten, dengan status yang jelas |
| Revisi tidak terdokumentasi | Perubahan (misal "14 Des dipindah ke 21 Des") hanya ditandai stabilo kuning | Riwayat versi dan penanda perubahan otomatis |
| Aset dari client (video progres anak, poster) tersebar di WA/Drive | Aset telat atau hilang | Permintaan aset per konten, client upload langsung |
| Posting manual | Rawan telat atau salah jam | Publish terjadwal otomatis ke IG, FB, dan Threads |
| Laporan dibuat manual dari screenshot | Makan waktu, data tidak live | Live report dari Meta API, ditambah laporan bulanan yang tinggal dilengkapi narasi |

---

## 3. Tujuan dan indikator keberhasilan

| Tujuan | Indikator |
|---|---|
| Mempercepat persetujuan konten | Rata-rata waktu dari kirim brief sampai approve turun; 100% konten tayang punya jejak approval |
| Tidak ada konten tayang tanpa persetujuan | 0 konten terpublish tanpa status *Preview Disetujui* |
| Publish tepat waktu | ≥ 95% konten terjadwal tayang di jam yang direncanakan |
| Menghemat waktu pembuatan laporan | Waktu menyusun laporan bulanan per client turun signifikan karena data terisi otomatis |
| Client bisa memantau sendiri | Client membuka live report tanpa harus meminta ke admin |

---

## 4. Pengguna dan peran

### 4.1 Peran

| Peran | Sisi | Deskripsi |
|---|---|---|
| **Admin Haltev** | Haltev | Mengelola semua client, membuat plan dan brief, mengunggah hasil produksi, menjadwalkan, menerbitkan laporan. Untuk MVP hanya ada satu peran di sisi Haltev. |
| **Client Owner** | Client | Pengambil keputusan. Bisa approve atau meminta revisi brief dan preview. Bisa mengundang staf. |
| **Client Staf** | Client | Melihat plan, memberi komentar, mengunggah aset. **Tidak bisa** approve atau meminta revisi. |

### 4.2 Matriks hak akses

| Aksi | Admin | Owner | Staf |
|---|:-:|:-:|:-:|
| Membuat dan mengelola client, menghubungkan akun sosmed | ✅ | – | – |
| Mengundang user client | ✅ | ✅ (staf) | – |
| Membuat dan mengedit Content Plan dan item | ✅ | – | – |
| Mengirim plan untuk direview | ✅ | – | – |
| Melihat plan, kalender, dan detail konten | ✅ | ✅ | ✅ |
| Komentar pada item | ✅ | ✅ | ✅ |
| **Approve / Minta Revisi** (brief dan preview) | – | ✅ | – |
| Upload aset | ✅ | ✅ | ✅ |
| Upload hasil produksi (preview) | ✅ | – | – |
| Menjadwalkan, membatalkan jadwal, publish | ✅ | – | – |
| Melihat live report | ✅ | ✅ | ✅ |
| Menyusun dan menerbitkan laporan bulanan | ✅ | – | – |
| Melihat laporan bulanan yang sudah terbit | ✅ | ✅ | ✅ |

### 4.3 Pemisahan data antar client

- Setiap client adalah ruang kerja terpisah: plan, konten, aset, komentar, akun sosmed, data report, dan laporan.
- User client hanya bisa mengakses data perusahaannya sendiri.
- Admin bisa berpindah antar client dan melihat ringkasan semua client.

---

## 5. Ruang lingkup

### 5.1 Termasuk MVP
1. Manajemen client dan onboarding (termasuk menghubungkan akun Meta)
2. Content Plan bulanan dan Brief per konten
3. Review brief per item (Approve / Minta Revisi) dengan riwayat versi
4. Produksi dan permintaan aset (client bisa upload)
5. Review preview per item (Approve / Minta Revisi)
6. Penjadwalan dan publish otomatis ke Instagram, Facebook, dan Threads, dengan penanda untuk konten yang harus diposting manual
7. Live report performa (Instagram Insights dan Meta Ads)
8. Laporan bulanan yang diterbitkan admin
9. Notifikasi di dalam dashboard
10. Riwayat aktivitas

### 5.2 Di luar MVP (menyusul)
- Google Analytics 4 (traffic website)
- Paket atau kuota konten per client
- Peran tambahan di sisi Haltev (designer, copywriter, account manager)
- Notifikasi email atau WhatsApp
- TikTok dan platform lain
- Batas jumlah revisi atau batas waktu review

---

## 6. Alur bisnis utama

### 6.1 Gambaran besar

```mermaid
flowchart TD
    A[Admin: daftarkan client<br/>+ hubungkan akun Meta] --> B[Admin: susun Content Plan bulanan<br/>ringkasan, kalender, brief per konten, jadwal syuting]
    B --> C[Admin: kirim plan ke client]
    C --> D{Owner review brief<br/>per item}
    D -- Minta Revisi --> E[Admin revisi item<br/>versi baru]
    E --> D
    D -- Approve --> F[Produksi<br/>admin buat desain/video,<br/>client upload aset bila diminta]
    F --> G[Admin upload preview<br/>gambar/video final + caption]
    G --> H{Owner review preview<br/>per item}
    H -- Minta Revisi --> I[Admin revisi preview]
    I --> H
    H -- Approve --> J[Otomatis terjadwal<br/>sesuai tanggal & jam plan]
    J --> K{Bisa via API?}
    K -- Ya --> L[Publish otomatis<br/>IG / FB / Threads]
    K -- Tidak --> M[Penanda 'Posting Manual'<br/>admin posting & tandai tayang]
    L --> N[Tayang]
    M --> N
    N --> O[Data performa ditarik<br/>live report]
    O --> P[Admin terbitkan<br/>laporan bulanan]
```

### 6.2 Alur langkah demi langkah

**A. Onboarding client (sekali per client)**
1. Admin membuat client baru: nama brand, kontak, zona waktu (default WIB).
2. Admin mengundang Owner lewat email. Owner bisa mengundang Staf.
3. Admin menghubungkan aset Meta milik client. Akses diperoleh lewat akun bisnis Haltev yang ditambahkan sebagai partner di Meta Business milik client:
   - Akun Instagram Business/Creator
   - Facebook Page
   - Akun Threads
   - Satu atau lebih Ad Account. Satu client bisa punya beberapa ad account atau portofolio, misalnya "Martha Liana" dan "Bestkids Galaxy" di contoh laporan.
4. Sistem mulai menarik dan menyimpan data performa harian sejak akun terhubung.

**B. Penyusunan Content Plan (setiap periode)**
1. Admin membuat Content Plan dengan periode tertentu, tidak harus tanggal 1–30 (contoh: 23 Nov – 21 Des 2026).
2. Admin mengisi **Ringkasan Plan**: jumlah konten per format, aturan umum (bahasa, jam tayang, hari kosong), distribusi pilar, dan catatan status produksi.
3. Admin menambahkan **item konten** ke kalender. Isi tiap item dijelaskan di §8.2.
4. Admin menandai **Slot Client**, yaitu tanggal yang kontennya berasal dari client (contoh: tiap Jumat, Reels progres anak dari tim Bestkids).
5. Admin menyusun **Jadwal Syuting/Produksi** bila ada (contoh: 3 hari syuting, masing-masing terhubung ke konten yang dihasilkan, plus checklist persiapan).
6. Admin mengirim plan. Seluruh item berstatus *Menunggu Review Brief* dan Owner menerima notifikasi.

**C. Review Brief**
1. Owner membuka plan dalam tampilan kalender atau daftar, lalu membuka detail tiap konten.
2. Per item, Owner memilih:
   - **Approve**: item lanjut ke *Brief Disetujui*.
   - **Minta Revisi**: wajib mengisi komentar. Item menjadi *Revisi Brief*.
3. Admin merevisi item lalu mengirim ulang. Versi baru tercatat dan kembali ke *Menunggu Review Brief*.
4. Owner melihat **apa yang berubah** dibanding versi sebelumnya. Item yang berubah ditandai di kalender, menggantikan stabilo kuning di slide.
5. Revisi tidak dibatasi jumlahnya.
6. Owner bisa melakukan **Approve beberapa item sekaligus** (bulk), tetapi keputusan tetap tercatat per item.

**D. Produksi dan aset**
1. Item yang brief-nya disetujui masuk tahap *Produksi*.
2. Bila item membutuhkan aset dari client (contoh: "Poster final dari tim Bestkids", video progres anak), admin membuat **permintaan aset** pada item tersebut, lengkap dengan deskripsi dan tenggat.
3. Owner atau Staf mengunggah aset langsung ke item. Admin mendapat notifikasi.
4. Status produksi per item terlihat oleh client: *Belum dibuat*, *Editing*, *Sudah dibuat*.

**E. Review Preview**
1. Admin mengunggah hasil final: gambar, carousel (beberapa gambar), atau video, ditambah caption final dan platform tujuan. Item menjadi *Menunggu Review Preview*.
2. Owner melihat preview dalam tampilan menyerupai feed atau Reels, lalu memilih **Approve** atau **Minta Revisi** (wajib komentar).
3. Revisi tidak dibatasi. Setiap unggahan baru tercatat sebagai versi.
4. Setelah disetujui, item **langsung terjadwal otomatis** sesuai tanggal dan jam di plan.

**F. Publish**
1. Pada jam yang dijadwalkan, sistem mempublish ke platform yang dipilih (IG, FB, Threads).
2. Bila ada bagian yang **tidak bisa dipublish lewat API**, sistem menandai item sebagai **Posting Manual** dan menampilkan **popup/penanda** ke admin: apa yang harus diposting manual dan kapan. Contohnya Story dengan stiker poll "Which one surprised you?" atau musik dari library Instagram.
3. Admin memposting manual, lalu menekan **Tandai Sudah Tayang** dan menempelkan link post agar performanya tetap bisa dilacak.
4. Bila publish otomatis gagal (token kedaluwarsa, file tidak sesuai, kuota harian Meta), item menjadi *Gagal Publish* dan admin mendapat notifikasi beserta alasannya.

**G. Report**
1. Live report bisa diakses kapan saja dengan filter periode dan perbandingan dengan periode sebelumnya.
2. Di akhir periode, admin membuat **Laporan Bulanan**. Data terisi otomatis, admin menambahkan catatan per bagian dan **Rekomendasi**, lalu **menerbitkan**.
3. Client melihat laporan yang terbit di dashboard dan bisa mengunduhnya (PDF).

---

## 7. Siklus status item konten

| # | Status | Siapa yang menggerakkan | Keterangan |
|---|---|---|---|
| 1 | **Draft** | Admin | Item sedang disusun, belum terlihat client |
| 2 | **Menunggu Review Brief** | Admin (kirim) | Menunggu keputusan Owner |
| 3 | **Revisi Brief** | Owner | Owner meminta perubahan, komentar wajib |
| 4 | **Brief Disetujui** | Owner | Brief final |
| 5 | **Produksi** | Sistem/Admin | Sub-status: Belum dibuat / Editing / Sudah dibuat; bisa ada permintaan aset |
| 6 | **Menunggu Review Preview** | Admin (upload) | Menunggu keputusan Owner atas gambar/video final |
| 7 | **Revisi Preview** | Owner | Owner meminta perubahan visual/caption |
| 8 | **Terjadwal** | Sistem (otomatis setelah preview disetujui) | Menunggu jam tayang |
| 9a | **Tayang** | Sistem | Berhasil dipublish otomatis; link post tersimpan |
| 9b | **Perlu Posting Manual** | Sistem | Ada bagian yang tidak bisa lewat API; admin diberi penanda |
| 9c | **Gagal Publish** | Sistem | Admin perlu tindak lanjut |
| – | **Dibatalkan** | Admin | Item dikosongkan atau dihapus dari plan (tetap tercatat di riwayat) |

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> MenungguReviewBrief: Admin kirim
    MenungguReviewBrief --> RevisiBrief: Owner minta revisi
    RevisiBrief --> MenungguReviewBrief: Admin kirim versi baru
    MenungguReviewBrief --> BriefDisetujui: Owner approve
    BriefDisetujui --> Produksi
    Produksi --> MenungguReviewPreview: Admin upload preview
    MenungguReviewPreview --> RevisiPreview: Owner minta revisi
    RevisiPreview --> MenungguReviewPreview: Admin upload versi baru
    MenungguReviewPreview --> Terjadwal: Owner approve
    Terjadwal --> Tayang: Publish otomatis berhasil
    Terjadwal --> PerluPostingManual: Tidak didukung API
    Terjadwal --> GagalPublish: Error
    PerluPostingManual --> Tayang: Admin tandai tayang
    GagalPublish --> Terjadwal: Admin jadwalkan ulang
    Tayang --> [*]
```

---

## 8. Detail fitur

### F1. Manajemen Client dan Onboarding
- Daftar client beserta ringkasan: plan aktif, jumlah item menunggu review, konten tayang minggu ini, dan status koneksi akun.
- Profil client: nama brand, logo, kontak, zona waktu, dan daftar user (Owner/Staf).
- Koneksi akun: IG, FB Page, Threads, dan Ad Account (bisa lebih dari satu), dengan status *Terhubung / Perlu Hubungkan Ulang*.
- Peringatan bila akses kedaluwarsa, karena publish dan report akan berhenti.

### F2. Content Plan dan Brief

**Header Plan**
- Nama plan dan periode (tanggal mulai dan selesai)
- **Ringkasan**: total konten dan jumlah per format (Reels, Carousel, Static, Story), dihitung otomatis
- **Catatan/aturan plan** (teks bebas, bisa berupa daftar). Contoh: "Teks di visual dan caption full English", "Jadwal tayang 18.30 atau 19.00, Senin–Kamis dan Sabtu", "Jumat dikosongkan untuk Reels progres anak"
- Distribusi pilar (contoh: Education 10, Community 4, Trust 3, Engagement 2, Product 1), dihitung otomatis dari item

**Tampilan Kalender**
- Grid mingguan Senin–Minggu dengan warna per format
- Tiap sel berisi tanggal, jam, judul, format, dan status
- Slot Client ditampilkan berbeda (garis putus-putus)
- Tanggal yang dikosongkan atau dipindah menampilkan catatan (contoh: "Dikosongkan, pindah ke 21 Des")
- Item yang berubah sejak review terakhir diberi penanda

**Item Konten (Brief)**

| Field | Contoh | Wajib |
|---|---|:-:|
| Tanggal & jam tayang | Sen 23 Nov · 19.00 | ✅ |
| Judul | Same 4 Letters, 5 Different Sounds | ✅ |
| Format | Static / Carousel / Reels / Story | ✅ |
| Platform tujuan | IG, FB, Threads (bisa lebih dari satu) | ✅ |
| Pilar konten | Education | ✅ |
| Tahap funnel | Unaware / Problem Aware / … | ✅ |
| Status produksi | Belum dibuat / Editing / Sudah dibuat | ✅ |
| Deskripsi visual | Huruf OUGH di atas mesin gumball, lima kapsul… | ✅ |
| Caption & CTA | Teks caption, atau "mengikuti file tim" | – |
| Catatan untuk client | Konten pembuka seri Reading Decoded… | – |
| Seri/kampanye | Reading Decoded, Miss Martha | – |
| Konten pendamping | Story poll "Which one surprised you?" | – |
| Aset yang dibutuhkan | Poster final dari tim Bestkids (+ penanggung jawab: Haltev/Client) | – |
| Jenis item | Konten Haltev / **Slot Client** | ✅ |

- Pilihan Pilar dan Tahap Funnel bisa dikelola admin (master data).
- Admin bisa menduplikasi item atau plan dari bulan sebelumnya sebagai titik awal.

**Jadwal Syuting/Produksi** (opsional per plan)
- Daftar hari syuting: tanggal, judul sesi, dan konten yang dihasilkan (terhubung ke item; contoh: "Teacher's Bag untuk Reels 5 Des: 5–6 alat belajar, close-up tangan…")
- Checklist persiapan (contoh: izin orang tua untuk wajah anak, konfirmasi murid, kaos seragam, safe zone 1080×1920, musik berlisensi)
- Client bisa memberi komentar. Approval tetap dilakukan per item konten.

### F3. Review Brief
- Owner melihat plan dalam mode kalender atau daftar, dengan filter status, format, dan pilar.
- Aksi per item: **Approve** atau **Minta Revisi** (komentar wajib). Approve juga bisa dilakukan sekaligus untuk beberapa item.
- Thread komentar per item (Admin, Owner, Staf).
- **Riwayat versi**: setiap pengiriman ulang menyimpan versi; Owner bisa membandingkan field yang berubah.
- Progress plan: "14 dari 20 brief disetujui".

### F4. Produksi dan Permintaan Aset
- Admin membuat permintaan aset per item: deskripsi, tenggat, dan jenis file yang diharapkan.
- Owner/Staf mengunggah file (gambar/video) ke permintaan tersebut. Status permintaan: *Diminta → Diunggah → Diterima*.
- Daftar "Aset yang harus diunggah" di halaman depan client.
- Admin memperbarui sub-status produksi per item.

### F5. Review Preview
- Admin mengunggah file final (1 gambar, beberapa gambar untuk carousel, atau video) beserta caption final per platform.
- Validasi dasar sebelum dikirim: rasio dan ukuran sesuai format (contoh: Reels 9:16, feed 4:5).
- Owner melihat pratinjau menyerupai tampilan di platform, lalu memilih **Approve** atau **Minta Revisi**.
- Riwayat versi preview dan komentar tersimpan.

### F6. Penjadwalan dan Publish Otomatis
- Preview disetujui → item otomatis menjadi **Terjadwal** pada tanggal dan jam di plan (zona waktu client).
- Admin bisa mengubah jam atau membatalkan jadwal sebelum tayang.
- Sistem mempublish ke tiap platform yang dipilih dan menyimpan link post per platform.
- **Penanda Posting Manual**: bila item mengandung hal yang tidak bisa dipublish lewat API, sistem menampilkan popup dan daftar "Harus diposting manual" kepada admin, lengkap dengan jam tayang dan alasannya. Admin lalu menandai sudah tayang dan menempelkan link.
- **Gagal publish**: status *Gagal Publish* dan notifikasi ke admin beserta alasan dan tombol coba lagi.
- Kalender publikasi gabungan semua client untuk admin.

### F7. Live Report

Data ditarik otomatis dari Meta dan disimpan harian. Client dan admin bisa memilih periode dan membandingkan dengan periode sebelumnya.

**a. Performa Akun Instagram**
- Views, viewers, interaksi, followers, net followers, follows dan unfollows
- Persentase views dari non-follower
- Grafik harian views dan followers

**b. Audiens dan Jam Aktif**
- Gender, rentang usia
- Jam dan hari paling aktif followers

**c. Performa Konten**
- Daftar konten tayang dengan views, likes, komentar, share, dan save
- Top konten berdasarkan views dan likes
- **Terhubung ke item plan**, sehingga bisa dianalisis per format, pilar, seri, dan tahap funnel (contoh: "3 dari 4 posisi teratas diisi seri Reading")

**d. Interaksi dan Aktivitas Profil**
- Interaksi per jenis konten (Reels, Stories, Posts)
- Kunjungan profil, klik link bio, tap alamat

**e. Facebook Page dan Threads**
- Metrik dasar per post dan per akun (reach/views, interaksi, followers)

**f. Iklan Meta Ads**
- Per kampanye: spend, jangkauan, frekuensi, klik link, hasil (leads, chat WhatsApp, landing page view), biaya per hasil
- Ringkasan: total spend, total leads, CPL kumulatif, total chat WA
- Filter per ad account dan rentang tanggal; status kampanye (aktif / not delivering)
- Hasil yang jenisnya berbeda (leads vs chat vs LPV) ditampilkan terpisah dan tidak dijumlahkan

**g. Ringkasan (kartu KPI)**: views, followers, leads, chat WA, dan spend pada periode terpilih

### F8. Laporan Bulanan
1. Admin memilih client dan periode → sistem membuat **draf laporan** dengan data terisi otomatis dari F7.
2. Struktur default (mengikuti format laporan Haltev saat ini):
   1. Ringkasan performa (KPI utama)
   2. Performa akun Instagram
   3. Audiens dan jam aktif
   4. Performa konten
   5. Interaksi dan aktivitas profil
   6. Iklan (per portofolio/ad account)
   7. **Rekomendasi** (Content dan Iklan), diisi admin
3. Setiap bagian punya kolom **catatan admin** untuk interpretasi dan keterangan sumber.
4. Admin bisa menyembunyikan bagian yang tidak relevan.
5. Admin menekan **Terbitkan** → client mendapat notifikasi, laporan terkunci (tidak berubah walau data live berubah), dan bisa diunduh PDF.
6. Arsip laporan per bulan untuk tiap client.

### F9. Notifikasi (di dalam dashboard)

| Peristiwa | Penerima |
|---|---|
| Plan dikirim / item dikirim ulang setelah revisi | Owner, Staf |
| Brief/preview disetujui atau diminta revisi | Admin |
| Komentar baru | Pihak lain dalam thread |
| Permintaan aset baru / mendekati tenggat | Owner, Staf |
| Aset diunggah client | Admin |
| Konten tayang | Owner, Staf |
| Perlu posting manual / gagal publish | Admin |
| Akses akun Meta kedaluwarsa | Admin |
| Laporan bulanan terbit | Owner, Staf |

### F10. Riwayat Aktivitas
- Setiap item menyimpan jejak: siapa melakukan apa dan kapan (kirim, approve, revisi, upload, jadwal, tayang).
- Menjadi bukti persetujuan bila ada sengketa ("konten ini sudah di-approve oleh X pada tanggal Y").

---

## 9. Aturan bisnis

1. **Approval per item.** Plan dikirim sekaligus, tetapi keputusan dibuat per konten.
2. **Hanya Owner yang bisa approve atau meminta revisi.** Staf hanya komentar dan unggah aset.
3. **Minta Revisi wajib disertai komentar.**
4. **Revisi tidak dibatasi** dan tidak ada batas waktu review (MVP).
5. **Tidak ada konten tayang tanpa Preview Disetujui.**
6. **Preview disetujui = otomatis terjadwal** sesuai tanggal dan jam di plan.
7. **Perubahan setelah disetujui mengulang review.** Bila admin mengubah isi brief, tanggal, atau jam item yang sudah disetujui, item kembali ke *Menunggu Review* dan diberi penanda "Berubah".
8. **Mengosongkan atau memindah slot dicatat.** Item yang dipindah tanggal menyimpan tanggal asal dan alasan.
9. **Slot Client** mengikuti alur yang sama. Bedanya, aset utama berasal dari client lewat permintaan aset.
10. **Laporan bulanan yang sudah terbit dikunci**; perubahan memerlukan penerbitan ulang (versi baru).
11. **Data antar client terisolasi.**
12. Semua tanggal dan jam memakai zona waktu client (default WIB, GMT+7).

---

## 10. Objek data utama (konseptual)

| Objek | Isi utama | Relasi |
|---|---|---|
| Client | Nama brand, kontak, zona waktu | punya banyak User, Akun Sosmed, Content Plan, Laporan |
| User | Nama, email, peran (Admin/Owner/Staf) | Owner & Staf terikat ke satu Client |
| Akun Sosmed | Platform, ID akun, status koneksi | milik Client |
| Ad Account | ID, nama portofolio | milik Client (bisa lebih dari satu) |
| Content Plan | Periode, ringkasan, catatan, status | milik Client; punya banyak Item & Hari Syuting |
| Item Konten | Field brief (§F2), status, versi | milik Plan; punya Komentar, Permintaan Aset, Preview, Publikasi |
| Versi Item | Snapshot isi brief/preview per pengiriman | milik Item |
| Permintaan Aset | Deskripsi, tenggat, file, status | milik Item |
| Hari Syuting | Tanggal, sesi, checklist | milik Plan; terhubung ke Item |
| Publikasi | Platform, jadwal, status, link post | milik Item |
| Data Performa | Metrik harian akun, post, kampanye | milik Client; post terhubung ke Item |
| Laporan Bulanan | Periode, bagian, catatan, rekomendasi, status terbit | milik Client |
| Aktivitas | Aktor, aksi, waktu | terkait objek mana pun |

---

## 11. Integrasi dan batasan yang mempengaruhi bisnis

| Area | Sumber | Catatan bisnis |
|---|---|---|
| Publish IG | Instagram Graph API (akun Business/Creator) | Mendukung feed, carousel, Reels, Story. **Tidak** mendukung stiker interaktif (poll, quiz, link) dan musik dari library IG → masuk *Posting Manual*. Ada kuota publish harian dari Meta. |
| Publish FB | Facebook Pages API | Post foto, video, Reels ke Page |
| Publish Threads | Threads API | Teks, gambar, video, carousel |
| Insights organik | Instagram Graph API, Pages API, Threads API | Sebagian metrik audiens hanya tersedia bila followers mencukupi, dan riwayat yang bisa ditarik terbatas. Karena itu **sistem menyimpan data harian sejak akun terhubung** agar perbandingan antar bulan tetap tersedia. |
| Iklan | Meta Marketing API | Akses lewat Haltev sebagai partner di Business Manager client |
| Akses | Login/izin Meta | Token bisa kedaluwarsa atau dicabut → status *Perlu Hubungkan Ulang* dan peringatan ke admin |

> Catatan: aplikasi Haltev perlu melewati proses App Review Meta untuk izin publish dan insights sebelum bisa dipakai ke akun client. Proses ini perlu masuk timeline proyek.

---

## 12. Kebutuhan non-fungsional (ringkas)
- Bahasa antarmuka: Bahasa Indonesia.
- Responsif. Owner kemungkinan besar mereview lewat ponsel, jadi review brief dan preview harus nyaman di mobile.
- Unggahan video mendukung file Reels berukuran besar.
- Keamanan: pemisahan data per client, peran dicek di setiap aksi.

---

## 13. Asumsi dan pertanyaan terbuka

| # | Topik | Asumsi sementara | Perlu dikonfirmasi |
|---|---|---|---|
| 1 | Preview belum di-approve saat jam tayang tiba | Konten **tidak** tayang; status *Terlewat*, admin menentukan jadwal baru | Apakah setuju? |
| 2 | Membatalkan setelah terjadwal | Hanya admin yang bisa membatalkan jadwal; client meminta lewat komentar | Perlukah Owner bisa "tarik persetujuan" sendiri? |
| 3 | Slot Client | Tetap melewati review preview oleh Owner | Atau langsung terjadwal karena asetnya dari client sendiri? |
| 4 | Ringkasan plan & jadwal syuting | Hanya bisa dikomentari, tidak di-approve | Perlukah persetujuan terpisah untuk jadwal syuting? |
| 5 | Caption per platform | Satu caption default; admin bisa membedakan per platform | Cukup satu caption? |
| 6 | Jumlah Owner | Satu client bisa punya lebih dari satu Owner; satu approval Owner sudah cukup | Benar? |
| 7 | Laporan PDF | Laporan terbit bisa diunduh PDF | Perlu format lain (slide)? |
| 8 | Periode laporan | Mengikuti bulan kalender, atau mengikuti periode plan (23 Nov – 21 Des)? | Pilih salah satu |

---

## 14. Usulan urutan rilis

| Tahap | Isi | Nilai yang didapat |
|---|---|---|
| **1** | F1, F2, F3, F9, F10 | Plan dan approval brief pindah dari slide/chat ke dashboard |
| **2** | F4, F5 | Aset dan preview tidak lagi lewat WA/Drive |
| **3** | F6 | Publish otomatis |
| **4** | F7, F8 | Live report dan laporan bulanan |

Tahap 3 dan 4 bergantung pada persetujuan App Review Meta, jadi pengajuannya sebaiknya dimulai sejak tahap 1.
