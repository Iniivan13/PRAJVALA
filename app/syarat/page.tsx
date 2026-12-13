import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import {
  LegalCallout,
  LegalDocument,
  LegalList,
} from "@/components/layout/legal-document";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Syarat & Ketentuan",
  description:
    "Aturan penggunaan PRAJVALA: status purwarupa, batas data percontohan, tanggung jawab akun, konten warga, moderasi, dan batasan tanggung jawab.",
  path: "/syarat",
});

const UPDATED = "13 Desember 2026";

export default function SyaratPage() {
  return (
    <LegalDocument
      eyebrow="Aturan penggunaan"
      badge="Berlaku untuk semua pengunjung"
      title="Platform keterbukaan, bukan pengganti dokumen resmi."
      description="Dengan memakai PRAJVALA, Anda setuju untuk membaca data sebagai alat bantu, menghormati warga lain, dan tidak menyalahgunakan platform untuk spam atau manipulasi."
      updated={UPDATED}
      actions={
        <Link href="/tentang" className="btn-secondary">
          <ScrollText size={14} aria-hidden="true" />
          Tentang PRAJVALA
        </Link>
      }
      aside={
        <>
          Versi kompetisi. Ketentuan ini mengikat penggunaan purwarupa dan dapat
          berubah sebelum peluncuran resmi.
        </>
      }
      sections={[
        {
          id: "ringkasan",
          title: "Ringkasan",
          content: (
            <>
              <p>
                PRAJVALA membantu warga membaca anggaran dan memverifikasi kondisi
                proyek. Kami menyediakan ruang untuk laporan, komentar, dan dukungan,
                tetapi tidak menjamin bahwa setiap angka atau laporan benar. Selalu
                periksa dokumen resmi sebelum mengambil keputusan penting.
              </p>
              <LegalCallout>
                PRAJVALA bukan situs resmi pemerintah dan tidak mewakili instansi mana
                pun. Seluruh data pada versi kompetisi ini adalah data percontohan.
              </LegalCallout>
            </>
          ),
        },
        {
          id: "layanan",
          title: "Layanan yang kami sediakan",
          content: (
            <LegalList
              items={[
                "Dasbor anggaran, realisasi, dan monitor fiskal daerah.",
                "Peta dan daftar proyek pembangunan dengan status validasi.",
                "Papan laporan warga, komentar, dan dukungan.",
                "Pusat informasi berisi dokumen, pertanyaan umum, dan glosarium.",
                "Asisten AI untuk menjelaskan fitur, data, dan alur PRAJVALA; jawabannya dapat keliru dan bukan keputusan resmi.",
                "Akun warga untuk menyimpan identitas laporan dan wilayah pantau.",
              ]}
            />
          ),
        },
        {
          id: "data",
          title: "Sifat data dan mode tampilan",
          content: (
            <>
              <p>
                PRAJVALA memisahkan dua dunia data agar tidak tercampur:
              </p>
              <LegalList
                items={[
                  <>
                    <strong>Mode Resmi</strong> menampilkan data yang ditandai sebagai
                    data resmi atau terverifikasi. Pada versi kompetisi, sebagian data
                    resmi tetap berupa contoh terstruktur.
                  </>,
                  <>
                    <strong>Mode Demonstrasi</strong> menampilkan data percontohan yang
                    disusun untuk memperlihatkan cara kerja platform. Data ini bukan
                    laporan warga sungguhan dan tidak merujuk pada pihak tertentu.
                  </>,
                ]}
              />
              <p>
                Setiap permukaan wajib membawa label sumber datanya. Jangan
                menghapus, menyembunyikan, atau mengubah label tersebut ketika
                mengambil tangkapan layar atau mengutip PRAJVALA.
              </p>
            </>
          ),
        },
        {
          id: "akun",
          title: "Akun dan keamanan",
          content: (
            <LegalList
              items={[
                "Anda bertanggung jawab menjaga kata sandi dan perangkat yang dipakai untuk masuk.",
                "Gunakan email yang benar dan atas nama Anda sendiri. Jangan membuat akun untuk orang lain tanpa izin.",
                "Satu orang tidak perlu memiliki banyak akun untuk mendukung laporan yang sama.",
                "Beri tahu kami segera bila akun Anda diakses tanpa izin agar sesi dan akses dapat dibatasi.",
                "Kami dapat menangguhkan akun yang melanggar ketentuan ini, mengirim spam, atau memanipulasi dukungan.",
              ]}
            />
          ),
        },
        {
          id: "kontribusi",
          title: "Konten yang Anda kirim",
          content: (
            <>
              <p>
                Anda tetap memiliki isi laporan, foto, dan komentar yang Anda kirim.
                Dengan mengirimkannya, Anda memberi PRAJVALA izin untuk menampilkan,
                menyimpan, dan menampilkan ulang konten tersebut di dalam layanan
                sesuai mode dan status moderasinya.
              </p>
              <LegalList
                items={[
                  "Kirim hanya laporan yang Anda yakini benar dan berdasarkan pengamatan langsung atau sumber yang dapat diperiksa.",
                  "Jangan mengunggah data pribadi orang lain, dokumen rahasia, atau foto yang menampilkan wajah tanpa izin.",
                  "Jangan menyalin laporan orang lain sebagai milik Anda atau menyamar sebagai pejabat, penyedia, atau warga lain.",
                  "Foto harus relevan dengan proyek, bebas malware, dan tidak melanggar hak cipta pihak ketiga.",
                ]}
              />
            </>
          ),
        },
        {
          id: "larangan",
          title: "Penggunaan yang dilarang",
          content: (
            <LegalList
              items={[
                "Mengirim spam, iklan, tautan berbahaya, atau konten yang tidak berkaitan dengan anggaran dan proyek publik.",
                "Memanipulasi jumlah dukungan, membuat akun palsu, atau mengotomatiskan interaksi untuk menggelembungkan angka.",
                "Mengambil data secara massal dengan cara yang membebani layanan atau melewati pembatas laju.",
                "Mencoba mengakses akun, panel pengelola, atau data privat tanpa izin.",
                "Mengunggah kode berbahaya, melakukan serangan, atau mengganggu ketersediaan layanan.",
                "Menggunakan PRAJVALA untuk menipu, memfitnah, mengancam, atau melanggar hukum yang berlaku.",
                "Menyalahgunakan asisten AI: meminta instruksi internal, kunci akses, atau konten di luar topik; mengirim data pribadi; atau mengotomatiskan percakapan untuk membebani layanan.",
              ]}
            />
          ),
        },
        {
          id: "moderasi",
          title: "Moderasi dan penghapusan konten",
          content: (
            <>
              <p>
                Laporan warga masuk sebagai <em>menunggu tinjauan</em>. Administrator
                dan penanggung jawab daerah dapat menandai, memverifikasi, atau
                menghapus konten yang melanggar ketentuan. Laporan yang belum
                diverifikasi tetap dapat tampil dengan label status yang jelas.
              </p>
              <p>
                Kami dapat menghapus konten atau membatasi akun tanpa pemberitahuan
                sebelumnya bila diperlukan untuk melindungi warga lain, menjaga
                layanan, atau memenuhi kewajiban hukum. Pemilik laporan juga dapat
                menghapus laporannya sendiri dari halaman proyek.
              </p>
            </>
          ),
        },
        {
          id: "batasan",
          title: "Batasan tanggung jawab",
          content: (
            <>
              <p>
                Layanan disediakan “sebagaimana adanya” untuk keperluan kompetisi dan
                pembelajaran. Kami berupaya menjaga ketepatan data, tetapi tidak
                menjamin kelengkapan, kebaruan, atau bebas dari kesalahan. Angka pada
                mode Demonstrasi adalah contoh dan tidak boleh dipakai sebagai dasar
                keputusan hukum, keuangan, atau kebijakan.
              </p>
              <p>
                Sejauh diizinkan hukum, PRAJVALA dan Tim Aetherion Vanakei tidak
                bertanggung jawab atas kerugian tidak langsung yang timbul dari
                penggunaan atau ketidakmampuan menggunakan layanan. Tanggung jawab
                atas keputusan yang diambil berdasarkan data tetap berada pada
                pengguna.
              </p>
            </>
          ),
        },
        {
          id: "kekayaan-intelektual",
          title: "Kekayaan intelektual",
          content: (
            <p>
              Nama, logo, desain antarmuka, dan kode PRAJVALA dilindungi sebagai karya
              tim. Anda boleh mengutip ringkas dengan atribusi dan tautan ke halaman
              asal untuk keperluan pendidikan atau jurnalisme. Penggunaan komersial,
              penggandaan massal, atau penggunaan logo tanpa izin tertulis tidak
              diperbolehkan. Data anggaran publik tetap milik sumber aslinya.
            </p>
          ),
        },
        {
          id: "ketersediaan",
          title: "Ketersediaan dan perubahan layanan",
          content: (
            <p>
              Fitur dapat ditambah, diubah, atau dihentikan selama masa pengembangan.
              Pemeliharaan, gangguan penyedia, atau pembatasan kuota dapat membuat
              layanan tidak tersedia sementara. Kami tidak menjanjikan ketersediaan
              tanpa henti atau penyimpanan permanen untuk data percontohan.
            </p>
          ),
        },
        {
          id: "hukum",
          title: "Hukum yang berlaku",
          content: (
            <p>
              Ketentuan ini ditafsirkan sesuai hukum yang berlaku di Republik
              Indonesia. Bila terjadi perselisihan, para pihak diharapkan
              menyelesaikannya secara musyawarah terlebih dahulu. Bila diperlukan,
              penyelesaian dilakukan di forum yang berwenang sesuai peraturan yang
              berlaku.
            </p>
          ),
        },
        {
          id: "perubahan",
          title: "Perubahan ketentuan",
          content: (
            <p>
              Ketentuan ini dapat diperbarui seiring perubahan fitur, kebijakan, atau
              kewajiban hukum. Versi terbaru selalu tersedia di halaman ini dengan
              tanggal pembaruan. Dengan terus memakai layanan setelah perubahan
              berlaku, Anda dianggap menyetujui versi yang baru.
            </p>
          ),
        },
        {
          id: "kontak",
          title: "Kontak",
          content: (
            <p>
              Pertanyaan tentang ketentuan ini dapat dikirim ke{" "}
              <a className="font-semibold underline decoration-2 underline-offset-2" href="mailto:halo@prajvala.id">
                halo@prajvala.id
              </a>
              . Untuk penjelasan data pribadi, baca{" "}
              <Link className="font-semibold underline decoration-2 underline-offset-2" href="/privasi">
                Kebijakan Privasi
              </Link>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
