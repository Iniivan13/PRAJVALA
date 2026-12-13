# Audit Menyeluruh PRAJVALA — Perspektif Juri Lomba

- **Tanggal audit:** 11 Desember 2026
- **Baseline:** commit `c0771e1` (branch `fix/production-quality`)
- **Target live:** https://prajvala.vercel.app
- **Sifat audit:** baca kode menyeluruh + uji langsung produksi (bukan sekadar review visual)

> **Pembaruan 11 Des 2026 — setelah perbaikan P0 #1.** Kunjungan pertama kini
> dibuka dalam Mode Demonstrasi (`4cdcf40`), dan teks muted yang jadi terlihat
> dinaikkan kontrasnya (`8785f65`). Hasil ukur ulang: **0 pelanggaran WCAG
> (axe 4.10.2) di delapan halaman** — `/`, `/proyek`, `/anggaran`, `/laporan`,
> `/fiskal`, `/informasi`, `/masuk`, `/daftar`. Angka pada bagian 1, 4, dan 7
> tetap dipertahankan sebagai **baseline pra-perbaikan** agar keputusan dapat
> dibandingkan.
> Satu koreksi: chunk `7655` (recharts) **tidak** dimuat di beranda — hanya di
> `/anggaran` dan `/fiskal`; klaim di §4.3 butir 1 diperbaiki di bawah.

> **Pembaruan 13 Des 2026 — batch kesiapan produksi.** Empat temuan P1 di
> bagian 2 ditutup dalam satu batch: halaman **`/privasi`, `/syarat`,
> `/tentang`** beserta persetujuan pendaftaran (#8), **header keamanan
> produksi** CSP/HSTS/X-Frame-Options/nosniff/Referrer-Policy/Permissions-Policy/
> COOP (#7), **upvote yang tidak bisa lagi digelembungkan** lewat aturan
> `exists`/`!exists` (#6), dan **`vercel` dipindah ke devDependencies** sehingga
> `npm audit --omit=dev` turun dari 45 menjadi **0** dengan override dependensi
> transitif (#4). Ditambahkan pula `error.tsx`/`global-error.tsx`/`loading.tsx`,
> chip status moderasi + catatan pengelola di `/akun`, tabel kebijakan
> `rate-limit.ts`, serta **sunting laporan milik sendiri** yang otomatis kembali
> ke status `pending`. Dukungan pada laporan percontohan disimpan di perangkat
> (tidak menulis ke Firestore), sedangkan dukungan laporan warga tetap
> tersinkron. Verifikasi: `typecheck`, `lint`, `build` (26 rute) lulus;
> sunting + hapus laporan diuji langsung terhadap Firestore produksi;
> **axe-core 0 pelanggaran di 12 halaman × 2 lebar (320 & 1440)** setelah label
> bahasa/wilayah, kontras teks krem, dan fokus tabel APBD diperbaiki; 768 &
> 2560 px tanpa overflow horizontal.
> Angka skor pada bagian 1 tetap dipertahankan sebagai baseline agar perbaikan
> dapat dibandingkan.
>
> **Pembaruan 13 Des 2026 — asisten PRAJVALA.** Ditambahkan widget tanya-jawab
> global dan endpoint `POST /api/chat` yang memakai kunci model server-side.
> Basis pengetahuan disusun dari data aplikasi (`lib/chat/knowledge.ts`) dengan
> pemisahan tegas antara data demo dan resmi. Pengamanan: validasi same-origin,
> batas 8 pesan × 800 karakter, saringan prompt-injection, pembatas laju per
> IP/sesi/global, timeout 25 detik, dan sanitasi keluaran. Diuji langsung:
> pertanyaan PRAJVALA, pertanyaan di luar topik, permintaan membocorkan prompt/
> kunci, wilayah tanpa anggaran, serta origin asing. axe-core **0 pelanggaran**
> pada 320/768/1440/2560 px dengan panel terbuka; tanpa overflow horizontal;
> fokus kembali ke tombol pembuka setelah Escape.
>
> **Verifikasi produksi 13 Des 2026.** Deploy `prajvala-dtun4820h` aktif di
> `https://prajvala.vercel.app`: 15 rute mengembalikan 200, tombol dan panel
> asisten tampil, jawaban PRAJVALA benar lewat HTTP 200, permintaan injeksi
> ditolak, kunci tidak muncul di HTML maupun `.next/static`, header CSP/HSTS/
> `X-Frame-Options` tetap terkirim, dan 0 error konsol. Batas laju server
> bersifat in-memory (tidak konsisten antar-instans Vercel) — batasan yang
> disengaja untuk purwarupa; Redis + App Check adalah langkah produksi
> berikutnya.
>
> **Pembaruan 13 Des 2026 — pengetahuan tim.** Basis pengetahuan asisten dan
> halaman `/tentang` kini mencantumkan pembuat PRAJVALA: **Nikeisha Naomi M.**,
> **Riski Muhammad Ivan**, dan **Naisya Puspita Yosa P.** dari Tim Aetherion
> Vanakei — Cyber University. Asisten juga diperkaya dengan masalah yang
> dipecahkan, prinsip produk, teknologi, model data, desain/aksesibilitas, dan
> batasan purwarupa. Diuji langsung: pertanyaan nama pembuat, anggota tim,
> kampus, kompetisi, teknologi, dan batasan terjawab dari data aplikasi tanpa
> mengarang peran; pertanyaan model/penyedia AI tetap ditolak; axe-core
> **0 pelanggaran** pada 320/768/1440/2560 px dengan panel terbuka.

## Metodologi

| Alat | Cakupan |
| --- | --- |
| Inspeksi kode | 195 berkas terlacak git; ±32.000 baris TS/TSX (135 berkas) |
| Lighthouse 12 | Beranda, profil mobile (4G lambat, 4× CPU) + profil desktop |
| axe-core 4.10.2 | 8 halaman publik (`/`, `/laporan`, detail proyek, `/anggaran`, `/fiskal`, `/informasi`, `/masuk`, `/daftar`) |
| Analisis bundel | Unduh seluruh `_next/static/*.js` dari produksi, hitung ukuran mentah & gzip per rute |
| Uji API | `GET /api/fiskal`, header keamanan respons, cache Next.js per rute |
| Baca aturan | `firestore.rules` baris per baris |
| Uji data | Query REST Firestore produksi (jumlah & ukuran dokumen laporan) |
| Playwright | Mode data default, cakupan i18n, kondisi halaman kosong |
| Analisis DRY | Detektor kemiripan blok ≥10 baris antar-berkas |
| `npm audit` | Dependensi produksi |

---

## 1. Skor ringkas

Dua rubrik dipakai karena bobot juri lomba berbeda dengan bobot produk nyata.

### 1.1 Jalur purwarupa lomba (bobot: dampak & inovasi dominan)

| Dimensi | Bobot | Skor /10 | Catatan singkat |
| --- | ---: | ---: | --- |
| Dampak & relevansi masalah | 25% | 8,5 | Masalah nyata, solusi jelas, integrasi data resmi DJPK asli |
| Kelengkapan fitur | 20% | 7,0 | Inti lengkap, tetapi beberapa fitur "wajib" belum ada |
| Kualitas kode & arsitektur | 15% | 7,5 | Bersih, tanpa `any`, terpusat; beberapa komponen raksasa |
| Performa | 10% | 4,0 | Mobile 45/100, TBT 7,7 s |
| Keamanan & privasi | 10% | 5,5 | Aturan Firestore bagus, tetapi ada celah & tanpa header |
| UX & aksesibilitas | 10% | 7,5 | Desain kuat, 100 a11y di beranda; teks 7–11 px |
| Kesiapan produksi | 5% | 2,5 | Tanpa tes, CI, monitoring |
| Dokumentasi | 5% | 9,0 | README 688 baris, AUDIT 1.735 baris |
| **Total** | **100%** | **6,9** | **≈ 69/100** |

> **Pasca-perbaikan (11 Des 2026):** temuan P0 #1 dan seluruh temuan
> aksesibilitas §7 sudah ditutup. UX & aksesibilitas naik ke **8,0** →
> total bergerak ke **≈ 70/100**. Performa belum disentuh; angka 4,0 di tabel
> adalah baseline sebelum konten demonstrasi tampil secara default.

### 1.2 Jalur produk siap-pakai

| Dimensi | Bobot | Skor |
| --- | ---: | ---: |
| Dampak | 15% | 8,5 |
| Fitur | 20% | 7,0 |
| Kode | 15% | 7,5 |
| Performa | 15% | 4,0 |
| Keamanan & privasi | 15% | 5,5 |
| UX & a11y | 10% | 7,5 |
| Kesiapan produksi | 5% | 2,5 |
| Dokumentasi | 5% | 9,0 |
| **Total** | **100%** | **6,6 → ≈ 66/100** |

> Jika 6 temuan P0/P1 di bagian 2 diperbaiki, skor realistis naik ke **78–82/100**
> tanpa menambah satu fitur pun.

---

## 2. Sepuluh temuan terpenting

| # | Tingkat | Temuan | Bukti |
| --- | --- | --- | --- |
| 1 | **P0 — produk** ✅ **diperbaiki** | **Mode default mengosongkan halaman inti.** Pengunjung baru melihat `/proyek` dan `/anggaran` kosong karena seluruh dataset adalah "demo" dan default-nya Mode Resmi. *Perbaikan:* kunjungan pertama kini dibuka dalam Mode Demonstrasi dengan banner + badge wajib; pilihan pengunjung tersimpan. | `components/providers/data-mode-provider.tsx` (`FIRST_VISIT_MODE`); live sebelum perbaikan: `/proyek` 590 karakter, 0 kartu |
| 2 | **P0 — performa** | **Mobile Performance 45/100**, TBT **7.740 ms**, 20 long task (maks 2.375 ms), TTI 11,9 s. | Lighthouse mobile beranda |
| 3 | **P0 — proses** | **Tidak ada satu pun tes otomatis, CI, atau monitoring.** Klaim "9 kasus aturan lulus" di AUDIT tidak dapat direproduksi juri karena skripnya ada di `/tmp`. | tidak ada `*.test.*`, `*.spec.*`, `.github/` |
| 4 | **P1 — higiene** ✅ **diperbaiki** | **`vercel` CLI jadi dependency runtime**: menarik 361 MB `@vercel/*` (dari 1,4 GB `node_modules`) dan **45 kerentanan npm (2 critical, 28 high)**. *Perbaikan:* `vercel` pindah ke devDependencies; override `@grpc/grpc-js`, `websocket-driver`, dan `postcss` menutup advisory tanpa upgrade Next.js. | `package.json`; `npm audit --omit=dev` → **0 kerentanan** |
| 5 | **P1 — penyalahgunaan** | **Tanpa verifikasi email + komentar publik tanpa moderasi + rate limit hanya di `localStorage`.** Siapa pun bisa mendaftar dengan email apa pun lalu mengirim komentar via SDK langsung tanpa batas server. | `auth-provider.tsx` (tanpa `sendEmailVerification`); `firestore.rules` `match /comments` `allow read: if true`; `lib/rate-limit.ts` |
| 6 | **P1 — integritas** ✅ **diperbaiki** | **Skor dukungan (upvote) bisa digelembungkan.** Aturan hanya mensyaratkan dokumen suara *sudah ada* setelah commit, bukan *baru dibuat* di commit itu, sehingga `upvoteCount + 1` bisa diulang tanpa batas. *Perbaikan:* kenaikan hanya jika suara belum ada; penurunan hanya jika suara ada. | `firestore.rules` (`existsAfter`/`exists` + `upvoteCount`); rules dideploy ke proyek `prajvala` |
| 7 | **P1 — keamanan** ✅ **diperbaiki** | **Tanpa header keamanan**: tidak ada CSP, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`. Hanya HSTS yang ada. *Perbaikan:* header lengkap dikirim dari `next.config.ts`; CSP hanya di produksi agar HMR tetap berjalan. | `next.config.ts`; dicek di build produksi lokal tanpa error konsol |
| 8 | **P1 — legal** ✅ **diperbaiki** | **Tidak ada kebijakan privasi, syarat layanan, atau persetujuan pemrosesan data** padahal mengumpulkan nama, email, wilayah, dan foto. Relevan dengan UU PDP No. 27/2022. *Perbaikan:* rute `/privasi`, `/syarat`, `/tentang`, tautan footer, dan persetujuan wajib saat mendaftar. | `app/privasi`, `app/syarat`, `app/tentang`; `components/auth/auth-screen.tsx` |
| 9 | **P2 — arsitektur** | **i18n diterjemahkan dengan mutasi DOM** (`MutationObserver` + kamus mesin). Cakupan terukur 99% (bagus), tetapi rapuh untuk teks dinamis dan menambah kerja main thread. | `components/ui/dom-translator.tsx`; 88–130 KB kamus per bahasa |
| 10 | **P2 — skalabilitas** | **Tanpa paginasi & tanpa query server**: `getAllReports()` mengambil seluruh koleksi, dan `/laporan` me-render semuanya. Foto disimpan base64 di dokumen (batas 1 MiB). | `lib/api.ts:218`; `lib/image.ts` |

---

## 3. Fitur yang seharusnya ada tetapi belum

Dinilai dari sudut "platform pengawasan anggaran oleh warga", bukan daftar fitur generik.

### 3.1 Publik / kepercayaan

| Fitur | Mengapa penting | Prioritas | Perkiraan |
| --- | --- | --- | --- |
| Kebijakan privasi, syarat layanan, halaman "Tentang" | Kewajiban UU PDP; juri hampir pasti bertanya | **P0** | 3–4 jam |
| Persetujuan (consent) saat daftar & saat kirim laporan | Dasar hukum pemrosesan data pribadi | **P0** | 2 jam |
| Halaman aksesibilitas (statement) | Menunjukkan komitmen inklusi | P2 | 1 jam |
| Notifikasi warga (laporan diverifikasi/ditandai) | Tanpa ini kontribusi terasa sia-sia | **P1** | 1 hari |
| Paginasi / infinite scroll + filter server | Wajib begitu laporan > 200 | **P1** | 1 hari |
| Pencarian global (proyek + laporan + dokumen + wilayah) | Sekarang hanya proyek, dan mati di Mode Resmi | **P1** | 1 hari |
| Ekspor laporan (CSV/PDF) untuk jurnalisme warga | Baru ada ekspor RAB | P2 | 4 jam |
| API/open data publik (`/api/laporan.json`, `/api/proyek.json`) | Nilai "open government" naik drastis | P2 | 1 hari |
| PWA offline (service worker + antrean kirim) | Wilayah sasaran sering sinyal lemah | **P1** | 1 hari |
| Bookmark / "pantau proyek ini" | Retensi pengguna | P2 | 1 hari |

### 3.2 Akun warga

| Fitur | Mengapa penting | Prioritas |
| --- | --- | --- |
| Verifikasi email | Mencegah akun spam & impersonasi | **P0** |
| CAPTCHA / App Check di daftar, masuk, lapor | Rate limit klien mudah dilewati | **P1** |
| 2FA (TOTP) + daftar sesi & "keluar dari semua perangkat" | Standar akun modern | P2 |
| Edit laporan (sekarang hanya hapus) | Warga salah ketik harus kirim ulang | P1 |
| Draf laporan & riwayat status | Transparansi proses moderasi | P2 |
| Unduh data pribadi (data portability) | Hak subjek data UU PDP | P1 |

### 3.3 Pengelola

| Fitur | Mengapa penting | Prioritas |
| --- | --- | --- |
| Moderasi massal + template alasan penolakan | Panel sekarang satu-per-satu | P1 |
| Dashboard analitik (tren laporan, waktu respons, wilayah rawan) | Bahan keputusan, sekaligus bahan presentasi | **P1** |
| Ekspor data & backup terjadwal | Risiko kehilangan data | P1 |
| Manajemen wilayah & pengumuman siaran | Operasional daerah | P2 |
| Riwayat login & anomali akun | Keamanan akun pengelola | P2 |

### 3.4 Platform / operasi

| Fitur | Mengapa penting | Prioritas |
| --- | --- | --- |
| Tes unit + tes aturan (emulator) + e2e | Tanpa ini klaim kualitas tidak terbukti | **P0** |
| CI (lint, typecheck, build, tes) di GitHub Actions | Mencegah regresi | **P0** |
| Error monitoring (Sentry) + analytics privasi | Tidak tahu ada error di produksi | P1 |
| Firebase App Check | Mencegah penulisan langsung dari SDK luar | P1 |
| Lingkungan staging + preview deploy | Uji aturan sebelum produksi | P1 |
| `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md` | Kesiapan repo publik | P2 |

---

## 4. Performa & efisiensi

### 4.1 Hasil ukur Lighthouse

| Metrik | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | **45** | **63** |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 100 |
| SEO | 100 | 100 |
| FCP | 1,3 s | 0,4 s |
| LCP | **5,4 s** | 1,2 s |
| TBT | **7.740 ms** | 1.590 ms |
| TTI | **11,9 s** | 3,8 s |
| CLS | 0,003 | 0,001 |
| Unused JS | **239 KiB** | **260 KiB** |
| Long tasks | 20 (maks 2.375 ms) | — |
| Main-thread work | **16,3 s** | — |

LCP 5,4 s dengan **88% berupa render delay** → bukan masalah jaringan/TTFB,
tetapi main thread yang tersumbat hidrasi + evaluasi skrip.

### 4.2 Berat JavaScript per rute (diukur dari produksi)

| Rute | Berkas JS | Mentah | **Gzip** |
| --- | ---: | ---: | ---: |
| `/` | 19 | 1.322 KB | **402 KB** |
| `/laporan` | 20 | 1.349 KB | **410 KB** |
| `/proyek/[id]` | 17 | 1.319 KB | **399 KB** |
| `/admin` | 21 | 1.430 KB | **428 KB** |
| `/anggaran` | 22 | 1.805 KB | **542 KB** |
| `/fiskal` | 22 | 1.803 KB | **540 KB** |

### 4.3 Penyebab utama (dengan lokasi kode)

1. **Recharts membebani `/anggaran` dan `/fiskal`.** *(Dikoreksi 11 Des 2026:
   versi pertama laporan ini menyebut recharts ikut di beranda — keliru.)*
   `SectorDonut` ternyata SVG tangan (tanpa recharts); chunk `7655`
   (414 KB mentah, **98 KB tidak terpakai**) hanya dimuat di `/anggaran` dan
   `/fiskal` oleh `CashflowChart`/`FiscalTrendChart` yang diimpor statis.
   *Perbaikan:* `next/dynamic` + `ssr:false` untuk kedua grafik; estimasi hemat
   **~100 KB gzip per halaman**.

2. **SDK Firebase Auth dimuat di semua halaman.**
   `AuthProvider` berada di `app/layout.tsx:189` dan mengimpor `firebase/auth`
   secara statis. Chunk `8d3c1f2c` = 255 KB mentah (69 KB tidak terpakai di
   beranda). Firebase juga memuat iframe `__/auth/iframe` + `apis.google.com`
   yang memblokir main thread **590 ms**.
   *Perbaikan:* muat Firebase setelah idle / saat pengguna menekan "Masuk", atau
   pindahkan status sesi ke cookie server.

3. **`FeatureTour` (879 baris) dan `StaffNotifications` ikut bundel awal.**
   Keduanya diimpor statis dari `layout.tsx`/`navbar.tsx`.
   *Perbaikan:* `dynamic(() => import(...), { ssr:false })` saat dibutuhkan.

4. **Dataset demo 62 KB dikirim ke klien di 24 komponen klien.**
   `lib/data.ts` (2.252 baris) diimpor 24 komponen ber-`"use client"`, termasuk
   `/laporan`, `/proyek`, `/anggaran`, `/admin`.
   *Perbaikan:* kirim hanya data yang dibutuhkan per rute (server component →
   props), atau pindahkan dataset demo ke JSON yang di-fetch.

5. **Enam keluarga font** (`inter`, `plus-jakarta-sans`, `jetbrains-mono`,
   `press-start-2p`, `vt323`, `handjet`) di `app/layout.tsx:2–7`. Hanya 3 berkas
   (77 KB) yang benar-benar terunduh, tetapi CSS `@font-face` untuk semua subset
   tetap dikirim. *Perbaikan:* impor subset latin saja.

6. **Logo raster 472×593 (82 KB) dirender 25×31 px** dan di-preload di `/proyek`
   (`public/brand/prajvala-mark.png`, `components/brand/logo.tsx:36`).
   *Perbaikan:* SVG atau PNG 64 px; hemat ~80 KB di mobile.

7. **`/proyek` dirender dinamis** (`cache-control: no-store`) karena membaca
   `searchParams`, padahal isinya statis. *Perbaikan:* baca `q` di klien dengan
   `useSearchParams` agar halaman bisa di-prerender/ISR.

8. **Tanpa `error.tsx` / `loading.tsx` per rute.** Hanya ada `template.tsx`.
   Satu error runtime di halaman akan menampilkan layar error generik Next.

---

## 5. DRY & kualitas kode

### 5.1 Yang sudah baik (jangan diubah)

- **0 `any`, 0 `@ts-ignore`** di 32.000 baris; `strict: true`.
- Format angka, rupiah, tanggal, dan masking nama **terpusat** di
  `lib/utils.ts`; tidak ada duplikasi formatter di komponen.
- Tanggal dibuat deterministik WIB agar tidak beda server/klien
  (`lib/utils.ts:96–178`) — detail yang sering dilewatkan tim lain.
- Akses Firestore terpusat di `lib/api.ts` + `lib/engagement.ts`; hanya 1
  pemanggilan `getDoc` langsung di seluruh komponen.
- Duplikasi kode rendah: detektor blok ≥10 baris menemukan **16 region,
  ±230 baris (0,7% dari total LOC)** — sangat wajar.
- `lib/data.ts` diberi komentar asal-usul data dan pemisahan arsip/aktif.

### 5.2 Yang perlu dirapikan

| Temuan | Lokasi | Dampak |
| --- | --- | --- |
| `enforceRateLimit` **ditulis dua kali** identik ✅ **diperbaiki** | `lib/rate-limit.ts` | Kini satu implementasi dipakai `api.ts`, `engagement.ts`, `users.ts`, dan `auth-provider.tsx` |
| Kebijakan rate limit **tersebar sebagai angka ajaib** (6/10 menit, 3/1 jam, 30/menit, 3/2 menit) ✅ **diperbaiki** | `lib/rate-limit.ts` | Tabel `RATE_LIMIT_POLICIES` menjadi satu sumber kebenaran |
| Komponen bintang 5 **dua implementasi** | `reports-board.tsx:56`, `validation-section.tsx:52` | Bug a11y yang sama muncul dua kali |
| Blok kotak pencarian admin **duplikat 45 baris** | `moderation-board.tsx:151–203`, `user-directory.tsx:346–398` | Ekstrak `SearchField` |
| Kartu statistik **duplikat** | `admin-dashboard.tsx:621`, `account-dashboard.tsx:438` | Ekstrak `StatGrid` |
| Empty-state **duplikat di 4 berkas** | `moderation-board`, `user-directory`, `reports-board`, `information-center` | Ekstrak `EmptyState` |
| 25 berkas > 400 baris; 6 di antaranya > 900 baris | lihat lampiran | Pecah per bagian/tab |
| `lib/data.ts` 2.252 baris berisi literal data | — | Pindah ke JSON agar diff & validasi lebih mudah |
| Dua mekanisme i18n (`t()` + DOM translator) | `language-provider.tsx`, `dom-translator.tsx` | Dua sumber kebenaran |
| `pixel-action.tsx` (63 baris) & `pixel-section.tsx` (100 baris) **tidak dipakai sama sekali**; `PixelSun` tidak dipakai | `components/ui/` | Hapus |
| 21 ekspor mati | `lib/admin-passcode.ts:113`, `lib/aggregation.ts`, `lib/public-sources.ts`, `lib/djpk/*`, `lib/site.ts`, dll. | Permukaan API palsu |

---

## 6. Keamanan & privasi

### 6.1 Kekuatan (di atas rata-rata purwarupa)

- `firestore.rules` memakai **allowlist field**, batas panjang teks, validasi
  tipe, pemisahan UID ke `reportPrivate`/`commentPrivate`, cakupan moderasi per
  wilayah (`canModerateReport`), dan larangan menaikkan peran sendiri.
- Nama pelapor disamarkan **sebelum** ditulis (`maskName`), bukan saat render.
- Metadata foto dibuang dengan menggambar ulang ke canvas (`lib/image.ts`) —
  klaim privasi yang benar-benar dikerjakan.
- Peran admin dari custom claim **atau** dokumen profil yang hanya bisa diubah
  admin; akun ditangguhkan diblokir di klien *dan* aturan.

### 6.2 Celah yang ditemukan

| Tingkat | Celah | Detail |
| --- | --- | --- |
| **Tinggi** | **Upvote dapat digelembungkan** ✅ **diperbaiki** | `firestore.rules`: syaratnya kini `existsAfter(votes/{uid})` **dan** `!exists(votes/{uid})` pada cabang +1, serta `exists(...)` pada cabang −1. Rules sudah dideploy ke proyek `prajvala` dan lolos kompilasi. |
| **Tinggi** | **Komentar publik tanpa moderasi** | `match /comments` `allow read: if true`, tidak ada `moderationStatus`. Komentar tampil seketika. |
| **Tinggi** | **Tanpa verifikasi email & tanpa App Check** | Registrasi langsung aktif; penulisan bisa dilakukan lewat SDK di luar aplikasi. |
| **Sedang** | **Passcode admin bukan kontrol keamanan** | `lib/admin-passcode.ts:20` menyimpan **SHA-256 dari 6 digit** di bundel klien. Bisa di-brute-force offline dalam milidetik; kunci 5 percobaan ada di `localStorage` (bisa dihapus). Sudah didokumentasikan sebagai lapisan UX — jangan dipresentasikan sebagai keamanan. |
| **Sedang** | **Tanpa header keamanan** ✅ **diperbaiki** | `next.config.ts` kini mengirim CSP produksi, HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, dan COOP. `poweredByHeader` dimatikan. |
| **Sedang** | **Laporan `pending` kini publik** (perubahan bagian 31) | Foto & isi laporan yang belum dimoderasi tampil ke semua pengunjung. Trade-off yang dipilih sadar; sebaiknya sembunyikan foto sampai `verified`, atau tampilkan dengan blur + label. |
| **Rendah** | **`Access-Control-Allow-Origin: *` pada HTML** | Tidak berbahaya untuk HTML, tetapi menandakan konfigurasi header belum disengaja. |
| **Rendah** | **45 kerentanan npm** ✅ **diperbaiki** | Semula 2 critical (`cross-spawn`, `tar`) dan 28 high, hampir semuanya dari `@vercel/*`. Setelah `vercel` dipindah ke devDependencies dan override dependensi transitif, `npm audit --omit=dev` melaporkan **0 kerentanan** pada dependensi produksi. |

### 6.3 Catatan privasi produk

- **Dasar hukum & masa retensi** kini dijelaskan di `/privasi` (termasuk hak
  akses, koreksi, dan penghapusan). ✅
- **Persetujuan eksplisit** diminta saat registrasi dan saat mengirim laporan;
  formulir menautkan Syarat & Ketentuan serta Kebijakan Privasi. ✅
- Sisa pekerjaan: verifikasi email, App Check, dan penghapusan otomatis data
  yang melewati masa retensi.
- Belum ada **jalur permintaan penghapusan data** selain hapus akun.
- Field `authorConsent` ada di `types/index.ts:217` tetapi tidak pernah dipakai.

---

## 7. Aksesibilitas

**Status 11 Des 2026 (setelah perbaikan): 0 pelanggaran WCAG di 8 halaman** —
`/`, `/proyek`, `/anggaran`, `/laporan`, `/fiskal`, `/informasi`, `/masuk`,
`/daftar`. Tabel di bawah adalah baseline sebelum perbaikan, dipertahankan
sebagai bukti bahwa temuan ini nyata dan sudah ditutup.

| Halaman | Pelanggaran axe (baseline) | Rincian |
| --- | ---: | --- |
| `/` | 0 | — |
| `/laporan` | 0 | — |
| `/informasi` | 0 | — |
| `/anggaran` | 0 | — |
| `/proyek/[id]` | 2 jenis / 9 node | ✅ *diperbaiki* — `role="img"` pada rating bintang; kontras `text-pixel-ink/60` dinaikkan ke `/75` |
| `/fiskal` | 1 jenis / **30 node** | ✅ *diperbaiki* — opasitas naik; tiga label (`opacity-80`, `ink/45`, `ink/70` di panel) dikoreksi |
| `/masuk`, `/daftar` | 1 / 1 | `<aside>` berada di dalam landmark `main` (aturan `landmark-complementary-is-top-level`, di luar tag WCAG yang diuji rutin) |

Tambahan dari Lighthouse:

- **48,5% teks dianggap tidak legibel** (<12 px): 32% teks 11 px, 8% 10,5 px,
  sisanya 8 px dan 7 px. Ini konsekuensi estetika pixel-art, tetapi untuk
  audiens layanan publik (termasuk lansia) perlu **mode teks besar** atau
  minimum 12 px untuk teks isi.
- `label-content-name-mismatch` pada tombol footer (teks terlihat ≠ nama
  aksesibel).

**Yang sudah benar:** skip-link, `trapFocus` untuk dialog/tur, `aria-hidden`
pada ikon dekoratif, `prefers-reduced-motion`, `role="dialog"` + `aria-modal`,
`combobox`/`listbox` pada pencarian, dan skor a11y Lighthouse 100 di beranda.

**Perbaikan cepat (≤1 jam):**
1. ✅ `<span role="img" aria-label=...>` untuk bintang (3 komponen).
2. ✅ `text-pixel-ink/55–65` → `/75`, `text-pixel-line/70` → `/85`.
3. ⏳ `aside` di halaman auth → `<div>` atau pindahkan ke luar `main`.

---

## 8. Kesiapan produksi

| Aspek | Status | Catatan |
| --- | --- | --- |
| Tes unit | ❌ | Tidak ada framework tes sama sekali |
| Tes aturan Firestore | ❌ | Skrip hanya ada di `/tmp`, tidak masuk repo |
| E2E | ❌ | Skrip Playwright di `/tmp`, tidak masuk repo |
| CI | ❌ | Tidak ada `.github/workflows` |
| Lint di build | ⚠️ | `next.config.ts:13` `ignoreDuringBuilds: true` — lint tidak menghalangi build |
| Format standar | ❌ | Prettier tidak dikonfigurasi |
| Error monitoring | ❌ | Tidak ada Sentry/alternatif |
| Analytics | ❌ | Tidak ada (juga tidak ada pelacak pihak ketiga — nilai plus privasi) |
| Uptime/alert | ❌ | — |
| Staging | ⚠️ | Preview Vercel otomatis, tetapi aturan Firestore diuji langsung di produksi |
| Backup/DR | ❌ | Tidak ada ekspor terjadwal |
| `LICENSE` | ❌ | README menyebut lisensi, berkasnya tidak ada |
| `SECURITY.md` | ❌ | — |
| `.env.example` | ✅ | Lengkap |
| Dokumentasi | ✅ | README + AUDIT + DESIGN + FLOWCHART sangat lengkap |

---

## 9. Rencana perbaikan berprioritas

### 9.1 Quick wins — ≤2 jam total (dampak besar, risiko kecil)

1. **`package.json`:** pindahkan `vercel` ke `devDependencies`.
   → audit npm turun dari 45 menjadi ~5; `node_modules` turun ~360 MB.
2. **`next.config.ts`:** tambah `headers()` — CSP report-only, `X-Frame-Options:
   DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
   `X-Content-Type-Options: nosniff`, `Permissions-Policy`.
3. **`next.config.ts`:** hapus `eslint.ignoreDuringBuilds`.
4. ✅ **i18n/a11y (selesai 11 Des 2026):** `role="img"` pada komponen bintang (3 berkas) + naikkan
   kontras `text-pixel-ink/60` (token warna).
5. **Hapus** `components/ui/pixel-action.tsx`, `components/ui/pixel-section.tsx`
   dan `PixelSun`.
6. **`firestore.rules`:** perbaiki cabang upvote (tambah `!exists(...)`).
7. **`lib/rate-limit.ts`:** pindahkan `enforceRateLimit` ke sini dan buat tabel
   `RATE_LIMITS` terpusat.
8. **Tambah `app/error.tsx` + `app/loading.tsx`.**
9. **Logo:** ganti `prajvala-mark.png` dengan SVG/64 px.

### 9.2 Satu hari

10. **Dynamic import** `SectorDonut`, `CashflowChart`, `FiscalTrendChart`,
    `FeatureTour`, `StaffNotifications`; tunda `firebase/auth` sampai idle.
11. ✅ **Mode default: selesai (11 Des 2026).** Kunjungan pertama dibuka dalam
    `demonstration` dengan banner dan badge wajib; pilihan pengunjung diingat.
    Lihat `components/providers/data-mode-provider.tsx`.
12. **Verifikasi email** + banner "verifikasi email Anda".
13. **Paginasi** `limit(50)` + `startAfter` pada laporan & panel admin.
14. **Kebijakan privasi + syarat + consent checkbox** (3 halaman sederhana).
15. **Notifikasi warga** saat status laporan berubah (in-app, tanpa email).

### 9.3 Satu minggu

16. **Tes + CI:** Vitest untuk `lib/*`, Firebase Emulator untuk aturan,
    Playwright untuk 5 alur utama; GitHub Actions menjalankan
    typecheck → lint → build → tes.
17. **App Check + CAPTCHA** pada daftar/masuk/lapor.
18. **PWA service worker** + antrean laporan offline.
19. **API open data** + ekspor CSV laporan.
20. **Dashboard analitik admin** (tren, SLA moderasi, wilayah rawan).
21. **Pecah komponen >900 baris** dan hapus 21 ekspor mati.

---

## 10. Kesimpulan juri

**Kekuatan yang menonjol**

- Masalah yang dipilih nyata dan penting, dengan **integrasi data resmi yang
  benar-benar berjalan**: `GET /api/fiskal` mengembalikan 3 wilayah dengan
  `live: true` dari Portal SIKD DJPK (terverifikasi 11 Des 2026).
- Kejujuran data yang jarang ditemui: label `live` vs snapshot, pemisahan
  tegas Mode Resmi/Demonstrasi, dan badge sumber di setiap kartu.
- Disiplin privasi: masking nama sebelum simpan, UID dipisah, EXIF dibuang.
- Aturan Firestore ditulis serius (allowlist field, batas ukuran, cakupan
  wilayah) — jauh di atas rata-rata purwarupa mahasiswa.
- Dokumentasi dan desain visual konsisten; aksesibilitas dasar benar.
- Kode bersih: tanpa `any`, format terpusat, duplikasi 0,7%.

**Kelemahan yang paling menurunkan nilai**

1. ~~**Kesan pertama kosong** karena Mode Resmi default menyembunyikan seluruh
   isi~~ — **selesai diperbaiki 11 Des 2026**; kunjungan pertama kini menampilkan
   dataset demonstrasi berlabel.
2. **Performa mobile 45/100** bertentangan langsung dengan audiens sasaran
   (warga, perangkat menengah, sinyal lemah).
3. **Tidak ada bukti kualitas yang dapat dijalankan ulang** (tes/CI), padahal
   narasi proyek menjual "production quality".
4. **Celah integritas & penyalahgunaan** (upvote, komentar, verifikasi email,
   rate limit klien) yang mudah dipertanyakan penguji teknis.
5. **Kepatuhan privasi belum ada** untuk platform yang mengumpulkan data warga.

**Putusan**

Sebagai **purwarupa kompetisi**: kuat, orisinal, dan layak maju — estimasi
**69/100** dengan potensi **80+** setelah quick wins bagian 9.1 dan 9.2.
Sebagai **produk siap operasi**: belum — estimasi **66/100**, terutama karena
performa, pengujian, dan kepatuhan privasi.

---

## Lampiran A — Berkas terbesar (kandidat pemecahan)

| Baris | Berkas |
| ---: | --- |
| 2.252 | `lib/data.ts` |
| 1.064 | `components/validation/validation-section.tsx` |
| 1.018 | `components/admin/admin-dashboard.tsx` |
| 1.004 | `components/fiscal/regional-fiscal-monitor.tsx` |
| 947 | `components/auth/auth-screen.tsx` |
| 879 | `components/ui/feature-tour.tsx` |
| 777 | `lib/djpk/parse.ts` |
| 763 | `components/auth/account-dashboard.tsx` |
| 717 | `components/admin/public-source-finder.tsx` |
| 661 | `components/validation/report-form.tsx` |

## Lampiran B — Cara mereproduksi pengukuran

```bash
# Performa (mobile + desktop)
npx lighthouse@12 https://prajvala.vercel.app --preset=desktop \
  --output=json --output-path=/tmp/lh.json

# Aksesibilitas
# (axe-core 4.10.2 diinjeksi lewat Playwright ke 8 halaman)

# Berat JS per rute
# ambil semua /_next/static/*.js dari HTML lalu jumlahkan byte

# Duplikasi kode
# detektor blok 10 baris antar-berkas (16 region, ±230 baris)

# Kerentanan dependensi
npm audit --omit=dev

# Data produksi
# GET /api/fiskal  → 3 wilayah, live: true
```
