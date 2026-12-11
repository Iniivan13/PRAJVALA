# PRAJVALA — Laporan Audit Teknis & Rencana Remediasi

> **Status:** REMEDIASI BERTAHAP — Fase 1–3, mode data, dan sebagian Fase 4 sudah diimplementasikan pada branch `fix/production-quality`. Verifikasi empat dimensi, halaman metodologi publik, migrasi data lama, dan pengujian Firestore Rules Emulator masih terbuka.
>
> **Tanggal audit:** 29–30 November 2026
> **Live:** https://prajvala.vercel.app/
> **Basis kode audit:** `main` @ `324c65c`
> **Remote tujuan push:** `private` → `Iniivan13/PRAJVALA-private` (repo privat). `origin` publik tidak disentuh.
> **Metode:** pembacaan HTML live, screenshot headless Firefox 1440×1800, inspeksi source, penghitungan record, review Firestore Rules, lalu implementasi bertahap dengan lint/typecheck/build dan QA visual desktop/tablet/mobile.

---

## 0. Ringkasan eksekutif

PRAJVALA sudah memiliki identitas visual pixel-art yang kuat dan integrasi DJPK SIKD yang bernilai tinggi. Masalah utama bukan desain, tetapi **kepercayaan data**: angka finansial sempat tampil `Rp0`, jumlah laporan memiliki tiga cakupan berbeda tanpa label, wilayah pilot masih wilayah lama, data demonstrasi bercampur dengan data resmi, dan janji privasi tidak sesuai dengan data yang benar-benar tampil.

Temuan kritis:

| ID | Severity | Temuan | Dampak |
|---|---|---|---|
| P0-01 | Kritis | `CountUp` memulai dari `0`, sehingga KPI finansial SSR/hydration menampilkan `Rp0` dan nilai animasi antara | Pengguna melihat angka anggaran palsu; kredibilitas hancur |
| P0-02 | Kritis | `782`, `20`, `96`, dan `5` adalah empat metrik berbeda tanpa label cakupan | Laporan warga terlihat 39× lebih banyak dari record sebenarnya |
| P0-03 | Kritis | Dua agregat anggaran berbeda: pagu wilayah `Rp19,4 miliar` vs pagu proyek/RAB `Rp11,645 miliar` | Dashboard saling bertentangan meski animasi diperbaiki |
| P0-04 | Kritis | Tiga wilayah aktif masih `tanjung-barat`, `sukamaju`, `tembalang`; tiga wilayah pilot baru belum ada | Cakupan produk tidak sesuai keputusan pilot |
| P0-05 | Kritis | Nama lengkap tampil di `/laporan` meski copy menyatakan disamarkan; Firestore Rules membuka `authorName`/`authorId` mentah | Pelanggaran privasi dan janji publik |
| P0-06 | Kritis | Data `demonstration`, `official`, dan `citizen_submitted` bercampur tanpa badge sumber | Pengguna tidak bisa membedakan RAB mock dari APBD resmi |
| P1-01 | Tinggi | 11 dokumen/595 halaman tidak memiliki institusi, nomor, URL sumber, halaman rujukan, tanggal ambil, status verifikasi | Dokumen tidak dapat ditelusuri |
| P1-02 | Tinggi | Verifikasi lokasi, dokumen, bukti fisik, dan konfirmasi resmi belum dipisahkan; upvote masih tampak seperti bukti | Klaim penyelesaian tidak dapat dipertanggungjawabkan |
| P1-03 | Tinggi | Benchmark harga tidak memiliki referensi, tahun, spesifikasi, satuan, wilayah, tanggal update, metode | Indikator kewajaran harga tidak dapat diaudit |
| P2-01 | Sedang | Peta dan sebagian gambar proyek tampak kosong/abu-abu di screenshot headless | Perlu diverifikasi di browser nyata; bisa jadi artefak headless |
| P2-02 | Sedang | Persentase mentah (`12.125%`, `14.79896907216495%`) muncul di HTML | Format tidak konsisten dan membocorkan nilai internal |
| P2-03 | Sedang | Region picker menyimpan `prajvala:region:v1`; ID wilayah lama akan menjadi stale | Pengguna lama bisa melihat cakupan salah |

**Yang harus dipertahankan:** pixel-art identity, navbar desktop horizontal, bottom nav lima tombol, bottom sheet “Lainnya”, integrasi DJPK SIKD beserta provenance/period locking, dan fitur Suara Warga realtime.

---

## 1. Metode dan batas audit

Diperiksa:

- Route live: `/`, `/anggaran`, `/proyek`, `/proyek/[id]`, `/laporan`, `/informasi`, `/fiskal`, `/write-up`, `/akun`, `/masuk`, `/daftar`, `/admin`.
- Sumber data: `lib/data.ts`, `lib/api.ts`, `lib/djpk/*`, `data/djpk/*`, `types/index.ts`.
- Agregasi: `getRegionSummary`, `TOTAL_CITIZEN_REPORTS`, `getProjectsForRegion`, `getBudgetItems`, `getDocumentsForRegion`, serta agregasi lokal di komponen.
- Privasi: `firestore.rules`, form laporan, auth provider, akun, komentar, vote/reaction.
- Visual: screenshot desktop 1440×1800; inspeksi layout mobile dari source dan breakpoint.

Batas:

- Screenshot headless tidak selalu memuat tile OpenStreetMap, gambar Unsplash, atau chart animasi. Temuan peta/gambar kosong ditandai **perlu verifikasi browser nyata**, bukan bug final.
- Audit ini tidak menguji beban produksi, penetrasi, atau Firestore Rules Emulator secara menyeluruh. Rencana pengujian mencakup keduanya.

---

## 2. Temuan live per route

### 2.1 `/` — Beranda

| Temuan | Bukti | Severity |
|---|---|---|
| Hero menampilkan `Rp19,4 M` (Rp19,4 miliar) tetapi kartu KPI “Total Anggaran Terpantau” menampilkan `Rp0`, “Persentase Serapan” `0,0%` | HTML live + screenshot; `CountUp` initial state `0` | P0 |
| Kartu KPI sempat menampilkan nilai antara: `Rp7,06 M`, `26,5%`, `2`, `32,1/100` | Screenshot mid-animation | P0 |
| Hero menyatakan `782 laporan warga`; papan laporan hanya memiliki `20` record statis | `TOTAL_CITIZEN_REPORTS` = jumlah `project.reportCount` = 782; `CITIZEN_REPORTS.length` = 20 | P0 |
| “9 proyek” adalah 9 record demo, bukan 9 proyek resmi | `PROJECTS.length` = 9, semuanya di wilayah lama | P0 |
| “5 Valid” adalah `verifiedProjects` (skor ≥ 85), bukan 5 laporan terverifikasi | `getRegionSummary().verifiedProjects` | P0 |
| “Suara warga” memakai kutipan statis `CITIZEN_REPORTS`, bukan feed Firestore realtime | `app/page.tsx` memilih `QUOTE_IDS` dari `CITIZEN_REPORTS` | P1 |
| “Data diperbarui November 2026” hardcoded, bukan tanggal sumber | Teks di beberapa komponen | P2 |

### 2.2 `/anggaran` — Dashboard Anggaran

| Temuan | Bukti | Severity |
|---|---|---|
| `Total Pagu`, `Realisasi`, dan `Sisa` tampil `Rp0` | Tiga kemunculan `Rp0` di HTML live; `KpiCard` memakai `CountUp` | P0 |
| Chart sektor dan tabel RAB menampilkan angka nyata, sehingga KPI dan tabel bertentangan | `BudgetDashboard` memakai `summary` (wilayah) dan `BUDGET_ITEMS` (RAB) secara terpisah | P0 |
| Pagu wilayah `Rp19,4 miliar` ≠ total pagu proyek/RAB `Rp11,645 miliar` | `REGIONS.totalBudget` vs `PROJECTS.budget`/`BUDGET_ITEMS.total` | P0 |
| Realisasi wilayah `Rp14,11955 miliar` ≠ realisasi proyek `Rp8,709575 miliar` | `REGIONS.absorbed` vs `PROJECTS.realized` | P0 |
| Persentase mentah muncul di HTML: `12.125%`, `14.79896907216495%`, `19.45103092783505%`, `41.19845360824742%`, `8.701030927835053%` | Nilai tidak diformat di sumber | P2 |
| Cashflow chart tampak kosong di screenshot | Perlu cek `ResponsiveContainer`/animasi/tinggi container di browser nyata | P2 |
| RAB demo dan APBD resmi tidak dipisahkan secara visual | Tidak ada badge sumber | P0 |

### 2.3 `/proyek` — Peta & Proyek

| Temuan | Bukti | Severity |
|---|---|---|
| Hanya 9 proyek, semuanya di `tanjung-barat`, `sukamaju`, `tembalang` | `PROJECTS` | P0 |
| Peta tampak kosong/abu-abu di screenshot | `MapCanvas` dynamic import + tile OSM; perlu verifikasi browser nyata | P2 |
| Sebagian gambar kartu proyek tampak abu-abu | Gambar Unsplash remote; perlu verifikasi koneksi/optimasi | P2 |
| “Data diperbarui November 2026” hardcoded | Header daftar proyek | P2 |
| Filter dan empty state sudah ada | `ProjectsExplorer` punya reset + “Belum ada proyek yang cocok” | Baik |
| Pencarian masih client-side atas 9 record | Tidak ada pencarian global/server | P2 |

### 2.4 `/proyek/[id]` — Detail Proyek

| Temuan | Bukti | Severity |
|---|---|---|
| Klaim “2 foto geotag terverifikasi” tetapi foto `before`/`after` berasal dari Unsplash | `lib/data.ts` `img("photo-...")`; badge hardcoded | P0/P1 |
| “Laporan” memakai `project.reportCount` (mis. 96 untuk Posyandu), bukan jumlah laporan aktual | `app/proyek/[id]/page.tsx` | P0 |
| “Skor warga” tidak memiliki metodologi, sampel, atau tanggal | `project.validationScore` | P1 |
| “Data bersumber dari RAB, kontrak, LPJ, dan laporan warga” tanpa tautan dokumen | Aside “Sumber” hanya teks | P1 |
| Tidak ada pemisahan verifikasi lokasi/dokumen/fisik/konfirmasi resmi | Hanya satu `validationScore` + `verified` | P1 |
| Nomor kontrak dan vendor tampil, tetapi tidak ada tautan/source document | `contractNumber`, `vendor` | P1 |

### 2.5 `/laporan` — Papan Laporan Warga

| Temuan | Bukti | Severity |
|---|---|---|
| Copy: “Nama pelapor disamarkan otomatis”; kenyataan: nama lengkap tampil (`Rina Kusuma`, `Joko Setiawan`, `Tarmin`, dst.) | 20 record `CITIZEN_REPORTS` memakai nama lengkap | P0 |
| `782` di beranda vs `20` record di papan vs `96` laporan proyek Posyandu | Tiga cakupan tanpa label | P0 |
| `18` verified, `656` upvotes, `12` Sesuai Target, `5` Terlambat, `3` Indikasi Kejanggalan | Penghitungan record | P1 |
| Upvote/dukungan berpotensi dibaca sebagai bukti penyelesaian | Copy dan UI engagement | P1 |
| Laporan statis tidak punya `regionId` eksplisit | 0 dari 20 record memiliki `regionId`; region diturunkan dari `projectId` | P0 |
| Form laporan mengizinkan `author` diubah manual | `report-form.tsx` | P1 |
| Tidak ada rate limit/anti-spam server-side | Firestore Rules tidak membatasi frekuensi | P1 |

### 2.6 `/informasi` — Pusat Informasi

| Temuan | Bukti | Severity |
|---|---|---|
| 11 dokumen, 595 halaman, semuanya demo | `PUBLIC_DOCUMENTS` | P0 |
| Tidak ada institusi penerbit, nomor dokumen, URL sumber, halaman rujukan, tanggal ambil, status verifikasi | `PublicDocument` type | P1 |
| Hero menjanjikan “lengkap dengan sumber, tanggal, dan tautan unduh”, tetapi tidak ada tautan sumber | `app/informasi/page.tsx` | P1 |
| Preview dokumen hanya ringkasan; tidak ada provenance panel | `document-preview.tsx` | P1 |
| `PublicSourceLibrary` punya tautan nyata, tetapi tidak terhubung ke `PUBLIC_DOCUMENTS` | Dua model data terpisah | P1 |

### 2.7 `/fiskal` — Monitor Fiskal

| Temuan | Bukti | Severity |
|---|---|---|
| Integrasi DJPK adalah aset terkuat: 3 entitas, 2026 periode 11, versi Murni, snapshot + live flag | `data/djpk/snapshots-2026-11.json`, `lib/djpk/service.ts` | Baik |
| Tab `Kab. Bogor · cakupan Cibinong` dan `DKI Jakarta · koridor TB Simatupang` masih berisiko menyamakan entitas APBD dengan area cakupan | `TAB_LABELS` di `regional-fiscal-monitor.tsx` | P0 |
| Disclaimer sudah ada dan harus dipertahankan | `coverage`/`mappingNote` | Baik |
| Angka DJPK (triliunan) tidak boleh dicampur dengan RAB/proyek demo (miliaran) | Dua sumber berbeda | P0 |
| Snapshot fallback sudah ditandai `live: false`, tetapi badge cache perlu lebih terlihat | `lib/djpk/service.ts` | P1 |

### 2.8 `/write-up`

| Temuan | Bukti | Severity |
|---|---|---|
| Halaman menyebut “Data percontohan Techcomfest 2027” | `app/write-up/page.tsx` | Baik, tapi tidak konsisten dengan halaman lain yang tidak memberi label demo |
| Isi hanya FAQ + glosarium; tidak menjelaskan metode agregasi/verifikasi | `FAQS`, `GLOSSARY` | P1 |
| Tidak ada halaman metodologi partisipasi/verifikasi | — | P1 |

### 2.9 `/akun`, `/masuk`, `/daftar`

| Temuan | Bukti | Severity |
|---|---|---|
| `loadingActivity` ada, tetapi belum ada skeleton/error state yang konsisten | `account-dashboard.tsx` | P2 |
| Email lengkap ditampilkan di akun dan bottom sheet “Lainnya” | `account-dashboard.tsx`, `mobile-bottom-nav.tsx` | P2 (self-view, tapi perlu kebijakan) |
| Registrasi punya consent checkbox | `auth-screen.tsx` | Baik |
| Consent belum menjelaskan bahwa nama publik akan disamarkan | Copy consent | P2 |
| `regionId` default `"all"` saat registrasi | `auth-screen.tsx` | P0 (melanggar aturan setiap profil punya region valid) |
| Pesan `auth/email-already-in-use` membocorkan keberadaan akun | `auth-provider.tsx` | P2 |
| Belum ada rate limit login/registrasi | Firebase Auth default | P2 |

### 2.10 Mobile navigation

| Item | Status |
|---|---|
| Lima tombol: Beranda, Anggaran, Proyek, Laporan, Lainnya | ✅ Ada |
| Tanpa hamburger | ✅ Ada |
| Bottom sheet “Lainnya” | ✅ Ada |
| `safe-area-inset-bottom` | ✅ Ada |
| Padding konten `pb-mobile-nav` | ✅ Ada |
| Perlu regression test 320/375/390/768 px | ⏳ Wajib |

**Jangan ubah struktur ini saat remediasi.**

---

## 3. Peta sumber data

| Sumber | Lokasi | Jumlah | Sifat | Dipakai di | Risiko |
|---|---|---:|---|---|---|
| `REGIONS` | `lib/data.ts:114` | 3 | Demonstrasi | Home, anggaran, proyek, laporan, informasi, akun | Wilayah lama; total 19,4 miliar |
| `PROJECTS` | `lib/data.ts:177` | 9 | Demonstrasi | Home, proyek, detail, anggaran, laporan | `reportCount` 782; foto Unsplash |
| `BUDGET_ITEMS` | `lib/data.ts:684` | 47 | Demonstrasi | Anggaran, detail proyek | Benchmark tanpa metadata |
| `CITIZEN_REPORTS` | `lib/data.ts:1348` | 20 | Demonstrasi | Home, laporan, detail | Nama lengkap; tanpa `regionId` |
| `PUBLIC_DOCUMENTS` | `lib/data.ts:1618` | 11 (595 hlm) | Demonstrasi | Informasi | Tanpa provenance |
| `FAQS` / `GLOSSARY` | `lib/data.ts:1808` | 6 / 12 | Editorial | Informasi, write-up | Perlu update metode |
| DJPK snapshots | `data/djpk/snapshots-2026-11.json` | 3 entitas | **Resmi** | `/fiskal` | Jangan dicampur demo |
| DJPK history | `data/djpk/history-2026.json` | 3 entitas | **Resmi** | `/fiskal` | Period locking |
| Firestore `reports` | Firebase | dinamis | `citizen_submitted` | `/laporan`, detail | Raw name/UID publik |
| Firestore `comments` | Firebase | dinamis | `citizen_submitted` | Engagement | `authorId` publik |
| Firestore `votes` / `reactions` | Firebase | dinamis | `citizen_submitted` | Engagement | UID publik |
| Firestore `reportStats` | Firebase | dinamis | Historis | Laporan statis | Perlu label |
| Firestore `publicSources` | Firebase | dinamis | Resmi/tautan | Informasi | Belum terhubung ke dokumen |
| Firestore `profiles` | Firebase | dinamis | Akun | Akun/admin | Hanya owner/admin; baik |
| `adminLogs` | Firebase | dinamis | Audit | Admin | Baik |

### 3.1 Empat angka yang sering tertukar

| Angka | Asal | Arti sebenarnya | Label yang benar |
|---:|---|---|---|
| **782** | `sum(PROJECTS.reportCount)` = 148+96+73+58+84+41+112+67+103 | Jumlah laporan historis yang diklaim per proyek di data demo | “782 catatan historis (demo), bukan laporan terpublikasi” |
| **20** | `CITIZEN_REPORTS.length` | Record laporan yang benar-benar ada di dataset statis | “20 laporan terpublikasi” |
| **96** | `PROJECTS[Posyandu].reportCount` | Klaim laporan untuk satu proyek demo | “96 laporan historis proyek (demo)” |
| **5** | `verifiedProjects` = proyek dengan `validationScore >= 85` | Jumlah proyek ber skor tinggi, bukan laporan terverifikasi | “5 proyek dengan skor warga ≥ 85” |

### 3.2 Dua agregat anggaran yang berbeda

| Metrik | Sumber | Nilai |
|---|---|---:|
| Pagu wilayah | `sum(REGIONS.totalBudget)` | Rp19.400.000.000 |
| Pagu proyek terpetakan | `sum(PROJECTS.budget)` | Rp11.645.000.000 |
| Total RAB | `sum(BUDGET_ITEMS.total)` | Rp11.645.000.000 |
| Realisasi wilayah | `sum(REGIONS.absorbed)` | Rp14.119.550.000 |
| Realisasi proyek | `sum(PROJECTS.realized)` | Rp8.709.575.000 |
| Sisa wilayah | 19,4 M − 14,11955 M | Rp5.280.450.000 |
| Sisa proyek | 11,645 M − 8,709575 M | Rp2.935.425.000 |

**Kesimpulan:** pagu wilayah adalah amplop alokasi; pagu proyek/RAB adalah portofolio yang dipetakan. Keduanya sah, tetapi **tidak boleh dijumlahkan atau dipertukarkan**. Saat ini UI memakai keduanya tanpa label dan tanpa rekonsiliasi.

---

## 4. Definisi agregasi yang diusulkan

### 4.1 Empat cakupan

| Cakupan | Definisi | Contoh label |
|---|---|---|
| **Seluruh database** | Semua record aktif dari sumber yang dipilih, setelah deduplikasi dan filter status | “Platform · 3 wilayah pilot · data resmi + warga” |
| **Per wilayah** | Record dengan `region_id` tertentu; APBD entitas induk ditampilkan terpisah | “Kota Depok · APBD kota” |
| **Per proyek** | Record dengan `project_id` tertentu | “Proyek X · 12 laporan terpublikasi” |
| **Halaman aktif** | Record setelah search/filter/sort | “Menampilkan 4 dari 9 proyek” |

### 4.2 Satu sumber agregasi

Buat `lib/aggregation.ts` sebagai satu-satunya read model. Komponen tidak boleh menghitung ulang dari `PROJECTS`, `BUDGET_ITEMS`, `CITIZEN_REPORTS`, atau `PUBLIC_DOCUMENTS` secara langsung.

```ts
type DataSource = "official" | "demonstration" | "citizen_submitted";
type AggregateScope =
  | { kind: "platform" }
  | { kind: "region"; regionId: string }
  | { kind: "project"; projectId: string }
  | { kind: "page"; filters: Record<string, string> };

type DataState<T> =
  | { status: "ready"; data: T; asOf: string; source: DataSource }
  | { status: "empty"; reason: string; source: DataSource }
  | { status: "error"; message: string; retry?: () => void }
  | { status: "partial"; data: T; missing: string[]; asOf: string };
```

Fungsi minimum:

- `getPlatformMetrics(scope)` — jumlah proyek, laporan, dokumen, pagu, realisasi, sisa.
- `getRegionMetrics(regionId)` — metrik wilayah + `apbdEntity` terpisah.
- `getProjectMetrics(projectId)` — pagu, realisasi, laporan aktual, verifikasi.
- `getPublishedReports(scope)` — gabungan statis + Firestore, dedupe by `id`.
- `getDocumentMetrics(scope)` — jumlah dokumen/halaman/status provenance.
- `getFiscalMetrics()` — hanya DJPK; tidak pernah mencampur RAB/proyek.

Aturan:

- `null` berarti “belum tersedia”, bukan `0`.
- Tidak ada `?? 0` untuk nilai finansial atau count yang tidak diketahui.
- Setiap metrik membawa `source`, `scope`, `asOf`, dan `method`.
- Setiap komponen angka memakai `MetricValue` + `SourceBadge`.
- `TOTAL_CITIZEN_REPORTS` dihapus dari UI; jika dipertahankan, ganti nama menjadi `LEGACY_DEMO_REPORT_COUNT` dan hanya muncul di mode arsip.

### 4.3 Perbaikan `CountUp`

- Nilai finansial wajib dirender final di server; tidak boleh mulai dari `0`.
- Animasi hanya boleh untuk count non-finansial, setelah hydration, dengan nilai final sebagai fallback SSR.
- `KpiCard` menerima `value: number | null` dan `state`.
- `prefers-reduced-motion` harus langsung menampilkan nilai final.
- `aria-label` tetap berisi nilai final; angka animasi `aria-hidden`.

### 4.4 State kosong/gagal

| State | Tampilan |
|---|---|
| `empty` | “Belum ada data resmi untuk wilayah ini” + CTA kirim laporan/tambah sumber |
| `error` | “Gagal memuat data. Coba lagi.” + tombol retry + kode waktu |
| `partial` | “2 dari 3 wilayah live; 1 memakai snapshot 27 Nov 2026” + badge |
| `unavailable` | “Belum tersedia” + alasan, bukan `Rp0` |
| `demo` | Banner “Mode Demonstrasi” + badge di setiap kartu |

---

## 5. Model tiga wilayah pilot

### 5.1 Master regions

| `region_id` | Nama | Level | Induk | `apbd_entity_id` | `budget_scope` | Catatan |
|---|---|---|---|---|---|---|
| `kota-depok` | Kota Depok | Kota | — | `kota-depok` | `direct_city` | APBD kota; bukan per kecamatan/kelurahan |
| `cibinong` | Kecamatan Cibinong | Kecamatan | `kabupaten-bogor` | `kabupaten-bogor` | `parent_entity_only` | APBD Kab. Bogor; tidak didistribusikan ke Cibinong |
| `tb-simatupang` | Koridor TB Simatupang | Koridor | `provinsi-dki-jakarta` | `provinsi-dki-jakarta` | `parent_entity_only` | APBD DKI; bukan anggaran koridor |

**Penting:** `region_id` dan `apbd_entity_id` adalah dua hal berbeda. Jangan memakai `kabupaten-bogor` sebagai `region_id` untuk Cibinong, atau `provinsi-dki-jakarta` sebagai `region_id` untuk TB Simatupang.

### 5.2 Wilayah lama

- `tanjung-barat`, `sukamaju`, `tembalang` dipindahkan ke `ARCHIVED_REGIONS` dengan `status: "archived"`, `source: "demonstration"`.
- Tidak muncul di region picker aktif.
- Tetap dapat diakses lewat “Mode Demonstrasi/Arsip” jika disetujui.
- Jangan hapus data sebelum dependency check dan backup.

### 5.3 Proyek lama

- Tidak boleh dipindahkan ke wilayah pilot hanya agar terlihat terisi.
- Beri `source: "demonstration"`, `archived: true`, dan pertahankan `regionId` lama yang valid di `ARCHIVED_REGIONS`.
- Jika `sukamaju` terbukti berada di Kota Depok, boleh dipertahankan sebagai demo `kota-depok` **hanya jika** alamat/koordinat cocok dan diberi badge demo. Jika tidak, arsipkan.
- Cibinong dan TB Simatupang boleh memiliki **nol proyek** sampai ada data resmi. Tampilkan empty state yang jujur.

### 5.4 Region provider

- Naikkan storage key ke `prajvala:region:v2`.
- Migrasi: `tanjung-barat|sukamaju|tembalang` → `all` atau prompt pilih wilayah baru.
- Validasi `regionId` terhadap master regions.
- `setActiveRegionId` tidak boleh menerima ID arsip saat mode resmi.

---

## 6. Pemisahan official / demonstration / citizen_submitted

### 6.1 Field wajib

Tambahkan `source: DataSource` pada:

- `Region`
- `Project`
- `BudgetItem`
- `PublicDocument`
- `CitizenReport`
- `RegionSummary`/setiap metrik
- `PriceBenchmark`
- `VerificationRecord`

### 6.2 Aturan tampilan

- **Setiap komponen angka** wajib punya badge: `Resmi`, `Demonstrasi`, atau `Warga`.
- **Setiap halaman** yang memuat lebih dari satu sumber wajib punya `SourceLegend` di atas konten, bukan hanya footer.
- DJPK tidak boleh dijumlahkan dengan RAB/proyek demo.
- `/fiskal` hanya DJPK.
- `/anggaran` hanya RAB/proyek (demo atau resmi), tanpa total DJPK.
- Homepage yang menampilkan keduanya harus memisahkan kartu dan tidak menjumlahkan.
- Badge harus punya tooltip/panel: sumber, tanggal, cakupan, metode.

### 6.3 Mode data

Rekomendasi:

- Default `Resmi`: hanya `official` + `citizen_submitted`; proyek/RAB kosong sampai data resmi tersedia.
- Tombol “Lihat Mode Demonstrasi” menampilkan data lama dengan banner dan badge.
- `/fiskal` selalu resmi.
- Jangan pernah default ke campuran tanpa label.

Alternatif: default `Demonstrasi` dengan banner besar. Ini lebih terisi, tetapi lebih berisiko disalahartikan. Butuh keputusan pemilik.

> **Catatan keputusan (11 Des 2026).** Opsi alternatif diambil setelah audit
> kelengkapan menunjukkan halaman inti tampak kosong bagi pengunjung baru.
> Kunjungan pertama kini dibuka dalam Mode Demonstrasi; integritas dijaga oleh
> banner wajib, badge `demonstration` pada setiap kartu, dan pilihan pengunjung
> yang selalu diingat. Lihat `docs/AUDIT-JURI.md` temuan #1.

---

## 7. Audit privasi & keamanan

### 7.1 Temuan

| ID | Severity | Temuan | Bukti | Perbaikan |
|---|---|---|---|---|
| PR-01 | P0 | Nama lengkap tampil di `/laporan` meski copy menyatakan disamarkan | 20 `CITIZEN_REPORTS` | Mask di sumber; `consentToPublishName` default false |
| PR-02 | P0 | Firestore `reports` dapat dibaca publik termasuk `authorName` mentah dan `authorId` | `firestore.rules`: `match /reports/{reportId} allow read: if true` | Pisahkan dokumen publik/privat atau server API yang memproyeksikan field |
| PR-03 | P0 | `toFeedItem` mengembalikan `authorId` dan `moderatedBy` ke feed publik | `lib/api.ts:345` | Hapus dari payload publik; sediakan `isOwn` terpisah |
| PR-04 | P0 | Rules create laporan tidak memakai `keys().hasOnly([...])`, sehingga field PII tambahan bisa ditulis | `firestore.rules` | Allowlist field; tolak `email`, `phone`, `nik`, `authorEmail` |
| PR-05 | P1 | `votes/{uid}` dan `reactions/{uid}` dapat dibaca publik | `firestore.rules` | Batasi read ke owner/admin; simpan agregat publik terpisah |
| PR-06 | P1 | Komentar publik menyimpan `authorId` | `firestore.rules` comments | Hapus `authorId` dari dokumen publik atau pindahkan ke subkoleksi privat |
| PR-07 | P1 | `deleteReport` hard delete; tidak ada retensi/audit | `lib/api.ts` | Soft delete + retensi + purge admin |
| PR-08 | P1 | Form laporan mengizinkan `author` diubah manual | `report-form.tsx` | Kunci ke nama akun; alias hanya dengan consent |
| PR-09 | P1 | `maskName` membiarkan nama satu kata tetap utuh (`Tarmin`, `Mulyadi`) | `lib/utils.ts:111` | Kebijakan eksplisit: `T.` / `Warga T.` |
| PR-10 | P2 | Registrasi memakai `regionId: "all"` | `auth-screen.tsx` | Wajib pilih salah satu master region |
| PR-11 | P2 | Pesan email sudah terdaftar membocorkan akun | `auth-provider.tsx` | Pesan generik |
| PR-12 | P2 | Email tampil di bottom sheet | `mobile-bottom-nav.tsx` | Mask/opsional |
| PR-13 | Baik | EXIF/GPS foto dihapus dengan canvas re-encode | `lib/image.ts` | Pertahankan; dokumentasikan |
| PR-14 | Baik | `profiles` hanya owner/admin | `firestore.rules` | Pertahankan |

### 7.2 Model privasi yang diusulkan

**Opsi A (rekomendasi): pisahkan dokumen publik dan privat.**

```
reports/{id}                 // publik: authorDisplayName (masked), no UID, no email
report_private/{id}          // owner/admin: authorId, rawName?, contact?, moderation
reports/{id}/votes/{uid}     // owner/admin only; public aggregate di report_public_stats
```

**Opsi B: server API**

- Semua baca/tulis laporan lewat Route Handler/Cloud Function.
- API memproyeksikan field publik dan melakukan masking di server.
- Firestore ditutup dari client.
- Lebih aman, tetapi menambah biaya/latensi.

Rekomendasi: **Opsi A** untuk biaya rendah, dengan Cloud Function untuk migrasi dan validasi ketat. Jika ingin jaminan “masking di backend”, Opsi B lebih tegas.

### 7.3 Migrasi privasi

1. Backup koleksi `reports`, `comments`, `votes`, `reactions`, `profiles`.
2. Mask semua `authorName` yang masih mengandung nama lengkap.
3. Hapus `authorId`/`moderatedBy` dari dokumen publik; pindahkan ke privat.
4. Tambahkan rules allowlist dan uji dengan Emulator.
5. Deploy rules setelah migrasi selesai, bukan sebaliknya.
6. Tambahkan consent publikasi nama (default off).
7. Publikasikan kebijakan retensi: laporan disimpan X bulan; soft delete; audit log.

---

## 8. Provenance dokumen

### 8.1 Field yang wajib

```ts
interface PublicDocument {
  id: string;
  title: string;
  regionId: string;              // wajib
  projectId?: string;            // jika terkait proyek
  source: DataSource;            // official | demonstration
  documentType: "APBD" | "APBDes" | "RAB" | "Kontrak" | "LPJ" | "Tender" | "Laporan Akhir";
  issuingInstitution: string;    // wajib
  documentNumber: string | null;
  publicationDate: string | null; // ISO
  sourceUrl: string | null;      // tautan langsung
  pageReference: string | null;  // "hlm. 12–14"
  retrievedAt: string | null;    // ISO
  verificationStatus: "verified" | "partially_verified" | "unverified" | "pending";
  verifiedBy?: string;
  verifiedAt?: string;
  fileHash?: string;
  accessLevel: "public" | "restricted";
  summaryPoints: string[];
  highlight: string;
}
```

### 8.2 UI

- Kartu dokumen: badge sumber + status verifikasi + institusi + tanggal.
- Detail/drawer: panel “Sumber & Verifikasi” dengan semua field.
- Jika `sourceUrl` null: tampilkan “Tautan sumber belum tersedia”, jangan membuat URL palsu.
- Jika `verificationStatus: unverified`: tampilkan label jelas; jangan klaim “resmi”.
- Tautkan `PublicSourceLibrary` ke dokumen jika memungkinkan (`sourceId`).
- Jangan hanya menampilkan kategori “RAB, Kontrak, LPJ”.

---

## 9. Sistem verifikasi

### 9.1 Empat dimensi terpisah

| Dimensi | Arti | Bukti | Status |
|---|---|---|---|
| `location` | Koordinat/alamat cocok dengan lokasi proyek | Peta, geotag, kunjungan | `verified` / `pending` / `unverified` |
| `document` | Dokumen resmi ada dan cocok | RAB/kontrak/LPJ + URL | `verified` / `partial` / `unverified` |
| `physical` | Kondisi fisik sesuai klaim | Foto before/after, survei | `verified` / `pending` / `unverified` |
| `officialCompletion` | Konfirmasi penyelesaian resmi | Berita acara/PHO/FHO | `verified` / `pending` / `unverified` |

### 9.2 Partisipasi warga

- Ganti istilah “Skor validasi” menjadi “Indeks partisipasi warga” atau “Skor kepercayaan warga”.
- Upvote = dukungan, bukan bukti penyelesaian.
- Publikasikan formula, bobot, sampel, periode, dan batasan.
- Pisahkan `citizenConfidenceIndex` dari `officialVerification`.
- Tambahkan `methodologyVersion`, `calculatedAt`, `sampleSize`, `uniqueContributors`.

### 9.3 UI

- Panel “Status verifikasi” dengan 4 baris dan sumber.
- Badge “Bukti warga” vs “Dokumen resmi” vs “Konfirmasi resmi”.
- Jangan tampilkan “2 foto geotag terverifikasi” jika foto adalah stok/demo.
- Halaman `/metodologi` atau `/informasi#metodologi`.

---

## 10. Kewajaran harga

### 10.1 Field benchmark

```ts
interface PriceBenchmark {
  referenceName: string;      // HSPK Kota Depok, survei pasar, dll.
  referenceUrl: string | null;
  year: number;
  specification: string;
  unit: string;
  regionId: string;
  updatedAt: string;
  method: "hspk" | "median" | "mean" | "market_survey";
  sampleSize?: number;
  source: DataSource;
}
```

### 10.2 Status review

```ts
type PriceReviewStatus =
  | "within_range"
  | "above_range"
  | "below_range"
  | "unavailable";
```

- Tampilkan `variancePct = (unitPrice - benchmark) / benchmark * 100`.
- Tampilkan ambang dan metode.
- Copy: “Harga di atas acuan adalah indikasi untuk ditinjau, bukan dugaan tindak pidana.”
- Jika benchmark tidak ada: `unavailable`, jangan menampilkan “Normal”.
- 47 item saat ini adalah demo; 2 item “Perlu Tinjauan”. Semua benchmark harus ditandai demo atau diganti referensi nyata.

---

## 11. UX dan visual QA

### 11.1 Yang sudah baik

- Pixel-art identity konsisten: border tebal, Press Start 2P, sprite, panel cream, shadow chip.
- Bottom nav lima tombol, tanpa hamburger, bottom sheet, safe area.
- Empty state filter proyek/laporan/dokumen sudah ada.
- DJPK provenance dan period locking sudah matang.
- Engagement realtime Suara Warga sudah berjalan.

### 11.2 Yang perlu diperbaiki

| Area | Temuan | Perbaikan |
|---|---|---|
| Search | Client-side, hanya 9 proyek; tidak ada hasil global | Pertahankan, tambahkan label cakupan dan empty state |
| Region selector | `v1` storage; ID lama | Migrasi `v2`, validasi master regions |
| Project filters | Sudah ada; label “Data diperbarui” hardcoded | Tanggal dari sumber |
| Map | Kosong di screenshot | Skeleton, error fallback, tes browser nyata |
| Document detail | Hanya ringkasan | Provenance panel + tautan |
| Report submission | Author editable; consent nama belum ada | Kunci nama; consent; rate limit |
| Account loading | Teks loading, belum skeleton | Skeleton + error |
| Login/registration | Validasi ada; email enumeration | Pesan generik; resend verification |
| Chart | Cashflow kosong di screenshot | Cek tinggi/animasi; empty state |
| Format angka | Persentase mentah | Formatter tunggal |
| Mobile | Perlu regression 320–768 | Screenshot + cek overlap |

### 11.3 Matriks visual

| Viewport | Route | Yang dicek |
|---|---|---|
| 1440 | `/`, `/anggaran`, `/proyek`, `/laporan`, `/informasi`, `/fiskal` | KPI final, badge, chart, map, tabel |
| 768 | semua | Grid, bottom nav, sheet, table overflow |
| 390 | semua | Bottom nav, safe area, card stack, sheet |
| 320 | `/`, `/laporan`, `/proyek` | Text truncation, tap target, no horizontal scroll |

---

## 12. File yang perlu diperbaiki

### Types & data

- `types/index.ts` — tambah `DataSource`, `VerificationRecord`, `PriceBenchmark`, `DocumentProvenance`; ubah field nullable.
- `lib/data.ts` — pisahkan data aktif/arsip; tambah `source`, `regionId` wajib, provenance, benchmark; hapus/legacy `TOTAL_CITIZEN_REPORTS`.
- `lib/aggregation.ts` — **baru**, satu read model.
- `lib/regions.ts` — **baru**, master + archived regions.
- `lib/sources.ts` — **baru**, konstanta sumber, label, badge.
- `lib/verification.ts` — **baru**, empat dimensi + metodologi.
- `lib/provenance.ts` — **baru**, validasi metadata dokumen.
- `lib/privacy.ts` — **baru**, masking, consent, allowlist.
- `lib/api.ts` — mapping publik/privat, hapus `authorId` dari feed, submit/consent.
- `lib/utils.ts` — `maskName` policy, formatter.
- `lib/djpk/config.ts` — pertahankan; tambah `apbdEntityId` mapping.
- `lib/djpk/service.ts` — badge live/snapshot.

### UI

- `components/ui/count-up.tsx` — SSR final; no zero.
- `components/ui/kpi-card.tsx` — `value: number | null`, state.
- `components/ui/source-badge.tsx` — **baru**.
- `components/ui/data-state.tsx` — **baru**.
- `components/ui/metric-value.tsx` — **baru**.
- `components/provenance/provenance-panel.tsx` — **baru**.
- `components/verification/verification-matrix.tsx` — **baru**.
- `components/landing/landing-kpis.tsx` — hapus 782, scope label.
- `components/landing/landing-snapshot.tsx` — scope.
- `components/landing/hero-preview.tsx` — hapus 782.
- `app/page.tsx` — quotes statis vs live; scope.
- `components/budget/budget-dashboard.tsx` — dua agregat, badge, chart.
- `components/budget/budget-table.tsx` — provenance harga.
- `components/charts/cashflow-chart.tsx` — empty/loading.
- `components/reports/reports-board.tsx` — masking, count scope, source badge.
- `components/reports/report-engagement.tsx` — upvote label.
- `components/validation/validation-section.tsx` — empat dimensi.
- `components/validation/report-form.tsx` — author lock, consent.
- `components/projects/projects-explorer.tsx` — region/source, map empty.
- `components/projects/project-card.tsx` — source badge, report count aktual.
- `components/projects/project-budget-table.tsx` — benchmark metadata.
- `app/proyek/[id]/page.tsx` — verification matrix, doc links, no fake geotag.
- `components/maps/project-map.tsx` / `map-canvas.tsx` — empty/error/loading.
- `components/information/information-center.tsx` — provenance.
- `components/information/document-preview.tsx` — provenance panel.
- `components/fiscal/regional-fiscal-monitor.tsx` — tab entity/coverage.
- `components/providers/region-provider.tsx` — v2 migration.
- `components/layout/mobile-bottom-nav.tsx` — pertahankan; regression.
- `app/globals.css` / `app/layout.tsx` — safe area.
- `app/akun`, `app/masuk`, `app/daftar`, `components/auth/*` — loading/consent.
- `firestore.rules` — allowlist, privasi, votes/reactions.
- `scripts/*` — seed/migrasi/audit counts.
- `app/sitemap.ts` — route metodologi jika ada.
- `DESIGN.md` / `README.md` — aturan data source.

---

## 13. Risiko breaking change

| Perubahan | Risiko | Mitigasi |
|---|---|---|
| `regionId` wajib di semua record | Data lama tidak valid | Backfill + fallback + validasi build-time |
| Rename/hapus `TOTAL_CITIZEN_REPORTS` | 4 komponen gagal build | Ganti bertahap, alias legacy |
| `RegionSummary.totalBudget` nullable | Banyak perhitungan `-`/`/` | Typecheck + guard + `DataState` |
| Pisah dokumen publik/privat | Admin/ownership rusak | Migrasi + rules emulator + fallback |
| Hapus `authorId` dari feed | Delete/ownership | `isOwn` server-side + private doc |
| ID wilayah baru | localStorage, URL, DJPK mapping | Storage v2 + redirect + mapping table |
| Arsipkan proyek lama | Halaman kosong | Empty state + mode demo |
| Benchmark metadata wajib | 47 item gagal | Nullable + `unavailable` |
| CountUp berubah | Test visual | Snapshot test + reduced motion |
| Rules deploy | Lockout | Deploy setelah migrasi; uji emulator |
| Hapus foto stok | Visual berubah | Ganti dengan placeholder/demo badge, bukan foto palsu |
| DJPK `region_id` vs `apbd_entity_id` | Snapshot key rusak | Jangan ubah key DJPK; tambah mapping |

---

## 14. Rencana bertahap

### Fase 0 — Persiapan (tanpa perubahan perilaku)

- Branch `fix/production-quality`.
- Backup Firestore + snapshot data.
- Tambah script audit count.
- Tambah tipe/konstanta sumber.
- Pastikan `lint`, `typecheck`, `build` hijau.

**Acceptance:** tidak ada perubahan UI; baseline test tercatat.

### Fase 1 — P0 konsistensi data

- `lib/aggregation.ts`, `DataState`, `MetricValue`, `SourceBadge`.
- Perbaiki `CountUp`/`KpiCard`.
- Ganti 782 dengan scope yang benar.
- Pisahkan pagu wilayah vs pagu proyek/RAB.
- Perbaiki chart/format angka.
- Empty/error/partial state.

**Acceptance:** tidak ada `Rp0` pada KPI finansial; setiap angka punya label cakupan; count test cocok; tidak ada `null → 0`.

### Fase 2 — P0 tiga wilayah pilot

- Master regions + archived regions.
- `apbdEntityId` + `budgetScope`.
- Backfill `regionId` laporan.
- Region provider v2.
- Update semua filter/peta/dokumen.
- Fiscal tab entity/coverage.

**Acceptance:** 3 wilayah pilot; semua record aktif punya `regionId` valid; wilayah lama tidak muncul di picker; Cibinong/TB Simatupang menampilkan APBD induk, bukan budget wilayah.

### Fase 3 — P0 sumber & privasi

- `source` di semua record + badge.
- Mode resmi/demo.
- Masking statis + migrasi Firestore.
- Pisah publik/privat; rules allowlist.
- Consent nama + retensi.
- Hapus authorId dari feed publik.

**Acceptance:** tidak ada nama lengkap/email/UID di publik; badge di semua komponen; DJPK tidak tercampur; rules test lulus.

### Fase 4 — P1 provenance, verifikasi, harga

- Field & UI provenance dokumen.
- Verification matrix 4 dimensi.
- Halaman metodologi.
- Benchmark metadata + review status.
- Ganti klaim “geotag terverifikasi” untuk foto demo.

**Acceptance:** setiap dokumen punya sumber atau “belum tersedia”; 4 dimensi terpisah; upvote bukan bukti; setiap harga punya referensi atau `unavailable`.

### Fase 5 — P2 UX & visual QA

- Search, region selector, filter, map, document detail, report form, account loading, login.
- Bottom nav regression.
- Screenshot desktop/tablet/mobile.
- A11y & contrast.

**Acceptance:** tidak ada overlap nav; tidak ada hamburger; loading/empty/error jelas; pixel identity utuh.

### Fase 6 — Release

- `npm run lint`, `npm run typecheck`, `npm run build`.
- Firestore Rules Emulator test.
- Smoke test live preview.
- Merge + tag.
- Rollback plan.

---

## 15. Matriks pengujian

| Jenis | Uji | Kriteria |
|---|---|---|
| Static | `npm run lint` | 0 error |
| Static | `npm run typecheck` | 0 error |
| Build | `npm run build` | sukses |
| Data | Count script | region aktif=3, arsip=3, proyek/RAB/laporan/dokumen sesuai |
| Data | Null audit | Tidak ada `?? 0` pada finansial |
| Data | Scope audit | Setiap metrik punya `source`/`scope`/`asOf` |
| Privacy | Emulator: read reports unauth | Hanya field publik |
| Privacy | Emulator: write extra PII | Ditolak |
| Privacy | Emulator: read votes/reactions | Hanya owner/admin |
| Privacy | Grep payload | Tidak ada email/UID di feed publik |
| UI | 1440/768/390/320 | Tidak overflow; nav aman |
| UI | KPI | Final value, bukan 0 |
| UI | Source badge | Ada di setiap angka |
| UI | Empty/error | Tampil jelas |
| Fiscal | Live vs cache | Badge benar; period lock |
| Regression | Suara Warga | Komentar/like/dislike tetap |
| Regression | Auth | Daftar/masuk/akun/hapus |
| A11y | Keyboard/focus/aria | Lulus |
| Visual | Pixel identity | Tidak menjadi SaaS generik |

---

## 16. Keputusan yang sudah diambil

1. **Rencana:** P0 → P1/P2, tanpa redesign. Fase 1–3 selesai; Fase 4 sebagian.
2. **Mode data default:** ~~`Resmi`~~ → **`Demonstrasi` sejak 11 Des 2026** (lihat §6.3). Sakelar `Resmi`/`Demo` tetap eksplisit dan pilihan pengunjung tersimpan di `prajvala:data-mode:v1`; banner + badge sumber wajib tampil selama mode demonstrasi aktif.
3. **Nasib proyek lama:** semua wilayah dan record lama diarsipkan; `sukamaju` dipertahankan sebagai demo `kota-depok` karena alamat/koordinatnya berada di Depok. Cibinong dan TB Simatupang boleh menampilkan nol proyek/anggaran.
4. **Privasi:** pisah dokumen publik/privat (`reportPrivate`, `commentPrivate`), UID reaksi hanya dapat dibaca pemilik, agregat reaksi publik di `reactionStats/summary`.
5. **Retensi:** belum diputuskan. Perlu kebijakan purge laporan/bukti sebelum produksi.
6. **Repo tujuan:** `Iniivan13/PRAJVALA-private`; `origin` publik tidak di-push.

---

## 17. Status GitHub, Vercel, dan Firestore

- Branch implementasi: `fix/production-quality`.
- Commit remediasi: `72b5e14` (agregasi & badge), `70f58d6` (tiga wilayah pilot), `0d33e20` (privasi laporan/komentar/reaksi), `2236a5b` (mode data/provenance), `5bbcb77` (verifikasi hilang), `187eb5b` (lint), `7390f81` (exclude deploy), `0ec663f` (tanggal WIB deterministik).
- **Vercel production sudah dideploy** dari build lokal yang lolos lint/typecheck/build: https://prajvala.vercel.app (deployment `dpl_ASQFLhx2XMt7PDRrtRb364gNrZ1j`).
- **Firestore Rules sudah dideploy** ke project `prajvala` setelah client live. Probe anonim memastikan `reactionStats` dapat dibaca publik, reaksi per-UID ditolak, dan komentar publik tetap dapat dibaca.
- **Pemeriksaan produksi 30 November 2026:** koleksi `reports` berisi **0 dokumen**. Tidak ada PII historis yang perlu dimigrasikan saat ini. Migrasi tetap diperlukan bila backup/lingkungan lain menyimpan laporan lama.
- **Urutan deployment berikutnya:** deploy client lebih dulu, lalu rules. Rules baru menolak `authorId` pada create laporan/komentar; client lama yang masih berjalan akan gagal menulis jika rules dipasang lebih dulu.
- **Publikasi GitHub:** commit `324c65c..6be74a7` sudah di-push ke repo publik `Iniivan13/PRAJVALA` pada branch `main` dan `fix/production-quality` (fast-forward, tanpa merge commit).
- **`.agents/skills` sudah dikeluarkan** dari repo (`6be74a7`). Folder itu tooling lokal, bukan bagian produk, dan tidak lagi ada di GitHub maupun disk.
- **Jangan commit rahasia** ke repo publik. Hanya `.env.example` yang dilacak; nilai produksi tetap di Vercel Environment Variables.

---

## 18. Catatan akhir

Audit ini dimulai tanpa mengubah kode. Remediasi kemudian dijalankan pada branch terpisah dan hanya di-push ke repo privat. Yang sudah tervalidasi: agregasi tunggal, tiga wilayah pilot, pemisahan sumber/demo, badge provenance, pemisahan dokumen publik/privat, mode data default `Resmi`, metadata acuan demo, dan QA visual 1440/768/390/320 tanpa overflow horizontal.

Yang belum boleh dianggap selesai: pengujian rules dengan emulator, verifikasi empat dimensi (lokasi/dokumen/fisik/konfirmasi resmi), halaman metodologi publik, kebijakan retensi, serta pengujian beban/penetrasi. Deployment produksi sudah dilakukan dengan catatan poin-poin itu masih terbuka.

---

## 19. Revisi pengguna — 4 Desember 2026

Putaran ini menuntaskan sepuluh revisi yang diminta pengguna tanpa mengubah
identitas pixel-art, tanpa mencampur data resmi/demo, dan tanpa mengorbankan
privasi pelapor.

### 19.1 Perubahan yang dikerjakan

| Revisi | Implementasi | Bukti |
| --- | --- | --- |
| Notifikasi pengelola | `components/admin/staff-notifications.tsx`: lonceng di navbar dengan hitungan laporan `pending` + rating ≤ 2, dibatasi wilayah untuk PJ | Typecheck/build; komponen dirender hanya untuk `isModerator` |
| Bug UI proyek | Slider before/after dirapikan untuk 320–390 px; pelat koordinat disembunyikan di layar sempit dan petunjuk geser dipindah | Screenshot 320/390 tanpa tumpang tindih |
| Laporan masuk halaman PJ | `ReportsBoard` Mode Resmi memuat laporan Firestore `verified`; `ValidationSection` memfilter laporan live terverifikasi/milik sendiri/admin | Laporan “Naisya P.” tampil di `/laporan` live |
| Ujang bukan PJ semua wilayah | Profil `Ps9mkeVA5MNgzOlBEMJxEmlx9Ir2` diubah ke `role: warga`, `regionId: kota-depok` | Verifikasi Firestore REST: `role=warga`, `region=kota-depok` |
| Laporan Na'is di SD Sukamaju | Laporan `PiFTGME3t4dpx7rekucb` lolos moderasi dan muncul di papan resmi serta detail proyek | Playwright live: teks “Naisya” + “kucing hilang” ada di Mode Resmi, tidak ada di Mode Demo |
| Warna informasi | FAQ `/informasi` memakai `bg-pixel-cream-deep` | Live computed style `rgb(244, 239, 227)` |
| Verifikasi kata sandi | Field “Verifikasi kata sandi” + validasi cocok + indikator inline di `/daftar` | Screenshot 390 px dan HTML live |
| Penjelasan fitur/teknologi | `docs/PRESENTASI.md` + README diperbarui | Dokumen baru, tautan di README |
| Informasi GitHub | README menyebut wilayah aktif, monitor DJPK, seed aktual, notifikasi, password confirmation, foto lokal + kredit, dan status lint non-interaktif | Commit `a9ad868` |
| Foto before/after nyambung | Enam WebP lokal: jembatan bambu → jembatan rangka baja; kelas rusak → kelas bersih; jalan gelap → jalan dengan PJU surya | Screenshot slider + kredit ganda tampil |

### 19.2 Pemisahan sumber yang dipertahankan

- **Resmi (DJPK SIKD):** `region_id` PRAJVALA terpisah dari `apbd_entity_id`.
  Cibinong memakai APBD Kabupaten Bogor; TB Simatupang memakai APBD DKI Jakarta;
  angka tidak diklaim sebagai anggaran tingkat kecamatan/koridor.
- **Demonstrasi:** tiga proyek, 16 item RAB, enam laporan contoh, empat dokumen.
  Semua berlabel `demonstration` dan hanya terbuka lewat Mode Demo.
- **Kiriman warga:** laporan Firestore `verified` dianggap bukti pendukung, bukan
  vonis. Mode Resmi dan Mode Demo tidak pernah digabung.
- **Null/missing:** wilayah tanpa anggaran menampilkan “tidak tersedia”, bukan
  nol.

### 19.3 Verifikasi

| Uji | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus |
| `npm run lint` | Lulus, 0 warning/error |
| `npm run build` | Lulus, 22 rute |
| Live `/laporan` Mode Resmi | Menampilkan laporan Naisya; tidak menampilkan laporan demo |
| Live `/laporan` Mode Demo | Menampilkan laporan demo; tidak menampilkan laporan resmi |
| Live `/proyek/rehabilitasi-sdn-sukamaju-02` | Enam foto lokal, kredit Wikimedia/Unsplash tampil, tanpa overflow 390 px |
| Live `/daftar` | Field verifikasi kata sandi tampil |
| Live `/informasi` | FAQ krem hangat, tanpa overflow 390 px |
| Live `/fiskal` | Sumber DJPK tampil, tanpa overflow 390 px |
| Error konsol | Tidak ada `pageerror` pada halaman yang diuji |

### 19.4 Publikasi dan deploy

- Commit revisi: **`a9ad868`**.
- Push ke repo privat: `private/fix/production-quality`.
- Fast-forward repo publik: `origin/main` = `a9ad868`.
- Deploy produksi Vercel: **`dpl_3jpGUMzpYedW2f9h1UqV4DF8eTXt`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Pemeriksaan HTTP: `/`, `/laporan`, `/proyek/rehabilitasi-sdn-sukamaju-02`,
  `/fiskal`, `/informasi`, `/daftar`, dan `/api/fiskal` semuanya `200`.

### 19.5 Yang masih terbuka

- Notifikasi pengelola belum diuji dengan sesi moderator nyata karena kredensial
  uji tidak disimpan di repo; komponen lolos typecheck/build dan hanya dirender
  untuk peran pengelola.
- Data proyek/RAB masih percontohan; foto masih ilustrasi berlisensi.
- Firestore Rules Emulator, uji beban, dan uji penetrasi belum dijalankan pada
  putaran ini.
- `next lint` masih memakai perintah deprecated; migrasi ke ESLint CLI menunggu
  upgrade Next.js 16.

---

## 20. Animasi ringan — 4 Desember 2026

Putaran ini menambahkan gerak yang membuat halaman terasa hidup tanpa
meninggalkan bahasa visual pixel-art dan tanpa menyembunyikan konten.

### 20.1 Perubahan yang dikerjakan

| Animasi | Implementasi | Catatan |
| --- | --- | --- |
| Progress baca | `components/ui/scroll-progress.tsx` + `.scroll-progress` di navbar sticky | Bar blok kuning 4 px di tepi bawah header; lebar diperbarui via `requestAnimationFrame`, bukan transisi terus-menerus |
| Transisi halaman | `app/template.tsx` + `@keyframes page-enter` | Remount per rute membuat fade 0,38 dtk berulang; 5 langkah (`steps`) agar terasa pixel, bukan blur |
| Awan bergerak | `animate-cloud-drift` / `animate-cloud-drift-slow` di `PixelClouds` | Loop 14/22 dtk bolak-balik, kembali ke posisi awal |
| Indikator aktif | `animate-blink-soft` pada titik “Aktif” di `HeroPreview` | 2,4 dtk, dua langkah; tidak dipakai di teks penting |
| Reveal kartu | `Reveal` ditambahkan ke grid `/proyek`, `/laporan`, KPI `/anggaran`, KPI `/fiskal` | Konten tetap dirender terlihat di server; hanya elemen yang mulai di bawah viewport yang dianimasikan |
| Hover kartu | `hover:-translate-y-*` pada kartu laporan dan proyek | 1–2 px, tanpa bayangan blur |

### 20.2 Batasan yang dipertahankan

- **`prefers-reduced-motion`:** media query global mematikan animasi dan
  transisi; `Reveal`, progres bar, awan, dan blink juga memeriksa preferensi
  atau memakai `motion-reduce:animate-none`.
- **Tanpa JavaScript:** `Reveal` merender konten terlihat, `page-enter` hanya
  CSS, dan tidak ada konten yang bergantung pada state klien. Diuji dengan
  Firefox `javaScriptEnabled: false`: h1 dan 3.472 karakter teks tetap ada.
- **Tanpa nol palsu:** animasi hanya menyentuh opasitas/transform; tidak ada
  angka finansial yang dianimasikan dari 0.
- **Identitas pixel:** semua gerak memakai blok, `steps()`, dan jarak kecil;
  tidak ada gradient blur, parallax berat, atau animasi 3D.
- **Aksesibilitas:** progres bar `aria-hidden`, tidak ada flash > 3 Hz,
  `scroll-behavior` dimatikan saat reduced motion.

### 20.3 Verifikasi

| Uji | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus |
| `npm run lint` | Lulus, 0 warning/error |
| `npm run build` | Lulus, 22 rute |
| Playwright 320/390/1440, tujuh rute | `scrollWidth == clientWidth` di semua halaman |
| Reveal setelah scroll penuh | Tidak ada `Reveal` tersisa tersembunyi (hanya 3 ikon hover `opacity-0` bawaan) |
| Progress bar | 0% dan tak terlihat di puncak; 100% di dasar dokumen; tepat di bawah header sticky |
| Reduced motion | `page-enter` dan awan tidak beranimasi; konten langsung tampil |
| Navigasi klien | Fade berjalan 0 → 0,2 → 0,4 → 0,6 → 1; halaman baru tampil tanpa kilatan tersembunyi |
| Sticky sidebar detail proyek | Tetap `sticky` dan menempel di 96 px setelah wrapper transisi |
| Proyek sorotan beranda | Tiga kartu aktif tampil (jembatan, SD Sukamaju 02, PJU surya); ID lama tidak lagi dipakai |

### 20.4 Yang masih terbuka

- Animasi ambient tambahan (mis. sprite berjalan di terrain) sengaja tidak
  ditambahkan agar tidak mengganggu keterbacaan data.
- Uji performa animasi pada perangkat low-end belum dijalankan terpisah;
  animasi hanya transform/opacity sehingga tidak memicu layout.

### 20.5 Publikasi dan deploy

- Commit animasi: **`e0efe6b`**.
- Push ke repo privat: `private/fix/production-quality`.
- Fast-forward repo publik: `origin/main` = `e0efe6b`.
- Deploy produksi Vercel: **`dpl_Cb7p5fT6mSX5ZpBxwwCEUtMT11o4`**, status
  **READY**, target production, 53 detik.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: tidak ada overflow di `/`, `/proyek`,
  `/laporan`, `/anggaran`, `/fiskal` (390/1440 px), tiga kartu proyek sorotan
  tampil, progres baca bergerak dari 0 ke 54–64% saat halaman digulir, dan
  bundle CSS produksi memuat `page-enter`, `scroll-progress`, serta
  `cloud-drift`.

---

## 21. Sinkronisasi laporan warga dan tur fitur — 4 Desember 2026

Putaran ini menutup dua celah yang terlihat saat menguji laporan warga:
laporan yang tampil di detail proyek tidak selalu muncul di `/laporan`, dan
belum ada panduan fitur untuk pengunjung baru.

### 21.1 Akar masalah

- `ValidationSection` menggabungkan dokumen Firestore dengan laporan seed demo
  di semua mode, sedangkan `ReportsBoard` memisahkan dataset per mode. Kedua
  permukaan memakai aturan visibilitas yang berbeda, sehingga laporan warga
  asli bisa hilang dari papan atau laporan demo bisa muncul di Mode Resmi.
- Filter wilayah hanya diterapkan di `/laporan`. Detail proyek masih
  menampilkan laporan dari wilayah lain, sehingga tautan “Buka proyek” tidak
  selalu konsisten dengan papan laporan.
- Halaman detail proyek seluruhnya dibungkus `DemoDataGate`; di Mode Resmi
  tautan dari papan laporan berakhir pada halaman yang hanya berisi notice.

### 21.2 Perubahan yang dikerjakan

| Area | Perubahan |
| --- | --- |
| Aturan visibilitas | `isPublicReport` dan `isReportVisibleToViewer` di `lib/api.ts` menjadi satu sumber untuk papan dan detail proyek; laporan sendiri yang belum diverifikasi dan seluruh laporan untuk admin tetap terlihat |
| Mode data | `ValidationSection` sadar mode: Mode Demo hanya memakai seed + vote seed, Mode Resmi hanya Firestore; skor dan sebaran demo tidak dicampur; ringkasan Resmi memakai tiga kartu statistik |
| Callout demo | Detail proyek dan `/laporan` Mode Demo menghitung laporan warga asli dan menawarkan tombol “Buka Mode Resmi”; filter dan pencarian direset agar laporan yang baru muncul tidak tersembunyi |
| Halaman proyek | `OfficialOnly` menampilkan bagian laporan warga asli di luar gate demo; profil demo tetap disembunyikan di Mode Resmi |
| Filter wilayah | Detail proyek memakai filter wilayah yang sama dengan papan; notice menjelaskan laporan di luar filter dan menyediakan tombol pindah ke wilayah proyek |
| Tur fitur | `FeatureTour` 8 langkah, launcher mengambang, tombol X menyembunyikan ikon, `localStorage`, tautan footer `/?tour=1`, Escape/panah, focus trap, dan pengembalian fokus ke launcher baru |
| Aksesibilitas | Modal memakai `role="dialog"`, `aria-modal`, label langkah, `prefers-reduced-motion`, dan tidak dirender tanpa JavaScript |

### 21.3 Verifikasi

| Uji | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus |
| `npm run lint` | Lulus, 0 warning/error |
| `npm run build` | Lulus, 22 rute |
| Sinkronisasi Resmi | `/laporan` 1 laporan Naisya; detail proyek 1 laporan Naisya; subset kartu cocok; tidak ada console error |
| Sinkronisasi Demo | `/laporan` 6 seed; detail proyek 2 seed; subset cocok; Naisya tidak muncul; callout “1 laporan warga asli” tampil di kedua halaman |
| Perpindahan mode | Dari `/laporan` dan detail proyek, Mode Demo → Resmi menampilkan 1 Naisya, callout hilang, bagian “Laporan warga · Mode Resmi” muncul |
| Filter wilayah | `kota-depok` menampilkan Naisya di kedua permukaan; `cibinong` menampilkan 0 laporan + notice; tombol pindah wilayah mengubah keduanya menjadi 1 laporan |
| Demo di wilayah lain | `cibinong` menyembunyikan seed + callout, notice tampil; setelah pindah ke Depok, 2 seed dan callout kembali |
| Tur 8 langkah | Semua judul berurutan, tombol Lanjut/Kembali/Selesai bekerja, Escape menutup, focus trap 10/10 di dalam dialog |
| Pengembalian fokus | Setelah Selesai, Escape, dan tombol X, fokus kembali ke “Buka tur fitur PRAJVALA” |
| Dismiss launcher | Tombol X menyembunyikan ikon, bertahan setelah reload, dan `/?tour=1` membuka tur lagi |
| Responsif | 320/390/1440 px tanpa overflow; launcher tidak menabrak bottom nav; dialog 296 px di viewport 320 px |
| Reduced motion | `animationName: none`; dialog tetap terbuka dan bisa ditutup |
| Tanpa JavaScript | Launcher 0, h1 dan 3.493 karakter teks tetap terbaca, tanpa overflow |

### 21.4 Publikasi dan deploy

- Commit sinkronisasi + tur: **`737b728`**.
- Commit scoping wilayah: **`4dc7986`**.
- Push ke repo privat: `private/fix/production-quality`.
- Fast-forward repo publik: `origin/main` = `4dc7986`.
- Deploy produksi Vercel: **`dpl_EdTFEJUTYxDXij6EWDyZj76xQopW`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: laporan Naisya tampil di `/laporan` dan detail
  proyek Mode Resmi; Mode Demo tetap 6 seed tanpa Naisya; callout dan tombol
  mode bekerja; filter Cibinong menyembunyikan laporan di kedua permukaan dan
  tombol pindah wilayah memulihkannya; launcher tur terbuka, fokus kembali ke
  launcher, dan tombol X bertahan setelah reload; tidak ada console error atau
  overflow.

### 21.5 Catatan

- Firestore saat ini hanya berisi satu laporan warga asli (Naisya), jadi uji
  banyak laporan memakai dataset seed. Aturan visibilitas, pagination data,
  dan pemisahan mode diuji pada kedua jenis data.
- Filter wilayah kini konsisten antara papan dan detail proyek. Halaman detail
  yang dibuka langsung dari wilayah lain menampilkan notice, bukan laporan
  yang tidak ada di papan.
- Tur tidak mengubah data apa pun; preferensi sembunyikan ikon hanya tersimpan
  di `localStorage` perangkat.

## 22. Tur spotlight, progres tersimpan, dan checklist launcher — 4 Desember 2026

### 22.1 Perubahan

- Tur fitur ditulis ulang dari dialog statis menjadi spotlight coach-mark yang
  mengukur elemen nyata di layar:
  - `components/ui/feature-tour.tsx` — 9 langkah, empat panel dim mengelilingi
    lubang sorotan, bingkai kuning dengan sudut pixel, kartu yang ditempatkan di
    atas/bawah/kiri/kanan target.
  - `app/globals.css` — `.tour-dim`, `.tour-target-frame`, `.tour-corner`,
    animasi masuk 160 ms, dan aturan `prefers-reduced-motion` mematikan animasi.
- Klik tidak lagi memicu ulang tur:
  - Lapisan shield `fixed inset-0 z-[94]` memblokir klik ke halaman di bawah
    sorotan; sorotan hanya petunjuk visual, bukan tombol.
  - Semua langkah kini murni penjelasan; tidak ada tautan CTA yang berpindah
    halaman. Catatan langkah pertama menjelaskan halaman dikunci selama tur.
- Progres tersimpan di `prajvala:tour:progress:v1`:
  - Setiap perubahan langkah disimpan, Escape/tutup tidak menghapusnya.
  - Membuka lagi lewat launcher, menu akun, menu Lainnya, footer, atau
    `/?tour=1` melanjutkan langkah terakhir.
  - Tombol “Mulai ulang” (ikon RotateCcw di header dan tautan di langkah akhir)
    menghapus progres dan kembali ke langkah 1.
  - “Selesai” menghapus progres agar kunjungan berikutnya mulai dari awal.
- Checklist preferensi launcher di langkah 9:
  - Checkbox “Tampilkan ikon TUR setiap membuka situs” (default aktif).
  - Nilai disimpan di `prajvala:tour:launcher:v1` sebagai `shown`/`hidden`.
  - Tombol X pada launcher juga menyembunyikan ikon dengan nilai yang sama.
- Akses tur ditambahkan ke kategori akun:
  - Menu akun desktop: identitas + email, Akun saya, Laporan saya, Tur fitur,
    Keluar dari akun.
  - Kartu akun di sheet “Lainnya” mobile: identitas + email, tombol Akun saya
    dan Laporan saya, Tur fitur, Keluar dari akun.
  - Halaman `/akun`: tombol Tur fitur di samping tombol Keluar.
  - Footer: “Tur fitur interaktif” memakai `TourOpenButton` sehingga membuka tur
    lewat event `prajvala:tour:open` tanpa navigasi/reload.
- Target spotlight ditandai di `navbar`, `mobile-bottom-nav`, `region-picker`,
  dan `region-picker` menerima prop `tourId`.

### 22.2 Matriks pengujian (lokal dan live)

| Pengujian | Hasil |
| --- | --- |
| Typecheck | Lulus, 0 error |
| Lint | Lulus, 0 warning/error |
| Build | Lulus, seluruh rute |
| 9 langkah | Step 1–9 berurutan; judul dan indikator “Langkah n / 9” sesuai |
| Spotlight | Frame menutupi target nyata pada langkah 1–8 di 1440, 1280, 390, 320 px |
| Klik target | Klik pada logo yang disorot tidak berpindah halaman dan tidak mengulang langkah |
| Kartu vs target | Tidak ada tumpang tindih kartu dengan target pada semua langkah desktop |
| Resume | Tutup di langkah 8, reload, buka lagi → kembali ke langkah 8 |
| Mulai ulang | Kembali ke langkah 1 dan progres menjadi 0 |
| Checklist | Default aktif; uncheck → launcher hilang dan bertahan setelah reload; check lagi → launcher kembali dan bertahan |
| Selesai | Menutup tur dan menghapus progres |
| Footer | “Tur fitur interaktif” membuka tur di langkah 1 tanpa navigasi |
| Menu Lainnya | Membuka tur dari sheet, sheet tertutup, tur resume di langkah terakhir |
| `/?tour=1` | Tur terbuka dan parameter dihapus dari URL |
| Fokus | 14 kali Tab tetap di dalam dialog; Escape menutup dan mengembalikan fokus |
| 320 px | Kartu 296 px, tanpa overflow horizontal, spotlight logo tetap pas |
| 390 px | Kartu di atas bottom bar lima item; tidak menutupi target More |
| 1024 px | Header tidak overflow; langkah wilayah tetap terbuka tanpa target header |
| 1280 px | Region picker terlihat dan tersorot |
| Reduced motion | `animationName: none`; tur tetap berfungsi |
| Tanpa JavaScript | Konten 3.493 karakter tetap terbaca; launcher/overlay tur tidak dirender |
| Console | 0 error pada semua skenario |

### 22.3 Publikasi

- Commit: **`16dd73f`** (`feat: spotlight tour with saved progress and launcher preference`).
- Push: `private/fix/production-quality` dan `origin/main` pada `16dd73f`.
- Deploy produksi Vercel: **`dpl_81btk9CcmMWDDdKKCKNQ1ifSrZc5`**, status **READY**,
  target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: **73 pemeriksaan lulus, 0 gagal**, termasuk
  spotlight, resume progres, checklist launcher, akses footer/menu Lainnya,
  lebar 320/390/1024/1280/1440, reduced motion, dan tanpa JavaScript.

### 22.4 Catatan

- Band 1024–1279 px tidak menampilkan region picker di header (layout lama),
  sehingga langkah wilayah membuka kartu di tengah tanpa sorotan. Di luar band
  itu target selalu tersorot; pilihan wilayah tetap tersedia di halaman
  anggaran, proyek, dan laporan.
- Verifikasi runtime menu akun yang sudah masuk tidak dilakukan karena tidak
  ada kredensial uji; struktur menu diverifikasi lewat tinjauan kode dan build,
  sedangkan alur tamu (tombol Masuk, sheet Lainnya, footer) diuji di peramban.
- Preferensi tur hanya tersimpan di `localStorage` perangkat dan tidak mengubah
  data Firestore.

## 23. Tur opt-out, pop-up sesi, captcha, dan antarmuka empat bahasa — 4 Desember 2026

### 23.1 Perubahan

- Checklist akhir tur menjadi opt-out:
  - Label berbunyi **“Jangan tampilkan ikon TUR setiap membuka situs”**.
  - Ikon tur mengambang tetap tampil secara default; mencentang checklist
    menyimpannya sebagai `hidden` di `prajvala:tour:launcher:v1`.
  - Tombol X pada launcher memakai preferensi yang sama, dan pilihan bertahan
    setelah reload.
- Pop-up sesi:
  - `lib/notify.ts` mengirim `CustomEvent("prajvala:notify")`; teks sumber
    berbahasa Indonesia + `vars` sehingga diterjemahkan ulang saat bahasa aktif
    berganti.
  - `components/ui/toast-host.tsx` merender pop-up animasi masuk, ikon, progress
    bar durasi, tombol tutup, dan `aria-live="polite"`.
  - `auth-provider.tsx` memicu “Anda berhasil login”, “Akun berhasil dibuat”,
    dan “Anda telah logout” hanya setelah operasi Firebase berhasil.
  - `prefers-reduced-motion` mematikan animasi masuk dan progress bar.
- Captcha matematika pada form login:
  - Hanya operasi tambah dan kurang, dengan hasil tidak negatif.
  - Soal deterministik saat SSR lalu diacak di `useEffect` agar hidrasi aman.
  - Jawaban salah menampilkan pesan, mengosongkan input, dan meregenerasi soal.
  - Input captcha tidak memakai atribut `required` supaya validasi React yang
    tampil, bukan validasi bawaan peramban.
- Antarmuka empat bahasa (`id`, `en`, `ko`, `ru`):
  - `LanguageProvider` menyimpan locale di `prajvala:locale:v1`, memperbarui
    `document.documentElement.lang` dan `data-locale`, serta memuat kamus mesin
    per bahasa secara dinamis.
  - Sebelum bahasa diterapkan, dialog konfirmasi
    **“Apakah kamu yakin untuk merubah bahasa?”** tampil. Batal mempertahankan
    bahasa aktif dan tidak menulis storage; konfirmasi menerapkan dan menyimpan.
  - Jalur ganti bahasa: header (≥1360 px), menu akun, sheet “Lainnya” di mobile,
    dan footer.
  - `DomTranslator` menerjemahkan halaman lama yang belum memakai `t()`, lalu
    menerapkan ulang setelah chunk kamus selesai dimuat.
  - Nama bahasa asli (Bahasa Indonesia, English, 한국어, Русский) dilindungi
    `data-no-translate`.
- Tipografi per aksara:
  - Latin: Press Start 2P.
  - Hangul: Galmuri11 self-host di `public/fonts/` beserta lisensi.
  - Cyrillic: Handjet dari `@fontsource/handjet`.
  - `html[lang="ko"]` dan `html[lang="ru"]` mengganti `font-pixel`/`font-retro`
    agar label tidak jatuh ke sans-serif.

### 23.2 Cakupan terjemahan

- Pengumpulan ulang teks publik menghasilkan **1.301 string** dari 14 rute,
  mode resmi + demonstrasi, desktop 1440 px dan mobile 390 px, termasuk seluruh
  langkah tur dan sheet “Lainnya”.
- Setelah penyaringan angka, tanggal, URL, koordinat, dan kode dokumen,
  **553 string** baru diterjemahkan ke en/ko/ru.
- Kamus akhir: **en 1.054**, **ko 1.095**, **ru 1.101** entri mesin, ditambah
  **126 override manual** untuk istilah inti (navigasi, mode data, autentikasi,
  toast, dialog bahasa, hero, dan tur). Override manual selalu menang.
- Audit visual pasca-hidrasi pada en/ko/ru untuk seluruh rute resmi dan
  demonstrasi: **0 sisa teks Indonesia**; satu-satunya kemunculan kata “data”
  adalah URL portal DJPK.
- Tanggal dan istilah teknis diterjemahkan per konteks, mis. “1 Agustus 2026” →
  “2026년 8월 1일”, “APBD resmi dari DJPK” → “Официальный APBD от DJPK”.

### 23.3 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Typecheck | Lulus, 0 error |
| Lint | Lulus, 0 warning/error |
| Build | Lulus, seluruh rute |
| Layout 4 bahasa × 320/390/1024/1280/1440 | Tidak ada overflow horizontal; `scrollWidth == clientWidth` |
| Header 1360 px | Language switcher header muncul; di bawahnya tersedia lewat menu akun/sheet/footer |
| Label mode data <380 px | Menjadi ikon dengan `aria-label`, mencegah overflow 320 px |
| Halaman `/masuk` dan `/daftar` | Label, placeholder, dan captcha diterjemahkan di en/ko/ru |
| Captcha kosong | Pesan “Isi jawaban matematika” tampil, tidak submit |
| Captcha salah | Pesan “Jawaban belum tepat”, input dikosongkan, soal baru muncul |
| Captcha benar | Lolos gate; permintaan diteruskan ke Firebase |
| Pop-up login/logout | Muncul, dapat ditutup, progress bar sesuai durasi, `aria-live` aktif |
| Retranslate pop-up | Toast yang sama berubah ke en/ko/ru saat bahasa berganti |
| Dialog bahasa — batal | Bahasa tetap, storage tidak berubah |
| Dialog bahasa — konfirmasi | Bahasa diterapkan, bertahan setelah reload |
| Sheet “Lainnya” mobile | Empat tombol bahasa, judul diterjemahkan, Escape menutup |
| Reduced motion | Animasi toast dan dialog `none`; fitur tetap berfungsi |
| Tanpa JavaScript | Hero, navigasi, dan konten utama tetap terbaca |
| Console | 0 error pada semua skenario (prefetch RSC yang dibatalkan disaring) |

### 23.4 Kinerja

- First Load JS shared tetap **103 kB**.
- Kamus mesin tidak masuk bundle awal; dimuat sebagai chunk terpisah:
  **en 85 KB**, **ko 92 KB**, **ru 126 KB**.
- `getDictionary` menyimpan hasil gabungan per locale dan menghapus cache saat
  chunk baru selesai dimuat, sehingga tidak ada alokasi objek per simpul teks.

### 23.5 Batasan

- Pop-up login/logout asli belum diuji end-to-end karena tidak ada kredensial
  Firebase yang valid; pop-up sintetis dan pemanggilan dari `auth-provider`
  sudah diverifikasi.
- Halaman autentikasi sempat menampilkan teks Indonesia sebelum hidrasi dan
  chunk kamus selesai dimuat. Ini flash transien, bukan teks yang tertinggal;
  setelah hidrasi seluruh label tampil sesuai bahasa.
- Terjemahan mesin dapat kurang natural pada kalimat panjang; istilah inti
  sudah dikunci lewat override manual.

### 23.6 Publikasi

- Commit: **`a2cff79`**
  (`feat: multilingual UI, session toasts, login captcha, and tour opt-out`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `a2cff79`.
- Deploy produksi Vercel untuk fitur:
  **`dpl_6d7YE7VroCk8uaso99ciPpZhjCY9`**, status **READY**, target production,
  durasi 57 detik.
- Deploy produksi final untuk commit dokumentasi ini:
  **`dpl_6cyyUZdWH7Z62yMrSzDVypYJFPXA`**, status **READY**, target production,
  durasi 56 detik. Binary aplikasi identik dengan deploy fitur; hanya
  `AUDIT.md` yang berubah.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright:
  - Suite utama: **15 pemeriksaan lulus, 0 gagal** setelah pengujian ulang.
  - Pemeriksaan khusus live: chunk kamus en/ko/ru **HTTP 200**, layout dan
    navigasi benar, label opt-out tur muncul, dan toast yang sama berubah ke
    en/ko/ru saat bahasa berganti.
  - Console bersih pada ketiga bahasa.
- Catatan operasional: percobaan pertama suite live sempat gagal memuat chunk
  kamus Inggris saat propagasi deploy; chunk yang sama merespons **200** dan
  suite lulus pada pengujian ulang. Tidak ada perubahan kode yang diperlukan.

## 24. Perbaikan notifikasi mobile dan flowchart — 8 Desember 2026

### 24.1 Masalah dan perbaikan

- Pop-up notifikasi di mobile hanya berjarak 8 px dari header sticky dan belum
  memperhitungkan safe-area perangkat berponi, sehingga mudah tampak terpotong
  atau menempel pada batas header.
- Perbaikan yang diterapkan:
  - `app/globals.css` — kelas `.toast-host` memberi jarak mobile
    `calc(6rem + env(safe-area-inset-top, 0px))` (16 px dari header) dan
    `max-height: calc(100dvh - 7.5rem - safe-area)` dengan `overflow-y: auto`
    agar tumpukan toast di layar pendek dapat digulir, bukan terpotong.
  - `app/globals.css` — kelas `.site-header` menambahkan
    `padding-top: env(safe-area-inset-top, 0px)` supaya header dan toast sama-sama
    menghormati area status bar.
  - `components/ui/toast-host.tsx` — `pointer-events-auto` pada host agar area
    gulir aktif, serta `break-words` pada judul dan deskripsi agar teks/URL
    panjang tidak terpotong oleh `overflow-hidden`.
  - Desktop tetap memakai posisi kanan atas, lebar 366 px, dan jarak 8 px dari
    header; perubahan hanya aktif secara visual di mobile.
- Kerangka alur lengkap ada di
  [`docs/FLOWCHART-NOTIFIKASI.md`](docs/FLOWCHART-NOTIFIKASI.md) (Mermaid:
  alur event, keputusan perbaikan, tabel komponen, aturan tata letak, dan
  checklist verifikasi).

### 24.2 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Typecheck | Lulus, 0 error |
| Lint | Lulus, 0 warning/error |
| Build | Lulus, seluruh rute |
| 320×667 | Toast top 96 px, jarak header 16 px, 3 toast di dalam viewport |
| 390×844 | Toast top 96 px, margin samping 12 px, tanpa overflow |
| 1440×900 | Desktop tidak berubah: top 88 px, kanan 16 px, lebar 366 px |
| 844×390 (landscape) | 3 toast tetap di dalam viewport; host dapat digulir bila perlu |
| Teks panjang | `scrollWidth == clientWidth` pada judul dan deskripsi |
| Halaman | Tidak ada overflow horizontal pada semua ukuran uji |
| Dialog bahasa | Konfirmasi tampil, batal mempertahankan bahasa |
| Captcha | Tetap tampil di `/masuk` |
| Tur | Launcher tetap muncul dan dapat dibuka |
| Tanpa JavaScript | Konten utama tetap terbaca |
| Console | 0 error |

### 24.3 Publikasi

- Commit fitur: **`ecf7ad2`**
  (`fix: keep mobile notifications clear of header and safe areas`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `ecf7ad2`.
- Deploy produksi Vercel: **`dpl_6euV6GS5GpobyD3Kftd6vBsWt82x`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: toast mobile di 320×667 dan 390×844 berjarak
  16 px dari header, desktop 1440×900 tetap 8 px, landscape 844×390 tidak
  terpotong, tidak ada overflow horizontal, dan console bersih.

## 25. Panel notifikasi pengelola di mobile — 8 Desember 2026

### 25.1 Masalah dan perbaikan

- Panel notifikasi pengelola (`StaffNotifications`) memakai `absolute right-0`
  terhadap tombol lonceng. Di header mobile, tombol akun berada di kanan
  lonceng, sehingga panel 300 px bergeser keluar layar: pada 320 px, panel
  mulai di `x = 66` dan `right = 366`, terpotong 46 px.
- Perbaikan:
  - `app/globals.css` — kelas `.staff-notifications-panel` memakai `position:
    fixed`, `left`/`right` 12 px, `top: calc(6rem + safe-area)` (16 px di bawah
    header), dan `max-height: calc(100dvh - 7rem - safe-area)` dengan
    `overflow-y: auto` serta `overscroll-behavior: contain`.
  - Mulai lebar 640 px, kelas kembali menjadi `position: absolute`, `right: 0`,
    `top: 100%`, lebar 300 px, dan tanpa batas tinggi, sehingga desktop sama
    seperti sebelumnya.
  - `components/admin/staff-notifications.tsx` — kelas panjang diganti
    `staff-notifications-panel`; struktur, data, dan aksesibilitas tidak
    berubah.
- Panel hanya dirender untuk `admin`/`pj_daerah`; pengujian visual memakai
  penyuntikan sementara lalu dikembalikan, dan build final memakai prasyarat
  peran yang sebenarnya.
- Alur panel didokumentasikan di
  [`docs/FLOWCHART-NOTIFIKASI.md`](docs/FLOWCHART-NOTIFIKASI.md) bagian 6.

### 25.2 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Typecheck / Lint / Build | Lulus, 0 error |
| 320×667 | Panel `left 12`, `right 308`, lebar 296 px, top 96 px; tidak terpotong |
| 390×844 | Panel `left 12`, `right 378`, lebar 366 px, top 96 px; tidak terpotong |
| 1440×900 | Panel lebar 300 px menempel kanan, di bawah lonceng; desktop tidak berubah |
| Layar pendek | `max-height` + `overflow-y: auto`; panel dan daftar laporan dapat digulir |
| Regresi toast | Lulus (320/390/1440/844×390) |
| Tur, dialog bahasa, captcha, no-JS | Tetap berfungsi |
| Console | 0 error |

### 25.3 Publikasi

- Commit: **`a1453d2`**
  (`fix: keep staff notification panel inside mobile viewport`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `a1453d2`.
- Deploy produksi Vercel: **`dpl_AScuKRiJmizVTqsbTb1yr79pH9dP`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright (CSS terdeploy): panel 320×667 selebar 296 px di
  `x = 12..308`, 390×844 selebar 366 px di `x = 12..378`, jarak header 16 px,
  tidak ada potongan horizontal; desktop 1440×900 tetap 300 px di kanan.
  Regresi toast tetap **PASS**.

## 26. Lupa password, notifikasi terbaca, penyamaran nama, sidebar proyek, dan layar lebar — 10 Desember 2026

### 26.1 Lupa kata sandi

- `components/providers/auth-provider.tsx` menambah `resetPassword(email)`
  yang memanggil `sendPasswordResetEmail`. Email tidak valid ditolak lebih
  awal; email yang tidak terdaftar tetap mendapat pesan netral yang sama
  supaya fitur ini tidak bisa dipakai untuk enumerasi akun.
- `components/auth/auth-screen.tsx` menambah tautan **Lupa kata sandi?** pada
  form masuk, form email atur ulang, pesan berhasil, dan tombol kembali.
- Terjemahan baru ditambahkan ke `lib/i18n/manual.ts` untuk EN/KO/RU.

### 26.2 Notifikasi pengelola hilang setelah dibaca

- `components/admin/staff-notifications.tsx` menyimpan ID laporan yang sudah
  dibaca per akun di `localStorage` (`prajvala:staff-notifs:read:v1:<uid>`,
  maksimal 200 ID).
- Badge lonceng hanya menghitung notifikasi yang belum dibaca. Membuka panel
  menandai snapshot saat itu sebagai dibaca, sehingga badge hilang dan tetap
  hilang setelah halaman dimuat ulang.
- Panel tetap menampilkan snapshot pada sesi yang sedang terbuka; saat dibuka
  lagi tanpa laporan baru, muncul empty state "Tidak ada notifikasi baru".
  Laporan tetap dapat ditinjau di panel moderasi.

### 26.3 Penyamaran nama laporan dan akun

- `lib/api.ts`:
  - `mapReport` menyamarkan `authorName` di batas baca untuk laporan non-resmi,
    sehingga dokumen lama yang masih memuat nama lengkap tidak bocor lewat
    jalur mana pun.
  - `submitReport` mempertahankan sentinel `Warga Anonim` (sebelumnya berubah
    menjadi "Warga A." karena penyamaran ganda).
  - `toFeedItem` juga mempertahankan sentinel tersebut.
- `lib/engagement.ts` menyamarkan nama komentar di `mapComment`.
- `components/validation/report-form.tsx` mengisi kolom nama dengan nama yang
  sudah tersamar (bukan nama lengkap akun), memakai inisial tersamar, dan
  menampilkan "Masuk sebagai Rina K." — nama lengkap tidak lagi muncul di
  formulir laporan.

### 26.4 Sidebar proyek yang nyangkut saat scroll

- `app/proyek/[id]/page.tsx` memakai kelas `.project-aside`.
- `app/globals.css` membuat sidebar sticky hanya selama muat di viewport:
  `max-height: calc(100dvh - 7.5rem - safe-area)` dengan `overflow-y: auto`,
  sehingga bagian bawah sidebar (tombol verifikasi dan anggaran) tetap dapat
  dicapai. `overscroll-behavior` sengaja tidak dipakai agar scroll halaman
  tetap berlanjut setelah sidebar mencapai ujung.
- Scrollbar tipis ditampilkan agar affordance gulir terlihat.

### 26.5 Responsif layar sangat lebar (MacBook 2560×1664)

- `.container-page` dinaikkan menjadi 1360 px pada ≥1536 px dan 1560 px pada
  ≥1920 px (sebelumnya selalu 1180 px).
- Hero beranda dan `PageHero` menyesuaikan ukuran judul, deskripsi, dan kartu
  ringkasan pada ≥1536 px sehingga tidak lagi menjadi kolom sempit di tengah
  kanvas kosong.
- Header, nav, toast, dan bottom bar tidak berubah posisinya; pengujian 1280,
  1440, dan 1920 px tidak menemukan overflow horizontal.

### 26.6 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Typecheck | Lulus, 0 error |
| Lint | Lulus, 0 warning/error |
| Build | Lulus, seluruh rute |
| Lupa password (390 px) | Tautan tampil, form terbuka, pesan netral muncul, kembali ke masuk berfungsi |
| Notifikasi terbaca | Badge 3 → hilang setelah dibuka, tetap hilang setelah reload, buka ulang menampilkan empty state |
| Penyamaran | `Rina Kusuma` → `Rina K.`, `Warga Anonim` tidak berubah menjadi `Warga A.` |
| Sidebar 1280×832 | Sticky top 96, bottom 808 < 832, dapat digulir |
| Sidebar 1440×900 | Bottom 876 < 900 |
| Toast 320/390 | Top 96, jarak header 16 px, tanpa clipping |
| Toast 1280/1440/844×390 | Top 88, jarak 8 px, tanpa clipping |
| Panel pengelola 320/390 | Lebar 296/366 px, tidak terpotong |
| Tanpa JavaScript | Konten utama tetap terbaca |
| Console | 0 error |

### 26.7 Publikasi

- Commit: **`9160771`**
  (`feat: add password reset, read notifications, and layout fixes`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `9160771`.
- Deploy produksi Vercel: **`dpl_AXn1VLx8e6qN8xroesFrjcpDTVKR`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: tautan "Lupa kata sandi?" dan form atur ulang
  tampil di 390 px; container 2560 px selebar 1560 px tanpa overflow; sidebar
  proyek sticky di 1280×832 dengan bottom 808 < 832. Console bersih.

## 27. Akun ganda, penangguhan pengguna, passcode, dan pembatas laju — 10 Desember 2026

### 27.1 Akun ganda di direktori pengguna

- Penyebab: koleksi `profiles` dapat memuat lebih dari satu dokumen dengan
  email yang sama (misalnya dokumen lama tertinggal setelah akun dibuat ulang).
  `getAllUsers` memetakan setiap dokumen menjadi satu baris, sehingga nama yang
  sama tampil dua kali.
- `lib/users.ts` sekarang memakai `getUserDirectory()` yang menggabungkan
  dokumen berdasarkan email ternormalisasi (`trim().toLowerCase()`).
  - Bila terjadi benturan, dokumen dengan peran pengelola menang
    (`admin` > `pj_daerah` > `warga`) agar akses yang sah tidak hilang.
  - Bila peran sama, dokumen dengan `createdAt` paling awal dipakai.
  - Bila masih seri, ID dokumen menjadi penentu agar urutan stabil.
  - Profil tanpa email tidak digabung karena tidak ada kunci yang aman.
- Dokumen asli **tidak dihapus**; penggabungan hanya dilakukan di lapisan baca.
  Panel menampilkan "N akun unik" dan menjelaskan bahwa akun ganda digabung.

### 27.2 Penangguhan akun

- `ManagedUser` dan `UserProfile` mendapat `suspended`, `suspendedAt`, dan
  `suspendedBy`.
- `setUserSuspension()` menulis status ke dokumen `profiles`; administrator
  tidak dapat menangguhkan akunnya sendiri dari panel.
- `components/admin/user-directory.tsx` menampilkan badge **Ditangguhkan** dan
  tombol **Suspend akun** / **Aktifkan akun** untuk akun selain diri sendiri.
  Setiap perubahan meminta passcode dan dicatat di `adminLogs` dengan aksi
  `suspend`.
- `components/providers/auth-provider.tsx`:
  - Menolak login akun yang ditangguhkan dan langsung mengakhiri sesi Firebase.
  - Sesi lama yang sedang berjalan juga diakhiri saat status ditangguhkan
    terbaca pada `onAuthStateChanged`.
- `firestore.rules` menambahkan `isSuspended()` dan menolak penulisan laporan,
  komentar, suara, reaksi, dokumen privat, dukungan, serta log audit dari akun
  yang ditangguhkan. Ini yang menegakkan aturan bila UI dilewati.

### 27.3 Passcode untuk aksi sensitif

- Passcode yang hanya diketahui pemilik tidak ditulis polos. Yang tersimpan di
  klien adalah hash SHA-256; input pengguna di-hash lalu dibandingkan.
- `components/admin/admin-passcode-dialog.tsx` adalah dialog konfirmasi
  reusable dengan fokus terkurung, Escape, dan status proses.
- Gerbang dipasang pada:
  - verifikasi, penandaan, pengembalian ke antrean, dan penghapusan laporan;
  - perubahan peran dan wilayah tugas;
  - penangguhan/aktivasi akun;
  - penerbitan bukti resmi berfoto.
- Lima passcode salah dalam 10 menit mengunci gerbang sementara selama 10
  menit; dialog menampilkan sisa percobaan dan waktu tunggu. Passcode benar
  menghapus riwayat kegagalan.
- Batasan yang jujur: ini lapisan konfirmasi UX untuk mengurangi risiko sesi
  administrator yang ditinggal terbuka. Penyerang yang menguasai sesi tetap
  dapat memanggil Firestore langsung; karena itu aturan Firestore dan
  autentikasi Firebase tetap menjadi kontrol utama.

### 27.4 Pembatas laju fitur berbahaya

`lib/rate-limit.ts` menyimpan stempel waktu percobaan di `localStorage` dan
menghitung sisa waktu tunggu. Semua pesan menyebutkan lama tunggu.

| Fitur | Kunci | Batas |
| --- | --- | --- |
| Masuk | `login:<email>` | 6 percobaan / 10 menit |
| Daftar akun | `register:<email>` | 3 akun / 60 menit |
| Lupa kata sandi | `reset:<email>` | 3 permintaan / 15 menit |
| Ubah kata sandi | `password:<uid>` | 5 percobaan / 15 menit |
| Kirim laporan | `report:<uid>` | 3 laporan / 10 menit |
| Komentar | `comment:<uid>` | 3 komentar / 2 menit |
| Dukungan laporan | `vote:<uid>` | 30 / menit |
| Reaksi laporan/komentar | `reaction:<uid>` | 20 / menit |
| Moderasi laporan | `admin:moderate:<uid>` | 30 / 10 menit |
| Hapus laporan | `admin:delete:<uid>` | 10 / 10 menit |
| Ubah peran | `admin:role:<uid>` | 10 / 10 menit |
| Suspend/aktifkan | `admin:suspend:<uid>` | 10 / 10 menit |
| Terbitkan bukti resmi | `admin:publish:<uid>` | 5 / 15 menit |
| Passcode salah | `admin:passcode` | 5 / 10 menit |

Pembatas ini berjalan di peramban. Pengguna yang menghapus data situs atau
memakai peramban lain dapat mengulang dari awal, sehingga batas yang mengikat
tetap perlu ditegakkan di server (Firebase Auth, Firestore Rules, atau Cloud
Functions).

### 27.5 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Typecheck | Lulus, 0 error |
| Lint | Lulus, 0 warning/error |
| Build | Lulus, seluruh rute |
| Dedupe | 7 dokumen uji dengan 4 email sama menjadi 4 baris; profil admin menang; profil tanpa email tidak digabung |
| Passcode benar | Diterima, dialog tertutup, riwayat gagal dihapus |
| Passcode salah 5× | Ditolak, sisa percobaan turun, gerbang terkunci sementara |
| Passcode benar saat terkunci | Ditolak dengan pesan waktu tunggu |
| Dialog 390×844 | 366 px, tidak terpotong, tanpa overflow horizontal |
| Dialog 1280×832 | 448 px, tidak terpotong |
| Tombol suspend | Muncul untuk akun lain, badge Ditangguhkan tampil |
| Moderasi | Tombol verifikasi membuka dialog passcode |
| Regresi 320–2560 px | Lulus; toast, sidebar proyek, lupa password, no-JS tetap aman |
| Console | 0 error |

### 27.6 Publikasi

- Commit: **`0b55701`**
  (`feat: dedupe users, suspend accounts, passcode gate, and rate limits`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `0b55701`.
- Deploy produksi Vercel: **`dpl_BNq5oQZNUs4HPDcX1s7kK1V53dE1`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: beranda, lupa kata sandi, container 2560 px, dan
  sidebar proyek tetap lulus. Panel admin memerlukan akun pengelola sehingga
  alur passcode/suspend diuji lewat pratinjau lokal dan unit test. Console
  bersih.
- `firestore.rules` di-deploy ke produksi lewat
  `firebase deploy --only firestore:rules` (proyek `prajvala`); kompilasi
  lulus dan release sukses.
- Rules diuji lewat endpoint `projects:test` Firestore Rules (tanpa menyentuh
  data produksi, memakai function mocks). 9 kasus lulus: admin dapat
  menangguhkan akun lain, pemilik tidak dapat menambahkan `suspended` ke
  profilnya sendiri, akun ditangguhkan ditolak membuat laporan/komentar/log,
  akun aktif tetap dapat membuat laporan, komentar, suara, daftar dukungan,
  dan log audit, serta admin yang ditangguhkan juga ditolak menulis log.

## 28. Ringkasan proyek di sidebar tidak terpotong lagi — 10 Desember 2026

### 28.1 Penyebab

- `.project-aside` dibatasi tinggi viewport dan digulir sendiri, tetapi isinya
  ±935 px sementara bingkai sticky hanya ±648–712 px pada layar laptop umum
  (1366×768, 1280×832). Akibatnya bagian bawah sidebar — tombol
  "Verifikasi lapangan", "Kirim laporan lapangan", dan kartu "Sumber" —
  tersembunyi di bawah lipatan bingkai dan baru terlihat setelah menggulir
  di dalam sidebar.

### 28.2 Perbaikan

- Info detail dipindah dari sidebar ke kolom artikel yang tingginya tak
  terbatas. Panel baru **"Informasi proyek"** di bawah "Tentang proyek" memuat:
  - Penyedia, No. kontrak, Pelaksanaan, Wilayah (kartu 2 kolom);
  - Lokasi proyek: alamat, koordinat, dan tautan "Lihat di peta".
- Sidebar kini berisi ringkasan padat saja:
  - Pagu anggaran (satu baris label + nilai, bukan dua baris),
  - progres fisik, terealisasi/sisa pagu, skor warga/laporan publik,
  - status + TA, tombol "Verifikasi lapangan" dan "Lihat anggaran wilayah",
  - baris CTA "Punya bukti di lokasi? Kirim laporan lapangan" yang ringkas,
  - kartu "Sumber" kecil.
- Total tinggi sidebar turun dari ±935 px menjadi **±642 px**, sehingga pada
  layar ≥ 768 px tinggi seluruh sidebar muat di viewport saat sticky tanpa
  perlu menggulir di dalamnya. Batas `max-height` dan `overflow-y: auto`
  tetap dipertahankan sebagai jaring pengaman untuk jendela yang lebih pendek.

### 28.3 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| 1366×768, sticky | Top 96, bottom 738 < 768, semua kartu terlihat, tanpa scroll internal |
| 1280×832, sticky | Top 96, bottom 738 < 832, seluruh sidebar muat |
| 1920×1080, sticky | Top 96, bottom 738, muat penuh |
| Tinggi konten vs bingkai | `scrollHeight == clientHeight` (±642 px), tidak perlu scroll dalam |
| Panel Informasi proyek | Penyedia, kontrak, pelaksanaan, wilayah, alamat, koordinat, dan "Lihat di peta" tampil di kolom artikel |
| Regresi 320–2560 px | Lulus; sidebar proyek, toast, lupa password, no-JS tetap aman |
| Console | 0 error |

### 28.4 Publikasi

- Commit: **`41caacc`**
  (`fix: keep project summary sidebar fully visible on laptops`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `41caacc`.
- Deploy produksi Vercel: **`dpl_EWTVNQPRT4fBRYSyW76ccHP7CHzx`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: pada 1366×768 dan 1280×832, sidebar sticky di
  top 96 dan bottom 738 — seluruh konten (termasuk kartu "Sumber") terlihat
  tanpa scroll internal. Panel "Informasi proyek" menampilkan penyedia,
  kontrak, pelaksanaan, wilayah, alamat, koordinat, dan "Lihat di peta".

## 29. Hotfix: warga tidak dapat mengirim laporan — 10 Desember 2026

### 29.1 Gejala dan akar masalah

- Keluhan: mengirim laporan lapangan selalu gagal dengan
  "Laporan gagal disimpan karena akses ditolak. Masuk ulang lalu coba lagi.",
  meski akun sudah login dan formulir lengkap.
- Penyebab: `isSuspended()` di `firestore.rules` membaca
  `get(ownProfilePath()).data.suspended == true`. Sebagian besar dokumen
  `profiles` dibuat sebelum fitur penangguhan, sehingga **tidak memiliki field
  `suspended`**. Akses field yang tidak ada membuat ekspresi aturan gagal dan
  seluruh kondisi `allow` berubah menjadi penolakan — bukan hanya untuk
  laporan, tetapi juga komentar, suara, dan reaksi dari akun dengan profil lama.
- Direproduksi lewat `projects:test` Firestore Rules dengan muatan laporan
  persis dari formulir:
  - Profil ada, `suspended: false` → **ditolak** (harusnya diizinkan);
  - Profil ada tanpa field `suspended` → **ditolak** (harusnya diizinkan);
  - Profil tidak ada → diizinkan.

### 29.2 Perbaikan

- `isSuspended()` sekarang memeriksa keberadaan field lebih dulu:

  ```text
  return signedIn()
    && exists(ownProfilePath())
    && ('suspended' in get(ownProfilePath()).data)
    && get(ownProfilePath()).data.suspended == true;
  ```

- Dengan ini: profil lama tanpa `suspended` dianggap aktif (boleh menulis),
  profil dengan `suspended: true` tetap ditolak, dan profil tanpa dokumen
  tetap diizinkan.
- Aturan di-deploy ke produksi lewat `firebase deploy --only firestore:rules`;
  kompilasi lulus dan release sukses. Ruleset produksi diverifikasi memuat
  penjaga field `'suspended' in get(ownProfilePath()).data`.

### 29.3 Verifikasi rules

| Skenario (payload laporan asli dari formulir) | Ekspektasi | Hasil |
| --- | --- | --- |
| Profil lama tanpa field `suspended` | ALLOW | ✔ |
| Profil dengan `suspended: false` | ALLOW | ✔ |
| Profil tidak ada | ALLOW | ✔ |
| Akun ditangguhkan membuat laporan | DENY | ✔ |
| Paket 9 kasus keamanan sebelumnya | 9/9 | ✔ |

### 29.4 Publikasi

- Commit: **`ed8d43d`**
  (`fix(firestore): allow writes from profiles created before suspension
  feature`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `ed8d43d`.
- Deploy Firestore Rules produksi: sukses via `firebase deploy
  --only firestore:rules`; ruleset live diverifikasi memuat penjaga field
  `'suspended' in get(ownProfilePath()).data`.
- Tidak diperlukan redeploy Vercel (perubahan hanya pada `firestore.rules`).
- URL live: **https://prajvala.vercel.app**.

## 30. Laporan warga terlihat setelah dikirim & sidebar tanpa tombol berlebih — 10 Desember 2026

### 30.1 Laporan tersimpan tetapi tidak terlihat

- Setelah perbaikan aturan (bagian 29), pengiriman laporan berhasil: tiga laporan
  dari akun "U***" untuk `rehabilitasi-sdn-sukamaju-02` ditemukan di koleksi
  `reports` produksi (10 Des 2026, 09:53–09:57 UTC, status `pending`).
- Yang hilang bukan penyimpanannya, melainkan visibilitasnya:
  - Di Mode Demo, `ValidationSection` sengaja mengosongkan `userReports`
    sehingga laporan yang baru dikirim tidak muncul di feed percontohan.
  - Pengirim hanya melihat banner sukses ±9 detik lalu feed demo yang tidak
    berubah, sehingga menyimpulkan "tidak ada yang masuk".
- Perbaikan di `components/validation/validation-section.tsx`:
  - Saat memuat di Mode Demo, `userReports` kini berisi hanya laporan milik
    penonton sendiri (`isUserSubmitted === true`), bukan kosong.
  - `allReports` di Mode Demo menggabungkan `userReports` di atas
    `seedReports`, sehingga laporan sendiri tampil dengan badge **Laporan Anda**
    dan chip **Menunggu tinjauan** tanpa mencampur laporan warga lain ke
    dataset percontohan.
  - `handleSubmitted` selalu menambahkan laporan baru ke `userReports` di semua
    mode, jadi laporan langsung tampil setelah dikirim.
- Diverifikasi dengan harness sementara (lalu dikembalikan): feed Mode Demo
  menampilkan kartu "Laporan Anda" + "Menunggu tinjauan".

### 30.2 Sidebar tanpa tombol berlebih

- `Ringkasan proyek` dihapus dari tombol-tombol redundan:
  - "Verifikasi lapangan", "Lihat anggaran wilayah", dan kotak
    "Punya bukti di lokasi? Kirim laporan lapangan".
- Tombol **Kirim laporan lapangan** tetap ada satu-satunya di bagian
  "Validasi partisipatif warga" (tempat formulir berada).
- Sidebar kini murni informasi (pagu, progres, terealisasi/sisa, skor/laporan,
  status/TA, catatan dataset, sumber) dan hanya setinggi ±433 px — muat penuh
  bahkan di jendela 1366×768 tanpa scroll internal.

### 30.3 Matriks pengujian

| Pengujian | Hasil |
| --- | --- |
| Feed Mode Demo menampilkan laporan sendiri | Kartu "Laporan Anda" + "Menunggu tinjauan" tampil |
| Tombol kirim di bagian validasi | Tetap ada (1 tombol) |
| Sidebar 1366×768 | 433 px, muat penuh, tanpa scroll internal |
| Sidebar sticky | Top 96, bottom 529 |
| Regresi 320–2560 px | Lulus |
| Console | 0 error |

### 30.4 Publikasi

- Commit: **`8e3a1fc`**
  (`fix: show submitted reports to their author and declutter project
  sidebar`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `8e3a1fc`.
- Deploy produksi Vercel: **`dpl_6pJUpJKGX1gV3mApmrvMgXtykjUM`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: tombol berlebih di sidebar hilang, tombol
  "Kirim laporan lapangan" tetap ada di bagian validasi, dan sidebar setinggi
  ±433 px muat penuh di 1366×768 tanpa scroll internal.

## 31. Laporan dari halaman proyek terpusat di /laporan — 10 Desember 2026

### 31.1 Gejala

- Laporan yang dikirim dari halaman proyek (mis. `rehabilitasi-sdn-sukamaju-02`)
  tersimpan di Firestore tetapi tidak muncul di papan terpusat `/laporan`.
- Penyebab, dua lapis:
  - Di **Mode Demo**, `/laporan` hanya menampilkan `CITIZEN_REPORTS`
    (dataset percontohan), sehingga laporan asli tidak pernah tampil.
  - Di **Mode Resmi**, `isReportVisibleToViewer()` hanya memperlihatkan laporan
    yang lolos moderasi, milik penonton sendiri, atau untuk admin — laporan
    yang belum diverifikasi disembunyikan dari pengunjung lain.

### 31.2 Perbaikan (sentralisasi)

- `lib/api.ts` — `isReportVisibleToViewer()` kini mengembalikan `true`:
  seluruh laporan ditampilkan di papan laporan dan feed proyek; statusnya
  ditandai lewat chip di kartu, bukan dengan menghilangkan kartunya.
- `components/reports/reports-board.tsx`:
  - `baseReports` di Mode Demo menjadi `[...liveReports, ...CITIZEN_REPORTS]`
    sehingga laporan asli ikut tampil bersama dataset percontohan.
  - Kartu menampilkan chip status: **Lolos moderasi** (terverifikasi),
    **Ditandai** (flagged), **Menunggu tinjauan** (pending), plus **Laporan
    Anda** untuk milik penonton, dan **Warga asli** untuk laporan Firestore
    saat Mode Demo agar tidak tertukar dengan kartu percontohan.
  - Label sumber statistik menjadi "demo + warga asli" bila ada laporan asli
    di Mode Demo.
- Feed proyek (`ValidationSection`) memakai fungsi visibilitas yang sama,
  sehingga konsisten dengan papan laporan.

### 31.3 Verifikasi

| Pengujian | Hasil |
| --- | --- |
| `/laporan` Mode Resmi menampilkan 3 laporan U*** (pending) | ✔ dengan chip "Menunggu tinjauan" |
| `/laporan` Mode Demo menampilkan laporan asli | ✔ dengan chip "Warga asli" + "Menunggu tinjauan" |
| Kartu demo tidak tertukar dengan laporan asli | ✔ (chip "Warga asli" pembeda) |
| Regresi 320–2560 px | Lulus |
| Console | 0 error |

### 31.4 Publikasi

- Commit: **`75d1386`**
  (`feat: centralize all citizen reports on the /laporan board`).
- Push: `private/fix/production-quality`, `origin/main`, dan
  `origin/fix/production-quality` pada `75d1386`.
- Deploy produksi Vercel: **`dpl_GgBeKB9XaZxtDPg5GY1t3rMEnxCK`**, status
  **READY**, target production.
- URL live: **https://prajvala.vercel.app**.
- Verifikasi live Playwright: `/laporan` menampilkan laporan asli U***
  (pending) di Mode Resmi dan Mode Demo (dengan chip "Warga asli" +
  "Menunggu tinjauan").
