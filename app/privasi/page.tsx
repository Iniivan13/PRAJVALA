import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import {
  LegalCallout,
  LegalDocument,
  LegalList,
} from "@/components/layout/legal-document";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Kebijakan Privasi",
  description:
    "Data apa yang dikumpulkan PRAJVALA, apa yang tampil publik, siapa yang memprosesnya, dan cara warga meminta akses, koreksi, atau penghapusan.",
  path: "/privasi",
});

const UPDATED = "13 Desember 2026";

export default function PrivasiPage() {
  return (
    <LegalDocument
      eyebrow="Privasi warga"
      badge="Purwarupa Techcomfest 2027"
      title="Data warga dikumpulkan seperlunya, ditampilkan sesedikit mungkin."
      description="Kebijakan ini menjelaskan data apa yang disimpan saat Anda memakai PRAJVALA, bagian mana yang tampil publik, siapa yang memproses data, dan cara Anda mengendalikannya."
      updated={UPDATED}
      actions={
        <Link href="/akun" className="btn-secondary">
          <LockKeyhole size={14} aria-hidden="true" />
          Kelola akun
        </Link>
      }
      aside={
        <>
          Versi kompetisi. PRAJVALA adalah purwarupa keterbukaan anggaran, bukan
          layanan pemerintah. Kebijakan ini dapat diperbarui sebelum peluncuran
          resmi.
        </>
      }
      sections={[
        {
          id: "ringkasan",
          title: "Ringkasan singkat",
          content: (
            <>
              <p>
                Kami hanya meminta data yang dibutuhkan untuk membuat akun dan
                menampilkan kontribusi: nama, email, wilayah pantau, dan isi laporan
                atau komentar. Nama pada laporan publik disamarkan menjadi inisial,
                sedangkan email dan ID akun tidak pernah ditampilkan ke pengunjung
                lain.
              </p>
              <LegalCallout>
                Kata sandi tidak pernah dibaca atau disimpan oleh aplikasi PRAJVALA.
                Kata sandi dikelola sepenuhnya oleh Firebase Authentication.
              </LegalCallout>
            </>
          ),
        },
        {
          id: "data",
          title: "Data yang kami kumpulkan",
          content: (
            <>
              <p>Ada tiga kelompok data yang perlu Anda ketahui:</p>
              <LegalList
                items={[
                  <>
                    <strong>Data akun.</strong> Nama tampilan, alamat email, wilayah
                    pantau utama, dan peran akun (warga, penanggung jawab daerah, atau
                    administrator). Kata sandi diproses oleh Firebase Authentication
                    dan tidak dapat dilihat pengelola PRAJVALA.
                  </>,
                  <>
                    <strong>Data kontribusi.</strong> Laporan lapangan (proyek, status
                    kesesuaian, rating, komentar, dan foto opsional), dukungan pada
                    laporan, komentar, serta reaksi like/dislike.
                  </>,
                  <>
                    <strong>Data teknis.</strong> Penyedia hosting dan autentikasi dapat
                    mencatat informasi standar seperti alamat IP, waktu akses, dan jenis
                    peramban untuk keamanan serta pemecahan masalah. PRAJVALA tidak
                    memasang alat analitik pemasaran atau pelacak iklan.
                  </>,
                ]}
              />
              <p className="mt-2">
                <strong>Pesan chatbot.</strong> Bila Anda memakai asisten PRAJVALA,
                pertanyaan dan jawaban diproses untuk menghasilkan balasan. Pesan
                dikirim dari server PRAJVALA ke penyedia model AI pihak ketiga dan
                tidak disimpan ke basis data aplikasi. Pembatas laju menyimpan
                penghitung sementara di memori server, bukan isi percakapan. Jangan
                menuliskan NIK, alamat rumah, nomor telepon, kata sandi, atau data
                pribadi lain di kolom chat.
              </p>
            </>
          ),
        },
        {
          id: "penggunaan",
          title: "Mengapa data itu digunakan",
          content: (
            <LegalList
              items={[
                "Membuat dan mengamankan akun, termasuk membatasi percobaan masuk yang berulang.",
                "Menampilkan laporan, komentar, dan dukungan warga pada proyek yang relevan.",
                "Menghubungkan laporan dengan wilayah agar moderator daerah dapat meninjaunya.",
                "Menjaga urutan diskusi, mencegah spam, dan menindak penyalahgunaan.",
                "Menjawab pertanyaan, permintaan koreksi, atau permintaan penghapusan data.",
              ]}
            />
          ),
        },
        {
          id: "publik",
          title: "Apa yang tampil publik",
          content: (
            <>
              <p>
                Papan laporan, halaman proyek, dan bagian komentar dapat dibaca siapa
                saja tanpa masuk. Yang tampil adalah:
              </p>
              <LegalList
                items={[
                  "Nama penyamar (misalnya “Rina K.”), bukan nama lengkap atau email.",
                  "Isi laporan, status kesesuaian, rating, waktu kirim, dan foto yang Anda lampirkan.",
                  "Jumlah dukungan dan komentar, termasuk nama penyamar penulis komentar.",
                  "Bukti resmi yang diterbitkan pengelola dengan nama “Tim PRAJVALA”.",
                ]}
              />
              <p>
                Email, ID akun, kata sandi, dan tautan kepemilikan laporan disimpan di
                dokumen terpisah yang hanya dapat dibaca pemilik akun atau
                administrator. Nama lengkap tidak pernah disimpan pada dokumen laporan
                publik.
              </p>
            </>
          ),
        },
        {
          id: "penyimpanan",
          title: "Penyimpanan dan pihak ketiga",
          content: (
            <>
              <LegalList
                items={[
                  <>
                    <strong>Google Firebase</strong> (Authentication dan Cloud
                    Firestore) menyimpan akun, profil, laporan, komentar, dan suara.
                    Data dapat diproses di luar Indonesia sesuai kebijakan Google.
                  </>,
                  <>
                    <strong>Vercel</strong> menghosting aplikasi web dan menangani
                    permintaan HTTP.
                  </>,
                  <>
                    <strong>OpenStreetMap</strong> menyediakan ubin peta. Saat peta
                    dimuat, peramban meminta gambar dari server OpenStreetMap.
                  </>,
                  <>
                    <strong>Unsplash</strong> menyediakan sebagian foto percontohan pada
                    mode demonstrasi.
                  </>,
                  <>
                    <strong>Penyedia model AI</strong> memproses pesan chatbot melalui
                    server PRAJVALA untuk menyusun jawaban. Penyedia hanya menerima isi
                    pertanyaan dan konteks PRAJVALA yang diperlukan; kunci akses model
                    tidak pernah dikirim ke peramban.
                  </>,
                ]}
              />
              <p>
                Kami tidak menjual data warga. Data hanya dibagikan kepada penyedia
                infrastruktur di atas sejauh diperlukan untuk menjalankan layanan,
                atau bila diwajibkan hukum yang berlaku.
              </p>
            </>
          ),
        },
        {
          id: "perangkat",
          title: "Preferensi yang tersimpan di perangkat",
          content: (
            <>
              <p>
                Beberapa pilihan disimpan di <em>localStorage</em> peramban Anda agar
                tidak perlu diatur ulang setiap kunjungan:
              </p>
              <LegalList
                items={[
                  "Wilayah pantau terakhir dan mode data (Resmi atau Demonstrasi).",
                  "Pilihan bahasa serta progres tur fitur.",
                  "Penghitung pembatas laju untuk mencegah spam dari peramban yang sama.",
                  "Sesi masuk yang dikelola Firebase Authentication.",
                ]}
              />
              <p>
                Data ini tetap berada di perangkat Anda dan dapat dihapus dengan
                membersihkan data situs di peramban. Menghapusnya tidak menghapus akun
                atau laporan yang sudah tersimpan di server. Riwayat percakapan
                chatbot hanya hidup selama tab terbuka dan tidak ditulis ke
                <em>localStorage</em>.
              </p>
            </>
          ),
        },
        {
          id: "keamanan",
          title: "Cara kami melindungi data",
          content: (
            <>
              <LegalList
                items={[
                  "Koneksi HTTPS dan aturan akses Firestore yang membatasi tulis-baca sesuai pemilik dan peran.",
                  "Pemisahan dokumen publik dan privat untuk identitas pelapor.",
                  "Penyamaran nama otomatis pada laporan dan komentar.",
                  "Pembersihan metadata foto sebelum ditampilkan, tanpa koordinat lokasi persis.",
                  "Pembatas laju di peramban untuk mengurangi spam dan percobaan berulang.",
                  "Validasi masukan, pembatas laju per IP/sesi, dan penyaringan keluaran pada endpoint chatbot; kunci model hanya tersimpan di server.",
                ]}
              />
              <p>
                Tidak ada sistem yang sepenuhnya bebas risiko. Pembatas laju berbasis
                peramban adalah lapisan kenyamanan, bukan pengganti pengamanan server.
                Bila Anda menemukan celah keamanan, laporkan secara bertanggung jawab
                ke <a className="font-semibold underline decoration-2 underline-offset-2" href="mailto:halo@prajvala.id">halo@prajvala.id</a>{" "}
                dan jangan menyebarkan data warga.
              </p>
            </>
          ),
        },
        {
          id: "hak",
          title: "Hak Anda",
          content: (
            <LegalList
              items={[
                <>
                  <strong>Akses.</strong> Ringkasan kontribusi Anda tersedia di{" "}
                  <Link className="font-semibold underline decoration-2 underline-offset-2" href="/akun">halaman akun</Link>.
                </>,
                <>
                  <strong>Koreksi.</strong> Wilayah pantau dapat diubah kapan saja.
                  Untuk koreksi nama atau email, hubungi kami karena perubahan email
                  belum tersedia sebagai tombol mandiri.
                </>,
                <>
                  <strong>Penghapusan laporan.</strong> Pemilik dapat menghapus laporan
                  dari halaman proyek tempat laporan dikirim.
                </>,
                <>
                  <strong>Penghapusan akun.</strong> Tombol hapus akun di halaman akun
                  menghapus profil dan akses masuk. Laporan yang sudah terkirim tetap
                  tampil sebagai laporan anonim agar diskusi publik tidak hilang;
                  hubungi kami bila ingin laporan tersebut ikut dihapus.
                </>,
                <>
                  <strong>Salinan data.</strong> Anda dapat meminta salinan data akun
                  dan kontribusi melalui email di bawah.
                </>,
              ]}
            />
          ),
        },
        {
          id: "retensi",
          title: "Berapa lama data disimpan",
          content: (
            <>
              <p>
                Profil dan data akun disimpan selama akun aktif. Setelah akun dihapus,
                profil dan akses masuk dihapus; laporan publik tetap ada tanpa tautan
                identitas. Penghitung pembatas laju di perangkat kedaluwarsa sendiri
                sesuai jendela waktunya. Log teknis penyedia hosting dan autentikasi
                mengikuti kebijakan retensi masing-masing penyedia.
              </p>
              <p>
                Data percontohan pada mode Demonstrasi bukan data warga sungguhan dan
                dapat diganti atau dihapus kapan saja.
              </p>
            </>
          ),
        },
        {
          id: "anak",
          title: "Anak dan remaja",
          content: (
            <p>
              PRAJVALA ditujukan untuk pengguna berusia 17 tahun ke atas. Pengguna di
              bawah usia tersebut perlu izin orang tua atau wali. Bila kami mengetahui
              ada akun anak tanpa izin, kami dapat menonaktifkan akun tersebut dan
              menghapus datanya atas permintaan wali.
            </p>
          ),
        },
        {
          id: "perubahan",
          title: "Perubahan kebijakan",
          content: (
            <p>
              Kebijakan ini dapat diperbarui ketika fitur atau kewajiban hukum berubah.
              Tanggal pembaruan di bagian atas halaman menunjukkan versi yang berlaku.
              Perubahan penting akan diumumkan melalui halaman ini atau pemberitahuan
              di dalam aplikasi.
            </p>
          ),
        },
        {
          id: "kontak",
          title: "Hubungi kami",
          content: (
            <>
              <p>
                Pertanyaan, permintaan akses, koreksi, atau penghapusan data dapat
                dikirim ke{" "}
                <a className="font-semibold underline decoration-2 underline-offset-2" href="mailto:halo@prajvala.id">
                  halo@prajvala.id
                </a>
                . Sertakan email akun yang digunakan agar kami dapat menemukan data
                yang dimaksud tanpa meminta kata sandi.
              </p>
              <p>
                Pengelola: Tim Aetherion Vanakei, Cyber University. Lihat juga{" "}
                <Link className="font-semibold underline decoration-2 underline-offset-2" href="/syarat">
                  Syarat &amp; Ketentuan
                </Link>{" "}
                dan{" "}
                <Link className="font-semibold underline decoration-2 underline-offset-2" href="/tentang">
                  Tentang PRAJVALA
                </Link>
                .
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
