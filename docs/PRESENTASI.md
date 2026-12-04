# PRAJVALA — Panduan Presentasi

Dokumen ini merangkum fitur, alur data, teknologi, keputusan keamanan, dan
skrip demo PRAJVALA untuk audiens juri, penguji, atau mitra. Rujukan teknis
lengkap tetap ada di [`README.md`](../README.md), sedangkan sumber kebenaran
desain ada di [`DESIGN.md`](../DESIGN.md).

> **Satu kalimat pembuka:** PRAJVALA menghubungkan dokumen anggaran, bukti
> fisik proyek, dan suara warga dalam satu antarmuka yang jujur tentang asal
> datanya.

---

## 1. Masalah yang diselesaikan

Warga sering menerima tiga informasi yang terpisah:

1. **Anggaran** ada di dokumen resmi yang sulit dibaca.
2. **Proyek** diklaim selesai, tetapi kondisinya tidak selalu sesuai.
3. **Suara warga** tersebar di media sosial tanpa jejak yang bisa ditelusuri.

PRAJVALA menyatukan ketiganya, tanpa berpura-pura bahwa data percontohan adalah
data resmi. Prinsip utamanya:

- **satu sumber agregasi** (`lib/aggregation.ts`);
- **label cakupan eksplisit** di setiap angka;
- **null/missing tidak pernah berubah menjadi nol**;
- **data resmi, demo, dan kiriman warga dipisahkan**;
- **privasi pelapor dijaga di server dan klien**.

---

## 2. Peta fitur

### Publik

| Halaman | Nilai yang ditunjukkan |
| --- | --- |
| `/` Beranda | Hero pixel-art, pencarian cepat, KPI wilayah, proyek sorotan, kutipan laporan |
| `/anggaran` | Pagu, realisasi, sisa, arus kas bulanan, komposisi sektor, tabel RAB–LPJ + ekspor CSV |
| `/fiskal` | APBD resmi DJPK SIKD untuk tiga cakupan, status live/snapshot, catatan pemetaan |
| `/proyek` | Peta Leaflet, filter wilayah/kategori/status, kartu proyek |
| `/proyek/[id]` | Slider sebelum–sesudah, milestone, rincian anggaran, koordinat, validasi warga |
| `/laporan` | Papan laporan warga; Mode Resmi vs Mode Demo terpisah |
| `/informasi` | Dokumen publik, pustaka sumber, FAQ, glosarium |
| `/write-up` | Jurnal penjelasan yang disusun dari FAQ dan glosarium |

### Akun warga

- Daftar dengan **verifikasi kata sandi dua kali** dan indikator kecocokan.
- Masuk dengan Firebase Authentication (email/kata sandi).
- Profil, wilayah pantau, riwayat laporan, distribusi kesesuaian, dan dukungan.
- Ganti kata sandi dengan reautentikasi; hapus akun tanpa menghapus laporan
  yang sudah terkirim (nama tetap tersamar).

### Panel pengelola

- **Lonceng notifikasi** di navbar: jumlah laporan menunggu tinjauan dan laporan
  berbintang ≤ 2, terlihat tanpa membuka panel. PJ daerah hanya melihat wilayah
  tugasnya.
- **Moderasi**: verifikasi, tandai, kembalikan ke pending, hapus, filter
  `Bintang ≤ 2`.
- **Pengguna**: direktori akun, penetapan peran dan wilayah.
- **Sumber publik**: templat pencarian aman + pustaka tautan terkurasi.
- **Bukti resmi**: penerbitan bukti berfoto langsung terverifikasi.
- **Log audit**: jejak tindakan pengelola (append-only).
- **Keamanan**: ganti kata sandi dan penjelasan peran.

### Revisi yang terlihat di demo

1. Notifikasi pengelola di navbar + filter bintang rendah.
2. Slider before/after diperbaiki untuk layar 320–390 px.
3. Laporan warga yang sudah lolos moderasi tampil di `/laporan` (Mode Resmi)
   dan di halaman detail proyek.
4. Akun Ujang tidak lagi menjadi PJ semua wilayah; ia kini `warga` di
   `kota-depok`.
5. Laporan “Naisya P.” untuk SDN Sukamaju 02 tampil setelah moderasi.
6. Warna FAQ `/informasi` memakai krem hangat, bukan abu dingin.
7. Form daftar meminta kata sandi diketik dua kali.
8. Enam foto proyek lokal yang berpasangan secara visual:
   jembatan bambu → jembatan rangka baja; kelas rusak → kelas bersih;
   jalan gelap → jalan dengan lampu PJU surya.
9. Foto menampilkan kredit lisensi Wikimedia Commons/Unsplash.

---

## 3. Alur data

### 3.1 Data fiskal resmi (DJPK SIKD)

```
Portal Data SIKD DJPK
        │  GET /portal/data/apbd (HTML/XML)
        ▼
lib/djpk/fetch.ts → lib/djpk/parse.ts
        │
        ▼
lib/djpk/service.ts  ── gagal? ──► data/djpk/snapshots-*.json
        │                              (ditandai live: false)
        ▼
app/fiskal/page.tsx (server render) → komponen monitor
app/api/fiskal/route.ts (GET, ?fresh=1)
```

Yang ditampilkan per wilayah:

- `region_id` PRAJVALA (mis. `cibinong`);
- `apbd_entity_id`/entitas APBD sebenarnya (mis. Pemerintah Kabupaten Bogor);
- pagu, realisasi, periode, tahun;
- `live: true|false` dan waktu ambil;
- catatan cakupan: Cibinong adalah **cakupan lokasi**, bukan entitas anggaran.

Prinsipnya: `region_id` **tidak sama dengan** `apbd_entity_id`. Angka Kabupaten
Bogor tidak diklaim sebagai anggaran Kecamatan Cibinong.

### 3.2 Data percontohan

`lib/data.ts` menyimpan 3 proyek, 16 item RAB, 6 laporan contoh, 4 dokumen,
6 FAQ, 12 istilah glosarium, dan 9 templat pencarian. Semua proyek berlabel
`dataSource: "demonstration"`. Halaman proyek dibungkus gerbang Mode Demo agar
dataset ini tidak tampil seolah resmi.

### 3.3 Laporan warga

```
Form laporan
  ├─ nama disamarkan (Rina Kusuma → Rina K.)
  ├─ foto dikompres + digambar ulang ke canvas (EXIF/GPS hilang)
  └─ regionId diambil dari proyek, status pending
        │
        ▼
reports/{id}  (Firestore, aturan ketat)
        │
        ├─ Mode Resmi: hanya verified yang tampil di /laporan
        └─ Panel admin/PJ: moderasi → verified / flagged / pending
```

Dukungan (upvote) memakai transaksi dan dokumen suara per warga, sehingga
penghitung tidak bisa dinaikkan langsung dari klien.

### 3.4 Satu sumber agregasi

Semua KPI memakai `lib/aggregation.ts` (`getBudgetMetrics`,
`getReportMetrics`, `getDocumentMetrics`, `getPlatformMetrics`). Tidak ada
halaman yang menghitung ulang angka dengan cara berbeda. Wilayah tanpa anggaran
mengembalikan status “tidak tersedia”, bukan 0.

---

## 4. Teknologi dan alasan pemilihan

| Lapisan | Teknologi | Alasan |
| --- | --- | --- |
| Framework | Next.js 15.5 App Router, React 19.3, TypeScript 5.9 | Server render untuk `/fiskal`, client interaction untuk peta/form, tipe ketat |
| Styling | Tailwind CSS 3.4 + token kustom | Konsistensi pixel-art, utilitas responsif, tanpa CSS runtime |
| Grafik | Recharts 3.11 | Grafik aksesibel dan responsif |
| Peta | Leaflet 1.9 + react-leaflet 5 | Ringan, tile OpenStreetMap tanpa kunci API |
| Ikon | Lucide React | Ikon konsisten dan ringan |
| Font | Press Start 2P, VT323, Plus Jakarta Sans, Inter, JetBrains Mono | Wayfinding pixel, teks bacaan, angka tabular |
| Auth & data warga | Firebase 13.4 Auth + Firestore | Tanpa server sendiri, SDK resmi, aturan keamanan deklaratif |
| Data fiskal | Parser HTML/XML + snapshot JSON | Tidak bergantung API pihak ketiga berbayar; kegagalan tetap jujur |
| Deploy | Vercel | Build Next.js native, preview dan produksi cepat |

Tidak ada database relasional atau ORM. Data warga hidup di Firestore; data
fiskal resmi dibaca dari portal pemerintah dan di-cache sebagai snapshot.

---

## 5. Keamanan dan privasi

- **Nama tersamar sebelum dikirim.** Nama lengkap tidak disimpan di laporan.
- **Metadata foto dibuang** dengan menggambar ulang ke canvas; EXIF/GPS asli
  tidak ikut tersimpan.
- **Foto sebagai data URL** karena Cloud Storage belum aktif (tanpa billing),
  dengan batas ukuran dokumen.
- **Kata sandi** dikelola Firebase Authentication; aplikasi tidak menyimpannya.
- **Peran tidak bisa dinaikkan sendiri.** Firestore Rules menolak perubahan
  `role` oleh pemilik akun.
- **PJ daerah dibatasi wilayah.** Moderasi hanya untuk `regionId` yang sama.
- **Log audit append-only.** Klien tidak dapat mengubah atau menghapus.
- **Sumber publik dibatasi** ke host Google Drive/Docs resmi; tidak ada
  pencarian bebas atau pengambilan kredensial.
- **Halaman sensitif `noindex`** dan diblokir di `robots.txt`.
- **Data resmi vs demo terpisah.** Tidak ada pencampuran angka DJPK dengan RAB
  percontohan.

---

## 6. Desain dan aksesibilitas

- Identitas **pixel-art/retro-game** adalah bahasa visual utama: garis tebal,
  bayangan keras, pelat koordinat, sprite, dan tipografi pixel.
- Warna inti: maroon `#711022`, krem `#FDF6E0`, emas `#E9B872`, dengan panel
  krem hangat untuk area informasi.
- **Desktop:** navigasi horizontal di header (Beranda, Anggaran, Proyek,
  Laporan, Informasi), pemilih wilayah, toggle mode data, dan menu akun.
- **Mobile:** bottom bar tetap lima item (Beranda, Anggaran, Proyek, Laporan,
  Lainnya). **Tidak ada hamburger** di breakpoint mana pun.
- Target sentuh, fokus keyboard, skip-link, `prefers-reduced-motion`, dan
  kontras dijaga.
- Slider before/after menyembunyikan pelat koordinat di layar sempit dan
  memindahkan petunjuk geser agar tidak bertumpuk.

---

## 7. Skrip demo 8 menit

### Menit 0–1 — Pembuka

1. Buka `https://prajvala.vercel.app`.
2. Tunjukkan hero dan pemilih wilayah: `Kota Depok`, `Cibinong`,
   `TB Simatupang`.
3. Jelaskan tagline **Search · Discover · Empower**.

### Menit 1–3 — Anggaran dan fiskal

1. Buka `/fiskal`. Tunjukkan sumber DJPK, periode, `apbdEntity`, dan status
   `live`.
2. Jelaskan bahwa Cibinong memakai APBD Kabupaten Bogor dan TB Simatupang
   memakai APBD DKI Jakarta — **cakupan lokasi, bukan entitas anggaran**.
3. Buka `/anggaran`. Tunjukkan KPI, grafik, tabel RAB, dan ekspor CSV.
4. Tekankan badge **Resmi** vs **Demo** dan bahwa wilayah tanpa anggaran
   menampilkan “tidak tersedia”.

### Menit 3–5 — Proyek dan bukti visual

1. Buka `/proyek`, tunjukkan peta dan filter.
2. Buka detail **Rehabilitasi 3 Ruang Kelas SDN Sukamaju 02**.
3. Geser slider sebelum–sesudah; tunjukkan kredit foto dan label
   “Foto ilustrasi · waktu belum terverifikasi”.
4. Tunjukkan milestone dan skor validasi warga.

### Menit 5–6 — Laporan warga

1. Buka `/laporan` dalam **Mode Resmi**; tunjukkan laporan “Naisya P.” yang
   sudah lolos moderasi.
2. Aktifkan **Mode Demo**; tunjukkan bahwa daftar berganti sepenuhnya dan
   tidak mencampur laporan resmi.
3. Buka `/daftar`; tunjukkan field **Verifikasi kata sandi** dan indikator
   kecocokan.

### Menit 6–7 — Panel pengelola

1. Masuk sebagai admin/PJ.
2. Tunjukkan **lonceng notifikasi** dengan hitungan menunggu tinjauan dan
   bintang ≤ 2.
3. Buka `/admin` → Moderasi; tunjukkan filter **Bintang ≤ 2**.
4. Jelaskan pembatasan wilayah untuk PJ daerah dan log audit append-only.

### Menit 7–8 — Penutup

1. Buka `/informasi`; tunjukkan FAQ krem hangat dan glosarium.
2. Ringkas prinsip: **jujur soal sumber, hati-hati soal privasi, jelas soal
   cakupan**.
3. Sebutkan batasan: data proyek masih percontohan, foto masih data URL, dan
   peta memerlukan internet.

---

## 8. Pertanyaan yang sering muncul

**Apakah angka APBD ini realtime?**
Bukan selalu. `/fiskal` mencoba mengambil data terbaru; bila gagal, snapshot
tersimpan dipakai dan ditandai `live: false`. UI tidak menyebut snapshot sebagai
realtime.

**Apakah Cibinong punya APBD sendiri?**
Tidak dalam model ini. Cibinong adalah cakupan lokasi; angka berasal dari APBD
Kabupaten Bogor dan tidak didistribusikan ke kecamatan tanpa data pendukung.

**Mengapa proyek masih demo?**
Karena data proyek/RAB belum memiliki sumber resmi per item. Menampilkannya
sebagai resmi akan melanggar prinsip kejujuran data. Karena itu ada gerbang Mode
Demo dan badge sumber.

**Bagaimana privasi pelapor dijaga?**
Nama disamarkan sebelum dikirim, metadata foto dibuang, dan laporan publik tidak
menyimpan email/UID. Dokumen internal dan publik dipisahkan oleh aturan akses.

**Apakah warga bisa menaikkan skor sendiri?**
Tidak. Hanya laporan `verified` yang dihitung, upvote memakai transaksi dan
dokumen suara, dan moderasi dibatasi peran/wilayah.

**Apa yang terjadi jika Firestore gagal?**
Halaman menampilkan pesan kesalahan yang jelas; tidak menampilkan data demo
sebagai pengganti. Mode Demo hanya aktif bila dipilih eksplisit.

---

## 9. Perintah verifikasi

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint non-interaktif
npm run build       # build produksi Next.js
npm run dev         # http://localhost:3000
```

Data DJPK dapat disegarkan dengan:

```bash
npm run sync:djpk
```

Deploy produksi:

```bash
vercel deploy --prod --yes
```

---

## 10. Batasan yang harus disebut jujur

- Data proyek, RAB, laporan contoh, dan dokumen masih **percontohan**.
- Foto proyek adalah **ilustrasi berlisensi**, bukan foto lapangan terverifikasi.
- Cloud Storage belum aktif; foto laporan disimpan sebagai data URL.
- Peta memerlukan koneksi internet; tidak ada tile lokal.
- `next lint` sudah deprecated dan akan diganti ESLint CLI pada Next.js 16.
- Ini purwarupa kompetisi: jangan memakai kata sandi akun penting.
