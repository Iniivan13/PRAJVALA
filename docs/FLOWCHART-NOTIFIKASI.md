# Kerangka Flowchart Notifikasi PRAJVALA

Dokumen ini memetakan alur pop-up notifikasi (toast) dan panel notifikasi
pengelola setelah perbaikan tampilan mobile. Diagram ditulis dengan Mermaid
sehingga langsung tampil di GitHub.

## 1. Alur dari aksi pengguna sampai toast tampil

```mermaid
flowchart TD
    A[Aksi pengguna] --> B{Sumber notifikasi}
    B -->|Login berhasil| C[NOTIFICATIONS.login]
    B -->|Registrasi berhasil| D[NOTIFICATIONS.registered]
    B -->|Logout| E[NOTIFICATIONS.logout]
    B -->|Bahasa berhasil diubah| F[notify dengan title + vars]
    B -->|Pemanggilan manual| G[notify]

    C --> H[notify input]
    D --> H
    E --> H
    F --> H
    G --> H

    H --> I{Apakah window tersedia?}
    I -- tidak --> Z[Selesai tanpa efek]
    I -- ya --> J[Buat id unik<br/>tone/icon/duration default]
    J --> K[dispatch CustomEvent<br/>prajvala:notify]
    K --> L[ToastHost mendengar event]
    L --> M{detail.title ada?}
    M -- tidak --> Z
    M -- ya --> N[Batasi tumpukan maksimal 3 toast]
    N --> O[Pasang timer dismiss]
    O --> P[Render portal ke document.body]
    P --> Q[t title + description<br/>sesuai locale aktif]
    Q --> R{Lebar viewport}
    R -->|Mobile < 640 px| S[top: 6rem + safe-area<br/>inset 12 px<br/>max-height + scroll]
    R -->|Desktop >= 640 px| T[top: 5.5rem + safe-area<br/>right 16 px<br/>lebar 366 px]
    S --> U[Toast tampil]
    T --> U
    U --> V{Aksi penutupan}
    V -->|Tombol X| W[dismiss + clearTimeout]
    V -->|Timer habis| W
    V -->|Bahasa berganti| Q
    W --> X[Hapus toast dari state]
```

## 2. Alur keputusan perbaikan tampilan mobile

```mermaid
flowchart LR
    A[Laporan: toast mobile terpotong] --> B[Ukur 320/390/1440 px]
    B --> C{Akar masalah}
    C -->|Jarak ke header hanya 8 px| D[Naikkan top mobile ke 6rem]
    C -->|Safe-area perangkat berponi| E[Tambah env safe-area-inset-top]
    C -->|Header ikut masuk area poninya| F[Padding-top header]
    C -->|Teks/URL panjang| G[break-words pada judul dan deskripsi]
    C -->|Tumpukan toast di layar pendek| H[max-height + overflow-y auto]
    D --> I[Verifikasi ulang]
    E --> I
    F --> I
    G --> I
    H --> I
    I --> J{320/390/844x390/1440 lolos?}
    J -- belum --> C
    J -- ya --> K[Commit, push, deploy]
```

## 3. Komponen dan tanggung jawab

| Komponen | Tanggung jawab |
| --- | --- |
| `lib/notify.ts` | Tipe notifikasi, `NOTIFICATIONS`, dan `notify()` yang mengirim `CustomEvent` |
| `components/ui/toast-host.tsx` | Mendengar event, menyimpan state, timer, render portal, tombol tutup, progress bar |
| `components/providers/language-provider.tsx` | Memicu toast bahasa dan menyediakan `t()` untuk terjemahan ulang |
| `components/providers/auth-provider.tsx` | Memicu toast login, registrasi, dan logout setelah Firebase berhasil |
| `app/globals.css` | `.toast-host`, `.site-header`, animasi, dan aturan `prefers-reduced-motion` |

## 4. Aturan tata letak

| Kondisi | Aturan |
| --- | --- |
| Mobile (< 640 px) | `top: calc(6rem + env(safe-area-inset-top))`, margin samping 12 px, lebar penuh |
| Desktop (>= 640 px) | `top: calc(5.5rem + env(safe-area-inset-top))`, `right: 16 px`, lebar 366 px |
| Layar pendek / tumpukan tinggi | `max-height: calc(100dvh - 7.5rem - safe-area)`, `overflow-y: auto` |
| Teks panjang | `overflow-wrap: break-word` pada judul dan deskripsi |
| Reduced motion | Animasi masuk dan progress bar dimatikan |
| Tanpa JavaScript | Toast tidak dirender; konten halaman tetap terbaca |

## 5. Checklist verifikasi

- [x] Jarak toast ke header mobile minimal 16 px.
- [x] Tidak ada overflow horizontal pada 320, 390, dan 1440 px.
- [x] Tiga toast bertumpuk tetap berada di dalam viewport atau dapat digulir.
- [x] Safe-area atas dihitung pada toast dan header.
- [x] Judul/deskripsi panjang tidak terpotong.
- [x] Desktop tetap di kanan atas dengan lebar 366 px.
- [x] Dialog bahasa, captcha, tur, reduced motion, dan no-JS tidak berubah.
- [x] `typecheck`, `lint`, dan `build` lulus.

## 6. Alur panel notifikasi pengelola

Panel ini hanya dirender untuk pengguna dengan peran `admin` atau `pj_daerah`.

```mermaid
flowchart TD
    A[Pengguna dengan peran pengelola] --> B{isModerator?}
    B -- tidak --> Z[Panel tidak dirender]
    B -- ya --> C[Tombol lonceng di header]
    C --> D{Panel terbuka?}
    D -- belum --> E[Muat laporan via prajvalaApi.getAllReports]
    E --> F[Filter wilayah untuk pj_daerah]
    F --> G[Hitung pending dan rating <= 2]
    G --> H[Gabung, hilangkan duplikat, urutkan terbaru]
    H --> I[Tampilkan maksimal 5 laporan]
    D -- ya --> J[Render panel]
    I --> J
    J --> K{Lebar viewport}
    K -->|Mobile < 640 px| L[Fixed, inset 12 px<br/>top 6rem + safe-area<br/>max-height + scroll]
    K -->|Desktop >= 640 px| M[Absolute di bawah lonceng<br/>right 0, lebar 300 px]
    L --> N[Klik laporan atau Buka panel moderasi]
    M --> N
    N --> O[Navigasi ke /admin, panel ditutup]
    J --> P[Escape atau klik di luar]
    P --> Q[Panel ditutup, fokus kembali ke lonceng]
```

Aturan tambahan:

- `right-0` pada panel desktop aman karena viewport lebar; di mobile panel
  tidak boleh berpatokan pada posisi lonceng karena tombol akun berada di
  kanannya.
- Panel mobile memakai lebar `100vw - 24px` dan tidak pernah memiliki `left`
  negatif.
- Daftar laporan di dalam panel tetap dapat digulir; panel luar juga dapat
  digulir pada layar pendek.

## 7. Alur lupa kata sandi

```mermaid
flowchart TD
    A[Pengguna membuka /masuk] --> B[Klik "Lupa kata sandi?"]
    B --> C[Form email atur ulang]
    C --> D{Format email valid?}
    D -- tidak --> E[Pesan validasi]
    E --> C
    D -- ya --> F[resetPassword email]
    F --> G{Firebase tersedia?}
    G -- tidak --> H[Pesan konfigurasi]
    G -- ya --> I[sendPasswordResetEmail]
    I --> J{Berhasil atau user-not-found?}
    J -- ya --> K[Pesan netral: tautan dikirim]
    J -- error lain --> L[Pesan error Firebase]
    K --> M[Pengguna membuka tautan di email]
    M --> N[Atur kata sandi baru di halaman Firebase]
    N --> O[Masuk dengan kata sandi baru]
```

Aturan:

- Email yang tidak terdaftar tetap mendapat pesan netral yang sama, sehingga
  fitur ini tidak bisa dipakai untuk menebak email mana yang punya akun.
- Kata sandi tetap sepenuhnya dikelola Firebase Authentication; aplikasi tidak
  pernah menerima atau menyimpan kata sandi baru.
- Captcha matematika hanya berlaku pada form masuk, bukan pada permintaan
  tautan atur ulang.

## 8. Alur status baca notifikasi pengelola

```mermaid
flowchart TD
    A[Laporan pending atau bintang ≤ 2] --> B[Daftar attention]
    C[localStorage per UID] --> D[readIds]
    B --> E{ID ada di readIds?}
    E -- tidak --> F[unread]
    E -- ya --> G[Tidak dihitung lagi]
    F --> H[Badge angka di lonceng]
    H --> I[Klik lonceng]
    I --> J[Snapshot unread untuk sesi panel ini]
    J --> K[Panel menampilkan snapshot]
    I --> L[markRead: gabung ID ke localStorage]
    L --> M[Badge hilang dan tetap hilang setelah reload]
    J --> N[Panel ditutup]
    N --> O[Buka lagi]
    O --> P{Ada unread baru?}
    P -- tidak --> Q[Empty state: semua sudah dibaca]
    P -- ya --> K
```

Aturan:

- Kunci penyimpanan `prajvala:staff-notifs:read:v1:<uid>` dibatasi 200 ID
  terakhir agar localStorage tidak tumbuh tanpa batas.
- Laporan yang masih menunggu tinjauan tidak hilang dari panel moderasi; yang
  hilang hanya badge dan notifikasi barunya.
- Laporan baru selalu punya ID baru, sehingga tetap memunculkan badge.
- Snapshot sesi mencegah panel langsung kosong pada detik pertama dibuka.

## 9. Alur penangguhan akun

```mermaid
flowchart TD
    A[Admin membuka tab Pengguna] --> B{Direktori berisi email ganda?}
    B -- ya --> C[Gabungkan per email di lapisan baca]
    B -- tidak --> D[Tampilkan daftar]
    C --> D
    D --> E[Admin menekan Suspend/Aktifkan]
    E --> F[Dialog passcode]
    F --> G{Passcode benar?}
    G -- tidak --> H[Tampilkan sisa percobaan atau kunci]
    H --> F
    G -- ya --> I[setUserSuspension]
    I --> J[profil.suspended = true/false]
    J --> K[Catat adminLogs]
    K --> L[Badge dan tombol diperbarui]
    J --> M[Pengguna ditangguhkan]
    M --> N[Login ditolak dan sesi Firebase diakhiri]
    M --> O[Firestore Rules menolak penulisan]
```

Aturan:

- Administrator tidak dapat menangguhkan akunnya sendiri dari panel.
- Penangguhan berlaku pada login berikutnya dan pada sesi yang sedang aktif
  saat status terbaca.
- Membaca laporan publik tetap boleh; menulis laporan, komentar, suara,
  reaksi, dan log audit ditolak.

## 10. Alur passcode dan pembatas laju

```mermaid
flowchart TD
    A[Aksi sensitif ditekan] --> B[Dialog passcode]
    B --> C{Input kosong?}
    C -- ya --> D[Tombol konfirmasi nonaktif]
    C -- tidak --> E[Hash SHA-256 input]
    E --> F{Gerbang terkunci?}
    F -- ya --> G[Tampilkan sisa waktu tunggu]
    F -- tidak --> H{Hash cocok?}
    H -- tidak --> I[Catat kegagalan]
    I --> J{Sisa percobaan 0?}
    J -- ya --> K[Kunci 10 menit]
    J -- tidak --> L[Tampilkan sisa percobaan]
    H -- ya --> M[Hapus riwayat gagal]
    M --> N[Jalankan aksi]
    N --> O[Pembatas laju aksi]
    O --> P{Batas terlampaui?}
    P -- ya --> Q[Tampilkan lama tunggu]
    P -- tidak --> R[Aksi dikirim ke Firestore]
    R --> S{Aturan Firestore lolos?}
    S -- ya --> T[Berhasil dan dialog tertutup]
    S -- tidak --> U[Tampilkan pesan akses]
```

Aturan:

- Passcode tidak pernah ditampilkan atau disimpan dalam bentuk polos.
- Pembatas laju klien mencegah pengulangan cepat; aturan Firestore tetap
  menjadi penentu akhir.
- Setiap pesan penolakan menyebutkan sisa waktu tunggu agar pengguna tidak
  mencoba berulang tanpa arah.
