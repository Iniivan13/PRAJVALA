import type { Metadata } from "next";
import Link from "next/link";
import { Compass, HeartHandshake } from "lucide-react";
import {
  LegalCallout,
  LegalDocument,
  LegalList,
} from "@/components/layout/legal-document";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Tentang PRAJVALA",
  description:
    "Latar belakang, prinsip kerja, mode data Resmi dan Demonstrasi, serta tim di balik platform keterbukaan anggaran PRAJVALA.",
  path: "/tentang",
});

const UPDATED = "13 Desember 2026";

export default function TentangPage() {
  return (
    <LegalDocument
      eyebrow="Tentang platform"
      badge="Tim Aetherion Vanakei"
      title="Menyinari setiap rupiah, tanpa menambah kebisingan."
      description="PRAJVALA lahir dari satu pertanyaan sederhana: bagaimana warga bisa membaca anggaran publik tanpa harus menjadi ahli keuangan, dan ikut mengawasi proyek tanpa kehilangan privasi?"
      updated={UPDATED}
      tone="dirt"
      actions={
        <>
          <Link href="/proyek" className="btn-secondary">
            <Compass size={14} aria-hidden="true" />
            Telusuri proyek
          </Link>
          <Link href="/informasi" className="btn-primary">
            <HeartHandshake size={14} aria-hidden="true" />
            Pusat informasi
          </Link>
        </>
      }
      aside={
        <>
          Nama PRAJVALA diambil dari kata Sanskerta <em>prajvala</em> yang berarti
          menyala terang. Platform ini dikembangkan untuk Techcomfest 2027.
        </>
      }
      sections={[
        {
          id: "latar",
          title: "Latar belakang",
          content: (
            <>
              <p>
                Dokumen anggaran sering tersedia, tetapi jarang terbaca. Angka pagu,
                realisasi, dan status proyek tersebar dalam tabel panjang, istilah
                teknis, serta dokumen yang harus diunduh satu per satu. Warga yang
                ingin bertanya tentang proyek di dekat rumahnya harus menebak dari mana
                mulai.
              </p>
              <p>
                PRAJVALA mencoba menutup jarak itu: merangkum angka penting,
                menempatkan proyek pada peta, memberi ruang laporan lapangan, dan
                menjelaskan istilah anggaran dengan bahasa sehari-hari. Semuanya
                dirancang agar bisa dipakai di ponsel dan tetap jujur tentang asal
                data.
              </p>
            </>
          ),
        },
        {
          id: "prinsip",
          title: "Prinsip yang kami pegang",
          content: (
            <LegalList
              items={[
                <>
                  <strong>Tidak mencampur data.</strong> Mode Resmi dan Mode
                  Demonstrasi dipisahkan secara visual dan teknis. Data percontohan
                  selalu membawa label agar tidak disangka laporan warga sungguhan.
                </>,
                <>
                  <strong>Privasi sejak awal.</strong> Nama pelapor disamarkan, email
                  tidak pernah tampil publik, dan dokumen kepemilikan laporan
                  dipisahkan dari dokumen publik.
                </>,
                <>
                  <strong>Bisa diperiksa.</strong> Setiap ringkasan menunjuk sumber,
                  tanggal, dan tautan agar warga dapat memeriksa dokumen aslinya.
                </>,
                <>
                  <strong>Jujur tentang batas.</strong> Purwarupa ini belum terhubung
                  ke seluruh sistem pemerintah. Kami menuliskan batasan itu di
                  antarmuka, bukan menyembunyikannya.
                </>,
              ]}
            />
          ),
        },
        {
          id: "cara-kerja",
          title: "Cara kerja PRAJVALA",
          content: (
            <LegalList
              items={[
                <>
                  <strong>Baca.</strong> Dasbor anggaran dan monitor fiskal merangkum
                  pagu, realisasi, dan indikator fiskal per wilayah.
                </>,
                <>
                  <strong>Telusuri.</strong> Peta proyek menampilkan lokasi, penyedia,
                  pagu, dan status pelaksanaan. Filter wilayah membantu mempersempit
                  tampilan.
                </>,
                <>
                  <strong>Validasi.</strong> Warga yang masuk dapat mengirim laporan
                  lapangan: sesuai target, terlambat, atau indikasi kejanggalan,
                  lengkap dengan rating dan komentar.
                </>,
                <>
                  <strong>Tinjau.</strong> Laporan masuk sebagai menunggu tinjauan.
                  Administrator dan penanggung jawab daerah dapat memverifikasi,
                  menandai, atau menghapusnya disertai catatan moderasi.
                </>,
              ]}
            />
          ),
        },
        {
          id: "mode-data",
          title: "Mode Resmi dan Mode Demonstrasi",
          content: (
            <>
              <p>
                Dua mode ini adalah janji integritas utama PRAJVALA. Anda dapat
                berganti mode lewat tombol di bagian bawah halaman.
              </p>
              <LegalList
                items={[
                  <>
                    <strong>Mode Resmi</strong> menampilkan data yang ditandai resmi
                    atau terverifikasi. Pada versi kompetisi, sebagian data resmi
                    masih berupa contoh terstruktur dan tetap diberi label sumber.
                  </>,
                  <>
                    <strong>Mode Demonstrasi</strong> menampilkan data percontohan
                    untuk memperlihatkan alur produk. Nama proyek, penyedia, dan
                    laporan pada mode ini tidak merujuk pada pihak tertentu.
                  </>,
                ]}
              />
              <LegalCallout>
                Kunjungan pertama membuka Mode Demonstrasi agar halaman tidak kosong.
                Pilihan Anda disimpan di peramban, dan setiap tampilan tetap membawa
                badge sumber data.
              </LegalCallout>
            </>
          ),
        },
        {
          id: "teknologi",
          title: "Teknologi dan keterbukaan",
          content: (
            <p>
              Antarmuka dibangun dengan Next.js, React, dan Tailwind CSS; peta memakai
              Leaflet dan OpenStreetMap; akun, laporan, dan moderasi disimpan di
              Firebase Authentication serta Cloud Firestore dengan aturan akses yang
              ketat. Sebagian data anggaran disiapkan melalui skrip sinkronisasi dari
              sumber publik. Kode dan catatan audit tersedia bagi juri melalui
              repositori proyek.
            </p>
          ),
        },
        {
          id: "tim",
          title: "Tim dan kompetisi",
          content: (
            <>
              <p>
                PRAJVALA dikembangkan oleh <strong>Tim Aetherion Vanakei</strong> dari{" "}
                <strong>Cyber University</strong> untuk Techcomfest 2027. Tim mencakup
                perancangan antarmuka, pengembangan web, penulisan konten, dan
                pengujian keamanan.
              </p>
              <p>
                Anggota tim dan pembuat PRAJVALA:{" "}
                <strong>Nikeisha Naomi M.</strong>,{" "}
                <strong>Riski Muhammad Ivan</strong>, dan{" "}
                <strong>Naisya Puspita Yosa P.</strong>
              </p>
              <p>
                Umpan balik dari juri, warga, dan peneliti sangat membantu. Saran dapat
                dikirim ke{" "}
                <a className="font-semibold underline decoration-2 underline-offset-2" href="mailto:halo@prajvala.id">
                  halo@prajvala.id
                </a>
                .
              </p>
            </>
          ),
        },
        {
          id: "peta-jalan",
          title: "Status dan peta jalan",
          content: (
            <>
              <p>Yang sudah tersedia pada versi ini:</p>
              <LegalList
                items={[
                  "Peta proyek, dasbor anggaran, monitor fiskal, papan laporan, dan pusat informasi.",
                  "Akun warga, laporan lapangan, dukungan, komentar, dan panel moderasi.",
                  "Mode data terpisah, penyamaran nama, pembatas laju, dan halaman kebijakan.",
                ]}
              />
              <p>Yang masih dalam rencana:</p>
              <LegalList
                items={[
                  "Integrasi langsung dengan lebih banyak sumber APBD/APBDes resmi.",
                  "Verifikasi email dan pemulihan akun yang lebih lengkap.",
                  "Pemberitahuan status laporan dan riwayat moderasi untuk pelapor.",
                  "Ekspor data, pencarian lanjutan, dan pengujian otomatis yang lebih luas.",
                ]}
              />
              <p>
                Rencana ini bukan janji tanggal. Prioritas dapat berubah mengikuti
                masukan dan kesiapan sumber data.
              </p>
            </>
          ),
        },
        {
          id: "kontak",
          title: "Kontak",
          content: (
            <p>
              Untuk pertanyaan, kolaborasi, atau permintaan data, hubungi{" "}
              <a className="font-semibold underline decoration-2 underline-offset-2" href="mailto:halo@prajvala.id">
                halo@prajvala.id
              </a>
              . Baca juga{" "}
              <Link className="font-semibold underline decoration-2 underline-offset-2" href="/privasi">
                Kebijakan Privasi
              </Link>{" "}
              dan{" "}
              <Link className="font-semibold underline decoration-2 underline-offset-2" href="/syarat">
                Syarat &amp; Ketentuan
              </Link>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
