import type {
  BudgetItem,
  CashflowPoint,
  CitizenReport,
  FaqItem,
  GlossaryItem,
  Project,
  PublicDocument,
  Region,
  RegionSummary,
  SectorAllocation,
} from "@/types";
import { initialsFor, maskName } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov"];

const PLAN_WEIGHTS = [4, 5, 6, 7, 9, 10, 10, 11, 12, 13, 13];
const REAL_WEIGHTS = [3, 4, 5, 6, 8, 9, 10, 11, 12, 15, 17];

const roundToMillion = (value: number) => Math.round(value / 1_000_000) * 1_000_000;

function buildCashflow(total: number, absorbed: number): CashflowPoint[] {
  const planned: number[] = [];
  const realized: number[] = [];
  let plannedSum = 0;
  let realizedSum = 0;

  MONTHS.forEach((_, index) => {
    if (index === MONTHS.length - 1) {
      planned.push(total - plannedSum);
      realized.push(absorbed - realizedSum);
      return;
    }
    const plan = roundToMillion((total * PLAN_WEIGHTS[index]) / 100);
    const real = roundToMillion((absorbed * REAL_WEIGHTS[index]) / 100);
    planned.push(plan);
    realized.push(real);
    plannedSum += plan;
    realizedSum += real;
  });

  return MONTHS.map((month, index) => ({
    month,
    planned: planned[index],
    realized: realized[index],
  }));
}

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

export const CATEGORY_COLORS: Record<string, string> = {
  "Infrastruktur Jalan": "#1E3A8A",
  Pendidikan: "#F59E0B",
  Kesehatan: "#10B981",
  "Pemberdayaan UMKM": "#8B5CF6",
  "Bantuan Sosial": "#0EA5E9",
  "Infrastruktur Umum": "#F43F5E",
};

/**
 * Varian teks untuk badge kategori.
 *
 * `CATEGORY_COLORS` dipakai untuk titik, batang chart, dan penanda visual.
 * Sebagian warna tersebut gagal kontras WCAG AA bila dipakai sebagai teks
 * di atas tint 7% (Kesehatan 2,4:1 · Bantuan Sosial 2,6:1 · Pendidikan 2,0:1).
 * Peta ini menyimpan varian gelap dari keluarga warna yang sama agar teks tetap
 * terbaca (≥ 4,5:1) tanpa kehilangan identitas kategori.
 */
export const CATEGORY_TEXT_COLORS: Record<string, string> = {
  "Infrastruktur Jalan": "#1E3A8A", // navy
  Pendidikan: "#B45309", // amber-700
  Kesehatan: "#047857", // emerald-700
  "Pemberdayaan UMKM": "#6D28D9", // violet-700
  "Bantuan Sosial": "#0369A1", // sky-700
  "Infrastruktur Umum": "#B91C1C", // rose-700
};

export const SECTOR_COLORS: Record<string, string> = {
  "Infrastruktur Jalan": "#1E3A8A",
  Pendidikan: "#F59E0B",
  Kesehatan: "#10B981",
  "Pemberdayaan UMKM": "#8B5CF6",
  "Bantuan Sosial": "#0EA5E9",
  "Infrastruktur Umum": "#F43F5E",
};

const tanjungBaratSectors: SectorAllocation[] = [
  { sector: "Infrastruktur Jalan", pagu: 1_940_000_000, realized: 1_610_000_000, color: "#1E3A8A" },
  { sector: "Pendidikan", pagu: 970_000_000, realized: 776_000_000, color: "#F59E0B" },
  { sector: "Kesehatan", pagu: 727_500_000, realized: 618_375_000, color: "#10B981" },
  { sector: "Pemberdayaan UMKM", pagu: 606_250_000, realized: 363_750_000, color: "#8B5CF6" },
  { sector: "Bantuan Sosial", pagu: 485_000_000, realized: 388_000_000, color: "#0EA5E9" },
  { sector: "Infrastruktur Umum", pagu: 121_250_000, realized: 46_275_000, color: "#F43F5E" },
];

const sukamajuSectors: SectorAllocation[] = [
  { sector: "Infrastruktur Jalan", pagu: 760_500_000, realized: 570_000_000, color: "#1E3A8A" },
  { sector: "Pendidikan", pagu: 409_500_000, realized: 327_600_000, color: "#F59E0B" },
  { sector: "Kesehatan", pagu: 253_500_000, realized: 190_125_000, color: "#10B981" },
  { sector: "Pemberdayaan UMKM", pagu: 234_000_000, realized: 117_000_000, color: "#8B5CF6" },
  { sector: "Bantuan Sosial", pagu: 195_000_000, realized: 39_000_000, color: "#0EA5E9" },
  { sector: "Infrastruktur Umum", pagu: 97_500_000, realized: 14_025_000, color: "#F43F5E" },
];

const tembalangSectors: SectorAllocation[] = [
  { sector: "Infrastruktur Jalan", pagu: 5_292_000_000, realized: 4_100_000_000, color: "#1E3A8A" },
  { sector: "Pendidikan", pagu: 2_394_000_000, realized: 1_700_000_000, color: "#F59E0B" },
  { sector: "Kesehatan", pagu: 1_890_000_000, realized: 1_450_000_000, color: "#10B981" },
  { sector: "Pemberdayaan UMKM", pagu: 1_512_000_000, realized: 800_000_000, color: "#8B5CF6" },
  { sector: "Bantuan Sosial", pagu: 1_008_000_000, realized: 850_000_000, color: "#0EA5E9" },
  { sector: "Infrastruktur Umum", pagu: 504_000_000, realized: 159_400_000, color: "#F43F5E" },
];

const LEGACY_REGIONS: Region[] = [
  {
    id: "tanjung-barat",
    name: "Tanjung Barat",
    fullName: "Kelurahan Tanjung Barat, Kecamatan Jagakarsa",
    level: "Kelurahan",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    population: 38_420,
    budgetYear: 2026,
    totalBudget: 4_850_000_000,
    absorbed: 3_802_400_000,
    accountabilityScore: 92,
    coordinates: { lat: -6.2599, lng: 106.829 },
    zoom: 15,
    headline: "Anggaran kelurahan yang berpihak pada permukiman padat",
    description:
      "Dari revitalisasi jalan lingkungan hingga posyandu, warga Tanjung Barat aktif mengawal setiap tahap pembangunan di lingkungannya.",
    sectors: tanjungBaratSectors,
    cashflow: buildCashflow(4_850_000_000, 3_802_400_000),
  },
  {
    id: "sukamaju",
    name: "Sukamaju",
    fullName: "Desa Sukamaju, Kecamatan Tapos",
    level: "Desa",
    city: "Kota Depok",
    province: "Jawa Barat",
    population: 14_280,
    budgetYear: 2026,
    totalBudget: 1_950_000_000,
    absorbed: 1_257_750_000,
    accountabilityScore: 81,
    coordinates: { lat: -6.402, lng: 106.892 },
    zoom: 14,
    headline: "Dana desa untuk konektivitas dan layanan dasar",
    description:
      "Desa Sukamaju memprioritaskan jembatan penghubung dusun, rehabilitasi sekolah, dan penerangan jalan untuk menekan kesenjangan antarwilayah.",
    sectors: sukamajuSectors,
    cashflow: buildCashflow(1_950_000_000, 1_257_750_000),
  },
  {
    id: "tembalang",
    name: "Tembalang",
    fullName: "Kecamatan Tembalang, Kota Semarang",
    level: "Kecamatan",
    city: "Semarang",
    province: "Jawa Tengah",
    population: 189_650,
    budgetYear: 2026,
    totalBudget: 12_600_000_000,
    absorbed: 9_059_400_000,
    accountabilityScore: 88,
    coordinates: { lat: -7.06, lng: 110.438 },
    zoom: 13,
    headline: "Kawasan pendidikan dengan infrastruktur yang terus ditata",
    description:
      "Peningkatan jalan penghubung, revitalisasi pasar rakyat, dan renovasi puskesmas menjadi prioritas utama Kecamatan Tembalang tahun ini.",
    sectors: tembalangSectors,
    cashflow: buildCashflow(12_600_000_000, 9_059_400_000),
  },
];

/**
 * Tiga wilayah pilot aktif.
 *
 * `region_id` sengaja dipisahkan dari `apbdEntityId`: Cibinong dan TB
 * Simatupang memakai APBD entitas induk, bukan anggaran wilayahnya sendiri.
 */
const PILOT_REGIONS: Region[] = [
  {
    id: "kota-depok",
    name: "Kota Depok",
    fullName: "Kota Depok, Jawa Barat",
    level: "Kota",
    city: "Depok",
    province: "Jawa Barat",
    population: 14_280,
    populationScope: "Kelurahan Sukamaju (demo)",
    budgetYear: 2026,
    totalBudget: 1_950_000_000,
    absorbed: 1_257_750_000,
    accountabilityScore: 81,
    coordinates: { lat: -6.402, lng: 106.892 },
    zoom: 12,
    headline: "Dana desa untuk konektivitas dan layanan dasar",
    description:
      "Cakupan demo Kota Depok memakai data Kelurahan Sukamaju, Kecamatan Tapos. Angka ini bukan APBD Kota Depok secara utuh dan tidak boleh dibaca sebagai temuan resmi.",
    sectors: sukamajuSectors,
    cashflow: buildCashflow(1_950_000_000, 1_257_750_000),
    dataSource: "demonstration",
    apbdEntityId: "kota-depok",
    budgetScope: "direct",
    budgetAvailable: true,
    coverageNote:
      "Anggaran demo mencakup Kelurahan Sukamaju, bukan seluruh Kota Depok. APBD resmi Kota Depok hanya ada di Monitor Fiskal.",
  },
  {
    id: "cibinong",
    name: "Cibinong",
    fullName: "Kecamatan Cibinong, Kabupaten Bogor",
    level: "Kecamatan",
    city: "Kabupaten Bogor",
    province: "Jawa Barat",
    population: 0,
    budgetYear: 2026,
    totalBudget: 0,
    absorbed: 0,
    accountabilityScore: 0,
    coordinates: { lat: -6.4819, lng: 106.854 },
    zoom: 13,
    headline: "APBD Kabupaten Bogor, bukan anggaran Cibinong",
    description:
      "Belum ada data proyek atau RAB khusus Cibinong. APBD yang tersedia adalah milik Kabupaten Bogor dan tidak dialokasikan ke kecamatan tanpa data pendukung.",
    sectors: [],
    cashflow: [],
    dataSource: "demonstration",
    apbdEntityId: "kabupaten-bogor",
    budgetScope: "parent_only",
    budgetAvailable: false,
    coverageNote:
      "APBD Kabupaten Bogor tidak boleh dibaca sebagai APBD Kecamatan Cibinong.",
  },
  {
    id: "tb-simatupang",
    name: "TB Simatupang",
    fullName: "Koridor TB Simatupang, Jakarta Selatan",
    level: "Koridor",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    population: 0,
    budgetYear: 2026,
    totalBudget: 0,
    absorbed: 0,
    accountabilityScore: 0,
    coordinates: { lat: -6.291, lng: 106.763 },
    zoom: 13,
    headline: "APBD DKI Jakarta, bukan anggaran koridor",
    description:
      "Belum ada data proyek atau RAB khusus koridor TB Simatupang. APBD yang tersedia adalah milik Provinsi DKI Jakarta, bukan anggaran koridor.",
    sectors: [],
    cashflow: [],
    dataSource: "demonstration",
    apbdEntityId: "provinsi-dki-jakarta",
    budgetScope: "parent_only",
    budgetAvailable: false,
    coverageNote:
      "APBD Provinsi DKI Jakarta tidak boleh dibaca sebagai anggaran khusus TB Simatupang.",
  },
];

export const ARCHIVED_REGIONS: Region[] = LEGACY_REGIONS.map((region) => ({
  ...region,
  archived: true,
  dataSource: region.dataSource ?? "demonstration",
  budgetAvailable: true,
  coverageNote:
    region.coverageNote ??
    "Wilayah arsip demo. Tidak muncul di pemilih wilayah aktif.",
}));

export const REGIONS: Region[] = PILOT_REGIONS;
export const ALL_REGIONS: Region[] = [...PILOT_REGIONS, ...ARCHIVED_REGIONS];

const PROJECTS_RAW: Project[] = [
  {
    id: "revitalisasi-jalan-h-saidi",
    name: "Revitalisasi Jalan Lingkungan H. Saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    status: "Terverifikasi",
    summary:
      "Peningkatan struktur jalan lingkungan sepanjang 860 meter dengan pengaspalan ulang, saluran samping, dan marka keselamatan.",
    description:
      "Jalan H. Saidi merupakan akses utama warga RT 04, RT 05, dan RW 07 menuju pasar dan sekolah. Sebelum pengerjaan, jalan rusak berat dengan genangan air saat hujan. Pekerjaan mencakup pengaspalan AC-WC, perbaikan saluran drainase, serta pemasangan rambu keselamatan. Hasil akhir telah diverifikasi 148 warga melalui laporan lapangan.",
    location: {
      address: "Jl. H. Saidi RT 04/RW 07",
      neighborhood: "RT 04 / RW 07",
      district: "Jagakarsa",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      coordinates: { lat: -6.25974, lng: 106.82903 },
    },
    budget: 1_250_000_000,
    realized: 1_218_575_000,
    fiscalYear: 2026,
    vendor: "PT Karya Beton Nusantara",
    contractNumber: "04/SPK/INFRA/II/2026",
    progress: 100,
    startDate: "2026-01-12",
    endDate: "2026-06-28",
    validationScore: 92,
    reportCount: 148,
    upvotes: 312,
    distribution: { sesuai: 127, terlambat: 14, kejanggalan: 7 },
    before: {
      src: img("photo-1541888946425-d81bb19240f5"),
      alt: "Kondisi jalan H. Saidi sebelum diperbaiki, tampak material dan jalan rusak",
      takenAt: "2025-11-18T08:24:00+07:00",
      coordinates: { lat: -6.2597, lng: 106.8289 },
    },
    after: {
      src: img("photo-1449824913935-59a10b8d2000"),
      alt: "Jalan H. Saidi setelah pengaspalan ulang dan penataan saluran",
      takenAt: "2026-07-02T09:12:00+07:00",
      coordinates: { lat: -6.25974, lng: 106.82903 },
    },
    milestones: [
      { label: "Perencanaan & musyawarah warga", date: "2026-01-12", status: "selesai", note: "Musyawarah RW 07 dihadiri 64 warga." },
      { label: "Tender & penetapan penyedia", date: "2026-02-03", status: "selesai", note: "Tiga penawaran dievaluasi." },
      { label: "Pencairan termin I", date: "2026-03-01", status: "selesai", note: "Termin 30% senilai Rp375.000.000." },
      { label: "Konstruksi & pengawasan", date: "2026-06-20", status: "selesai", note: "Uji mutu beton dan kepadatan aspal lolos." },
      { label: "Serah terima & validasi warga", date: "2026-07-08", status: "selesai", note: "Diverifikasi 148 warga setempat." },
    ],
    specs: [
      { label: "Volume jalan", value: "860 m × 6 m" },
      { label: "Tebal aspal", value: "AC-WC 5 cm" },
      { label: "Saluran samping", value: "U-Ditch 385 m" },
      { label: "Masa pemeliharaan", value: "180 hari" },
    ],
  },
  {
    id: "pembangunan-posyandu-melati",
    name: "Pembangunan Posyandu Melati Terpadu",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    status: "Terverifikasi",
    summary:
      "Posyandu dua lantai dengan ruang laktasi, ruang pemeriksaan balita, dan gudang obat untuk melayani 3 RW.",
    description:
      "Posyandu Melati sebelumnya menempati teras rumah kader dengan kapasitas terbatas. Bangunan baru seluas 120 m² dilengkapi ruang laktasi, ruang pemeriksaan, serta fasilitas ramah anak. Warga kini dapat mengakses layanan gizi dan imunisasi secara lebih layak dan terjadwal.",
    location: {
      address: "Jl. Melati No. 18, RT 02/RW 05",
      neighborhood: "RT 02 / RW 05",
      district: "Jagakarsa",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      coordinates: { lat: -6.26318, lng: 106.83398 },
    },
    budget: 485_000_000,
    realized: 485_000_000,
    fiscalYear: 2026,
    vendor: "CV Sehat Bersama",
    contractNumber: "07/SPK/KES/III/2026",
    progress: 100,
    startDate: "2026-02-10",
    endDate: "2026-07-22",
    validationScore: 95,
    reportCount: 96,
    upvotes: 241,
    distribution: { sesuai: 88, terlambat: 6, kejanggalan: 2 },
    before: {
      src: img("photo-1504307651254-35680f356dfd"),
      alt: "Lahan dan bangunan lama Posyandu Melati sebelum pembangunan",
      takenAt: "2026-01-28T10:05:00+07:00",
      coordinates: { lat: -6.2632, lng: 106.834 },
    },
    after: {
      src: img("photo-1519494026892-80bbd2d6fd0d"),
      alt: "Bangunan Posyandu Melati yang baru selesai dibangun",
      takenAt: "2026-08-02T11:30:00+07:00",
      coordinates: { lat: -6.26318, lng: 106.83398 },
    },
    milestones: [
      { label: "Perencanaan & musyawarah warga", date: "2026-01-20", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-02-05", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-03-12", status: "selesai" },
      { label: "Konstruksi & pengawasan", date: "2026-07-10", status: "selesai" },
      { label: "Serah terima & validasi warga", date: "2026-08-02", status: "selesai" },
    ],
    specs: [
      { label: "Luas bangunan", value: "120 m²" },
      { label: "Jumlah lantai", value: "2 lantai" },
      { label: "Kapasitas layanan", value: "3 RW / 480 balita" },
      { label: "Fasilitas", value: "Ruang laktasi & ramah anak" },
    ],
  },
  {
    id: "normalisasi-drainase-merpati",
    name: "Normalisasi Saluran Drainase Jalan Merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    status: "Perlu Audit",
    summary:
      "Normalisasi 620 meter saluran drainase untuk mengatasi genangan. Terdapat temuan warga terkait volume beton dan genangan yang masih berulang.",
    description:
      "Saluran drainase di Jalan Merpati mengalami pendangkalan dan penyempitan sehingga air meluap ke permukiman saat hujan deras. Proyek ini menargetkan normalisasi 620 meter saluran dengan beton K-350. Sejumlah warga melaporkan bahwa genangan masih terjadi dan mempertanyakan kesesuaian volume pekerjaan dengan RAB. Pemeriksaan lanjutan sedang dijadwalkan oleh inspektorat kelurahan.",
    location: {
      address: "Jl. Merpati RT 09/RW 03",
      neighborhood: "RT 09 / RW 03",
      district: "Jagakarsa",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      coordinates: { lat: -6.25589, lng: 106.82214 },
    },
    budget: 720_000_000,
    realized: 396_000_000,
    fiscalYear: 2026,
    vendor: "PT Tirta Bangun Jaya",
    contractNumber: "11/SPK/INFRA/V/2026",
    progress: 62,
    startDate: "2026-06-02",
    endDate: "2026-12-15",
    validationScore: 64,
    reportCount: 73,
    upvotes: 187,
    distribution: { sesuai: 34, terlambat: 19, kejanggalan: 20 },
    before: {
      src: img("photo-1590725140246-20acdee442be"),
      alt: "Saluran drainase Jalan Merpati sebelum normalisasi",
      takenAt: "2026-05-14T07:45:00+07:00",
      coordinates: { lat: -6.2559, lng: 106.8221 },
    },
    after: {
      src: img("photo-1541888946425-d81bb19240f5"),
      alt: "Pekerjaan normalisasi saluran drainase Jalan Merpati yang sedang berlangsung",
      takenAt: "2026-10-28T15:20:00+07:00",
      coordinates: { lat: -6.25589, lng: 106.82214 },
    },
    milestones: [
      { label: "Perencanaan & survei teknis", date: "2026-05-08", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-05-25", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-06-18", status: "selesai", note: "Termin 30% senilai Rp216.000.000." },
      { label: "Konstruksi & pengawasan", date: "2026-12-05", status: "aktif", note: "62% pekerjaan; menunggu pemeriksaan volume." },
      { label: "Serah terima & validasi warga", date: "2026-12-20", status: "menunggu" },
    ],
    specs: [
      { label: "Panjang saluran", value: "620 m" },
      { label: "Dimensi", value: "U-Ditch 60 × 60 cm" },
      { label: "Mutu beton", value: "K-350" },
      { label: "Target pengurangan genangan", value: "70%" },
    ],
  },
  {
    id: "jembatan-dusun-krajan",
    name: "Pembangunan Jembatan Penghubung Dusun Krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    status: "Dalam Pengerjaan",
    summary:
      "Jembatan beton 24 meter yang menghubungkan Dusun Krajan dengan akses utama desa dan sekolah.",
    description:
      "Selama bertahun-tahun warga Dusun Krajan harus memutar 3,2 kilometer saat musim hujan karena jembatan kayu tidak layak. Jembatan beton baru dengan lebar 4,5 meter akan memangkas waktu tempuh menuju puskesmas dan sekolah. Pekerjaan mencapai 68% dan ditargetkan rampung Desember 2026.",
    location: {
      address: "Dusun Krajan RT 01/RW 02",
      neighborhood: "Dusun Krajan",
      district: "Tapos",
      city: "Kota Depok",
      province: "Jawa Barat",
      coordinates: { lat: -6.40241, lng: 106.89172 },
    },
    budget: 950_000_000,
    realized: 646_000_000,
    fiscalYear: 2026,
    vendor: "CV Karya Mandiri Sejahtera",
    contractNumber: "02/SPK/DD/IV/2026",
    progress: 68,
    startDate: "2026-05-04",
    endDate: "2026-12-10",
    validationScore: 81,
    reportCount: 58,
    upvotes: 164,
    distribution: { sesuai: 44, terlambat: 9, kejanggalan: 5 },
    before: {
      src: "/projects/jembatan-krajan-before.webp",
      alt: "Jembatan bambu sederhana di atas sungai sebelum dibangun jembatan permanen",
      takenAt: "2026-04-10T09:20:00+07:00",
      coordinates: { lat: -6.4024, lng: 106.8917 },
      credit: "Foto ilustrasi: Faldi00 / Wikimedia Commons (CC BY-SA 4.0)",
    },
    after: {
      src: "/projects/jembatan-krajan-after.webp",
      alt: "Jembatan rangka baja yang menghubungkan dua sisi sungai setelah pembangunan",
      takenAt: "2026-10-19T14:10:00+07:00",
      coordinates: { lat: -6.40241, lng: 106.89172 },
      credit: "Foto ilustrasi: Kukar51sedulang / Wikimedia Commons (CC0)",
    },
    milestones: [
      { label: "Perencanaan & musyawarah dusun", date: "2026-03-15", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-04-20", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-05-12", status: "selesai" },
      { label: "Konstruksi & pengawasan", date: "2026-11-25", status: "aktif", note: "Pemasangan balok dan lantai jembatan." },
      { label: "Serah terima & validasi warga", date: "2026-12-15", status: "menunggu" },
    ],
    specs: [
      { label: "Panjang jembatan", value: "24 m" },
      { label: "Lebar", value: "4,5 m" },
      { label: "Struktur", value: "Beton bertulang K-350" },
      { label: "Manfaat", value: "Akses 2 dusun / ±1.800 warga" },
    ],
  },
  {
    id: "rehabilitasi-sdn-sukamaju-02",
    name: "Rehabilitasi 3 Ruang Kelas SDN Sukamaju 02",
    regionId: "kota-depok",
    category: "Pendidikan",
    status: "Terverifikasi",
    summary:
      "Perbaikan struktur, atap, dan furnitur tiga ruang kelas yang sebelumnya rusak ringan akibat bocor.",
    description:
      "Tiga ruang kelas SDN Sukamaju 02 mengalami kebocoran atap dan plafon lapuk sehingga mengganggu kegiatan belajar. Rehabilitasi mencakup perbaikan struktur atap, pengecatan ulang, penggantian kusen, dan pengadaan furnitur kelas. Kegiatan belajar kembali berjalan normal sejak awal tahun ajaran 2026/2027.",
    location: {
      address: "Jl. Pendidikan No. 7, Dusun Cikaret",
      neighborhood: "Dusun Cikaret",
      district: "Tapos",
      city: "Kota Depok",
      province: "Jawa Barat",
      coordinates: { lat: -6.39622, lng: 106.88851 },
    },
    budget: 610_000_000,
    realized: 610_000_000,
    fiscalYear: 2026,
    vendor: "CV Cendekia Bangun",
    contractNumber: "05/SPK/DD/II/2026",
    progress: 100,
    startDate: "2026-02-17",
    endDate: "2026-08-14",
    validationScore: 93,
    reportCount: 84,
    upvotes: 208,
    distribution: { sesuai: 77, terlambat: 5, kejanggalan: 2 },
    before: {
      src: "/projects/sdn-sukamaju-before.webp",
      alt: "Ruang kelas dengan plafon dan dinding rusak sebelum rehabilitasi",
      takenAt: "2026-01-22T08:30:00+07:00",
      coordinates: { lat: -6.3962, lng: 106.8885 },
      credit: "Foto ilustrasi: Forestriqiraniwd / Wikimedia Commons (CC BY-SA 4.0)",
    },
    after: {
      src: "/projects/sdn-sukamaju-after.webp",
      alt: "Ruang kelas bersih dengan meja dan kursi tertata setelah rehabilitasi",
      takenAt: "2026-08-20T09:40:00+07:00",
      coordinates: { lat: -6.39622, lng: 106.88851 },
      credit: "Foto ilustrasi: Unsplash (Lisensi Unsplash)",
    },
    milestones: [
      { label: "Perencanaan & verifikasi sekolah", date: "2026-01-30", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-02-10", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-03-05", status: "selesai" },
      { label: "Konstruksi & pengawasan", date: "2026-08-01", status: "selesai" },
      { label: "Serah terima & validasi warga", date: "2026-08-20", status: "selesai" },
    ],
    specs: [
      { label: "Jumlah ruang kelas", value: "3 ruang" },
      { label: "Luas perbaikan", value: "285 m²" },
      { label: "Furnitur", value: "72 set meja-kursi" },
      { label: "Penerima manfaat", value: "312 siswa" },
    ],
  },
  {
    id: "pju-surya-sukamaju",
    name: "Pengadaan Penerangan Jalan Umum Tenaga Surya",
    regionId: "kota-depok",
    category: "Infrastruktur Umum",
    status: "Perlu Audit",
    summary:
      "Pemasangan 15 titik lampu jalan tenaga surya. Warga melaporkan beberapa titik belum menyala dan harga satuan jauh di atas acuan.",
    description:
      "Program penerangan jalan umum tenaga surya menyasar ruas jalan desa yang gelap dan rawan kecelakaan. Dari 15 titik yang direncanakan, 8 titik telah terpasang namun 4 di antaranya dilaporkan tidak menyala. Warga juga mempertanyakan harga satuan lampu yang 40% lebih tinggi dari harga acuan regional. Evaluasi penyedia sedang berlangsung.",
    location: {
      address: "Jl. Raya Sukamaju, Dusun Pasir",
      neighborhood: "Dusun Pasir",
      district: "Tapos",
      city: "Kota Depok",
      province: "Jawa Barat",
      coordinates: { lat: -6.40886, lng: 106.89463 },
    },
    budget: 380_000_000,
    realized: 186_000_000,
    fiscalYear: 2026,
    vendor: "PT Cahaya Mandiri Energi",
    contractNumber: "09/SPK/DD/VII/2026",
    progress: 40,
    startDate: "2026-07-06",
    endDate: "2026-11-30",
    validationScore: 59,
    reportCount: 41,
    upvotes: 132,
    distribution: { sesuai: 15, terlambat: 11, kejanggalan: 15 },
    before: {
      src: "/projects/pju-sukamaju-before.webp",
      alt: "Jalan desa yang gelap tanpa penerangan pada malam hari",
      takenAt: "2026-06-18T19:05:00+07:00",
      coordinates: { lat: -6.4089, lng: 106.8946 },
      credit: "Foto ilustrasi: Wiki Farazi / Wikimedia Commons (CC0)",
    },
    after: {
      src: "/projects/pju-sukamaju-after.webp",
      alt: "Jalan desa yang diterangi lampu penerangan jalan tenaga surya pada malam hari",
      takenAt: "2026-10-22T19:40:00+07:00",
      coordinates: { lat: -6.40886, lng: 106.89463 },
      credit: "Foto ilustrasi: SATELIT BM9 / Wikimedia Commons (CC BY-SA 4.0)",
    },
    milestones: [
      { label: "Perencanaan & pendataan titik", date: "2026-05-28", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-06-24", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-07-18", status: "selesai", note: "Termin 50% senilai Rp190.000.000." },
      { label: "Pemasangan & commissioning", date: "2026-11-15", status: "aktif", note: "8 dari 15 titik terpasang." },
      { label: "Serah terima & validasi warga", date: "2026-12-05", status: "menunggu" },
    ],
    specs: [
      { label: "Jumlah titik", value: "15 unit" },
      { label: "Daya lampu", value: "LED 80 W" },
      { label: "Tinggi tiang", value: "7 m" },
      { label: "Sumber energi", value: "Panel surya 150 Wp" },
    ],
  },
  {
    id: "jalan-tembalang-rowosari",
    name: "Peningkatan Jalan Tembalang–Rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    status: "Dalam Pengerjaan",
    summary:
      "Peningkatan struktur jalan sepanjang 800 meter beserta drainase dan marka untuk memperlancar akses warga dan angkutan umum.",
    description:
      "Ruas Tembalang–Rowosari merupakan jalur penghubung permukiman padat dan kawasan pendidikan. Pekerjaan meliputi peningkatan struktur perkerasan, perbaikan saluran drainase, serta pemasangan marka dan rambu. Progres fisik telah mencapai 82% dan dijadwalkan selesai pada akhir Desember 2026.",
    location: {
      address: "Jl. Tembalang–Rowosari KM 3,5",
      neighborhood: "Kelurahan Rowosari",
      district: "Tembalang",
      city: "Semarang",
      province: "Jawa Tengah",
      coordinates: { lat: -7.05726, lng: 110.43816 },
    },
    budget: 3_400_000_000,
    realized: 2_788_000_000,
    fiscalYear: 2026,
    vendor: "PT Graha Marga Utama",
    contractNumber: "15/SPK/DBM/IV/2026",
    progress: 82,
    startDate: "2026-04-06",
    endDate: "2026-12-20",
    validationScore: 86,
    reportCount: 112,
    upvotes: 276,
    distribution: { sesuai: 89, terlambat: 15, kejanggalan: 8 },
    before: {
      src: img("photo-1590725140246-20acdee442be"),
      alt: "Kondisi Jalan Tembalang–Rowosari sebelum peningkatan",
      takenAt: "2026-03-12T08:10:00+07:00",
      coordinates: { lat: -7.0573, lng: 110.4382 },
    },
    after: {
      src: img("photo-1449824913935-59a10b8d2000"),
      alt: "Jalan Tembalang–Rowosari setelah pekerjaan peningkatan",
      takenAt: "2026-11-05T16:30:00+07:00",
      coordinates: { lat: -7.05726, lng: 110.43816 },
    },
    milestones: [
      { label: "Perencanaan & survei lalu lintas", date: "2026-03-02", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-03-28", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-04-22", status: "selesai" },
      { label: "Konstruksi & pengawasan", date: "2026-12-10", status: "aktif", note: "Pengaspalan tahap akhir sisi timur." },
      { label: "Serah terima & validasi warga", date: "2026-12-22", status: "menunggu" },
    ],
    specs: [
      { label: "Panjang jalan", value: "800 m" },
      { label: "Lebar jalan", value: "7 m" },
      { label: "Tebal perkerasan", value: "AC-WC 6 cm" },
      { label: "Drainase", value: "1.000 m" },
    ],
  },
  {
    id: "revitalisasi-pasar-bulusan",
    name: "Revitalisasi Pasar Rakyat Bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    status: "Dalam Pengerjaan",
    summary:
      "Revitalisasi pasar rakyat dua lantai dengan 48 kios, area pedagang kaki lima, dan fasilitas sanitasi layak.",
    description:
      "Pasar Bulusan melayani kebutuhan harian warga Tembalang dan sekitarnya. Revitalisasi ini menata kios, menyediakan area kuliner yang lebih higienis, serta memperbaiki akses dan sanitasi. Sebagian pedagang direlokasi sementara ke pasar penampungan yang disiapkan pemerintah kecamatan.",
    location: {
      address: "Jl. Bulusan Raya No. 2",
      neighborhood: "Kelurahan Bulusan",
      district: "Tembalang",
      city: "Semarang",
      province: "Jawa Tengah",
      coordinates: { lat: -7.07031, lng: 110.43124 },
    },
    budget: 2_100_000_000,
    realized: 630_000_000,
    fiscalYear: 2026,
    vendor: "PT Bhumi Karya Persada",
    contractNumber: "21/SPK/UMKM/VI/2026",
    progress: 30,
    startDate: "2026-06-15",
    endDate: "2027-03-31",
    validationScore: 74,
    reportCount: 67,
    upvotes: 149,
    distribution: { sesuai: 45, terlambat: 14, kejanggalan: 8 },
    before: {
      src: img("photo-1541888946425-d81bb19240f5"),
      alt: "Pasar Rakyat Bulusan sebelum revitalisasi",
      takenAt: "2026-05-20T07:25:00+07:00",
      coordinates: { lat: -7.0703, lng: 110.4312 },
    },
    after: {
      src: img("photo-1488459716781-31db52582fe9"),
      alt: "Area pasar rakyat dan lapak pedagang setelah penataan",
      takenAt: "2026-10-30T08:50:00+07:00",
      coordinates: { lat: -7.07031, lng: 110.43124 },
    },
    milestones: [
      { label: "Perencanaan & sosialisasi pedagang", date: "2026-05-10", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-06-02", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-07-01", status: "selesai" },
      { label: "Konstruksi tahap I", date: "2027-01-20", status: "aktif", note: "Struktur utama lantai dua." },
      { label: "Serah terima & validasi warga", date: "2027-04-10", status: "menunggu" },
    ],
    specs: [
      { label: "Luas lahan", value: "2.450 m²" },
      { label: "Jumlah kios", value: "48 unit" },
      { label: "Jumlah pedagang", value: "126 pedagang" },
      { label: "Fasilitas", value: "Sanitasi, parkir, area kuliner" },
    ],
  },
  {
    id: "renovasi-puskesmas-tembalang",
    name: "Renovasi Puskesmas Tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    status: "Terverifikasi",
    summary:
      "Renovasi ruang layanan, rawat inap, dan instalasi medis untuk meningkatkan kapasitas layanan hingga 40%.",
    description:
      "Puskesmas Tembalang melayani lebih dari 1.200 kunjungan per bulan dengan ruang tunggu yang sempit. Renovasi mencakup penataan alur pasien, penambahan ruang rawat inap, perbaikan atap, serta instalasi gas oksigen dan kelistrikan cadangan. Kapasitas layanan meningkat dan antrean pasien lebih tertata.",
    location: {
      address: "Jl. Puskesmas I, Bulusan",
      neighborhood: "Kelurahan Bulusan",
      district: "Tembalang",
      city: "Semarang",
      province: "Jawa Tengah",
      coordinates: { lat: -7.05679, lng: 110.43742 },
    },
    budget: 1_750_000_000,
    realized: 1_750_000_000,
    fiscalYear: 2026,
    vendor: "CV Medika Sarana",
    contractNumber: "12/SPK/KES/I/2026",
    progress: 100,
    startDate: "2026-01-19",
    endDate: "2026-09-18",
    validationScore: 91,
    reportCount: 103,
    upvotes: 259,
    distribution: { sesuai: 92, terlambat: 8, kejanggalan: 3 },
    before: {
      src: img("photo-1503387762-592deb58ef4e"),
      alt: "Gedung Puskesmas Tembalang sebelum renovasi",
      takenAt: "2026-01-05T10:00:00+07:00",
      coordinates: { lat: -7.0568, lng: 110.4374 },
    },
    after: {
      src: img("photo-1576091160399-112ba8d25d1d"),
      alt: "Ruang layanan Puskesmas Tembalang setelah renovasi",
      takenAt: "2026-09-25T09:15:00+07:00",
      coordinates: { lat: -7.05679, lng: 110.43742 },
    },
    milestones: [
      { label: "Perencanaan & audit fasilitas", date: "2026-01-10", status: "selesai" },
      { label: "Tender & penetapan penyedia", date: "2026-01-28", status: "selesai" },
      { label: "Pencairan termin I", date: "2026-02-18", status: "selesai" },
      { label: "Konstruksi & pengawasan", date: "2026-09-05", status: "selesai" },
      { label: "Serah terima & validasi warga", date: "2026-09-25", status: "selesai" },
    ],
    specs: [
      { label: "Luas renovasi", value: "980 m²" },
      { label: "Tempat tidur baru", value: "24 unit" },
      { label: "Kapasitas layanan", value: "+40% kunjungan" },
      { label: "Fasilitas", value: "Ruang isolasi & genset" },
    ],
  },
];

const ACTIVE_REGION_IDS = new Set(REGIONS.map((region) => region.id));

/**
 * Proyek lama tetap tersimpan, tetapi tidak masuk hitungan aktif.
 * Jangan memindahkannya ke wilayah pilot hanya agar terlihat terisi.
 */
export const ARCHIVED_PROJECTS: Project[] = PROJECTS_RAW.filter(
  (project) => !ACTIVE_REGION_IDS.has(project.regionId),
).map((project) => ({
  ...project,
  archived: true,
  dataSource: project.dataSource ?? "demonstration",
  evidenceSource: project.evidenceSource ?? "demonstration",
}));

export const PROJECTS: Project[] = PROJECTS_RAW.filter((project) =>
  ACTIVE_REGION_IDS.has(project.regionId),
).map((project) => ({
  ...project,
  dataSource: project.dataSource ?? "demonstration",
  evidenceSource: project.evidenceSource ?? "demonstration",
}));

const ALL_PROJECTS = [...PROJECTS, ...ARCHIVED_PROJECTS];

export const BUDGET_ITEMS_RAW: BudgetItem[] = [
  {
    id: "rab-01",
    projectId: "revitalisasi-jalan-h-saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    item: "Hotmix AC-WC tebal 5 cm",
    quantity: 1_860,
    unit: "m²",
    unitPrice: 412_000,
    total: 766_320_000,
    vendor: "PT Karya Beton Nusantara",
    fairness: "Normal",
    benchmarkUnitPrice: 395_000,
    note: "Harga satuan berada dalam rentang kewajaran regional (±5%).",
  },
  {
    id: "rab-02",
    projectId: "revitalisasi-jalan-h-saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    item: "Lapis pondasi agregat kelas A",
    quantity: 1_860,
    unit: "m²",
    unitPrice: 168_000,
    total: 312_480_000,
    vendor: "PT Karya Beton Nusantara",
    fairness: "Normal",
    benchmarkUnitPrice: 160_000,
  },
  {
    id: "rab-03",
    projectId: "revitalisasi-jalan-h-saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    item: "Saluran samping U-Ditch 40 × 40 cm",
    quantity: 385,
    unit: "m",
    unitPrice: 315_000,
    total: 121_275_000,
    vendor: "PT Karya Beton Nusantara",
    fairness: "Normal",
    benchmarkUnitPrice: 300_000,
  },
  {
    id: "rab-04",
    projectId: "revitalisasi-jalan-h-saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    item: "Marka jalan & rambu keselamatan",
    quantity: 1,
    unit: "paket",
    unitPrice: 18_500_000,
    total: 18_500_000,
    vendor: "PT Karya Beton Nusantara",
    fairness: "Normal",
    benchmarkUnitPrice: 18_000_000,
  },
  {
    id: "rab-05",
    projectId: "revitalisasi-jalan-h-saidi",
    regionId: "tanjung-barat",
    category: "Infrastruktur Jalan",
    item: "Pengawasan teknis & dokumentasi",
    quantity: 1,
    unit: "paket",
    unitPrice: 31_425_000,
    total: 31_425_000,
    vendor: "PT Karya Beton Nusantara",
    fairness: "Normal",
    benchmarkUnitPrice: 31_000_000,
  },
  {
    id: "rab-06",
    projectId: "pembangunan-posyandu-melati",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    item: "Pekerjaan struktur & pondasi",
    quantity: 1,
    unit: "paket",
    unitPrice: 168_000_000,
    total: 168_000_000,
    vendor: "CV Sehat Bersama",
    fairness: "Normal",
    benchmarkUnitPrice: 162_000_000,
  },
  {
    id: "rab-07",
    projectId: "pembangunan-posyandu-melati",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    item: "Dinding, atap, dan plafon bangunan",
    quantity: 120,
    unit: "m²",
    unitPrice: 1_450_000,
    total: 174_000_000,
    vendor: "CV Sehat Bersama",
    fairness: "Normal",
    benchmarkUnitPrice: 1_390_000,
  },
  {
    id: "rab-08",
    projectId: "pembangunan-posyandu-melati",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    item: "Instalasi listrik & air bersih",
    quantity: 1,
    unit: "paket",
    unitPrice: 48_500_000,
    total: 48_500_000,
    vendor: "CV Sehat Bersama",
    fairness: "Normal",
    benchmarkUnitPrice: 46_000_000,
  },
  {
    id: "rab-09",
    projectId: "pembangunan-posyandu-melati",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    item: "Furnitur posyandu & alat antropometri",
    quantity: 1,
    unit: "paket",
    unitPrice: 62_000_000,
    total: 62_000_000,
    vendor: "CV Sehat Bersama",
    fairness: "Normal",
    benchmarkUnitPrice: 58_000_000,
  },
  {
    id: "rab-10",
    projectId: "pembangunan-posyandu-melati",
    regionId: "tanjung-barat",
    category: "Kesehatan",
    item: "Pengawasan & perizinan bangunan",
    quantity: 1,
    unit: "paket",
    unitPrice: 32_500_000,
    total: 32_500_000,
    vendor: "CV Sehat Bersama",
    fairness: "Normal",
    benchmarkUnitPrice: 31_000_000,
  },
  {
    id: "rab-11",
    projectId: "normalisasi-drainase-merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    item: "Galian & pembersihan saluran",
    quantity: 620,
    unit: "m³",
    unitPrice: 95_000,
    total: 58_900_000,
    vendor: "PT Tirta Bangun Jaya",
    fairness: "Normal",
    benchmarkUnitPrice: 90_000,
  },
  {
    id: "rab-12",
    projectId: "normalisasi-drainase-merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    item: "Beton ready mix K-350",
    quantity: 240,
    unit: "m³",
    unitPrice: 1_450_000,
    total: 348_000_000,
    vendor: "PT Tirta Bangun Jaya",
    fairness: "Perlu Tinjauan",
    benchmarkUnitPrice: 1_150_000,
    note: "Harga satuan 26% di atas harga acuan regional. Perlu klarifikasi spesifikasi dan jarak suplai.",
  },
  {
    id: "rab-13",
    projectId: "normalisasi-drainase-merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    item: "Bekisting & besi tulangan",
    quantity: 1,
    unit: "paket",
    unitPrice: 128_000_000,
    total: 128_000_000,
    vendor: "PT Tirta Bangun Jaya",
    fairness: "Normal",
    benchmarkUnitPrice: 124_000_000,
  },
  {
    id: "rab-14",
    projectId: "normalisasi-drainase-merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    item: "U-Ditch tutup beton 60 × 60 cm",
    quantity: 210,
    unit: "unit",
    unitPrice: 620_000,
    total: 130_200_000,
    vendor: "PT Tirta Bangun Jaya",
    fairness: "Normal",
    benchmarkUnitPrice: 590_000,
  },
  {
    id: "rab-15",
    projectId: "normalisasi-drainase-merpati",
    regionId: "tanjung-barat",
    category: "Infrastruktur Umum",
    item: "Mobilisasi, pembersihan akhir & pengawasan",
    quantity: 1,
    unit: "paket",
    unitPrice: 54_900_000,
    total: 54_900_000,
    vendor: "PT Tirta Bangun Jaya",
    fairness: "Normal",
    benchmarkUnitPrice: 52_000_000,
  },
  {
    id: "rab-16",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Pondasi bore pile Ø40 cm",
    quantity: 8,
    unit: "titik",
    unitPrice: 42_500_000,
    total: 340_000_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 41_000_000,
  },
  {
    id: "rab-17",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Struktur balok & pelat beton K-350",
    quantity: 95,
    unit: "m³",
    unitPrice: 1_380_000,
    total: 131_100_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 1_320_000,
  },
  {
    id: "rab-18",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Railing & lantai jembatan",
    quantity: 1,
    unit: "paket",
    unitPrice: 268_000_000,
    total: 268_000_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 255_000_000,
  },
  {
    id: "rab-19",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Oprit & jalan pendekat",
    quantity: 1,
    unit: "paket",
    unitPrice: 154_000_000,
    total: 154_000_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 150_000_000,
  },
  {
    id: "rab-20",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Pengujian mutu & pengawasan teknis",
    quantity: 1,
    unit: "paket",
    unitPrice: 46_900_000,
    total: 46_900_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 44_000_000,
  },
  {
    id: "rab-21",
    projectId: "jembatan-dusun-krajan",
    regionId: "kota-depok",
    category: "Infrastruktur Jalan",
    item: "Pengamanan lalu lintas & K3",
    quantity: 1,
    unit: "paket",
    unitPrice: 10_000_000,
    total: 10_000_000,
    vendor: "CV Karya Mandiri Sejahtera",
    fairness: "Normal",
    benchmarkUnitPrice: 9_500_000,
  },
  {
    id: "rab-22",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Bongkar partisi & perbaikan struktur",
    quantity: 1,
    unit: "paket",
    unitPrice: 96_000_000,
    total: 96_000_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 92_000_000,
  },
  {
    id: "rab-23",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Plesteran, pengecatan & plafon",
    quantity: 285,
    unit: "m²",
    unitPrice: 780_000,
    total: 222_300_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 750_000,
  },
  {
    id: "rab-24",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Kusen, pintu & jendela",
    quantity: 12,
    unit: "unit",
    unitPrice: 8_750_000,
    total: 105_000_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 8_400_000,
  },
  {
    id: "rab-25",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Instalasi listrik & pencahayaan",
    quantity: 1,
    unit: "paket",
    unitPrice: 64_500_000,
    total: 64_500_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 62_000_000,
  },
  {
    id: "rab-26",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Furnitur kelas & papan tulis",
    quantity: 3,
    unit: "ruang",
    unitPrice: 28_500_000,
    total: 85_500_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 27_000_000,
  },
  {
    id: "rab-27",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    regionId: "kota-depok",
    category: "Pendidikan",
    item: "Pengawasan & dokumentasi akhir",
    quantity: 1,
    unit: "paket",
    unitPrice: 36_700_000,
    total: 36_700_000,
    vendor: "CV Cendekia Bangun",
    fairness: "Normal",
    benchmarkUnitPrice: 35_000_000,
  },
  {
    id: "rab-28",
    projectId: "pju-surya-sukamaju",
    regionId: "kota-depok",
    category: "Infrastruktur Umum",
    item: "Lampu PJU tenaga surya 80 W",
    quantity: 15,
    unit: "unit",
    unitPrice: 16_800_000,
    total: 252_000_000,
    vendor: "PT Cahaya Mandiri Energi",
    fairness: "Perlu Tinjauan",
    benchmarkUnitPrice: 12_000_000,
    note: "Harga satuan 40% di atas harga acuan. Warga meminta uji spesifikasi panel dan baterai.",
  },
  {
    id: "rab-29",
    projectId: "pju-surya-sukamaju",
    regionId: "kota-depok",
    category: "Infrastruktur Umum",
    item: "Tiang galvanis 7 m",
    quantity: 15,
    unit: "unit",
    unitPrice: 5_200_000,
    total: 78_000_000,
    vendor: "PT Cahaya Mandiri Energi",
    fairness: "Normal",
    benchmarkUnitPrice: 4_950_000,
  },
  {
    id: "rab-30",
    projectId: "pju-surya-sukamaju",
    regionId: "kota-depok",
    category: "Infrastruktur Umum",
    item: "Instalasi & commissioning",
    quantity: 15,
    unit: "titik",
    unitPrice: 2_100_000,
    total: 31_500_000,
    vendor: "PT Cahaya Mandiri Energi",
    fairness: "Normal",
    benchmarkUnitPrice: 2_000_000,
  },
  {
    id: "rab-31",
    projectId: "pju-surya-sukamaju",
    regionId: "kota-depok",
    category: "Infrastruktur Umum",
    item: "Pengawasan & garansi pemeliharaan",
    quantity: 1,
    unit: "paket",
    unitPrice: 18_500_000,
    total: 18_500_000,
    vendor: "PT Cahaya Mandiri Energi",
    fairness: "Normal",
    benchmarkUnitPrice: 17_500_000,
  },
  {
    id: "rab-32",
    projectId: "jalan-tembalang-rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    item: "Hotmix AC-WC tebal 6 cm",
    quantity: 5_600,
    unit: "m²",
    unitPrice: 395_000,
    total: 2_212_000_000,
    vendor: "PT Graha Marga Utama",
    fairness: "Normal",
    benchmarkUnitPrice: 390_000,
  },
  {
    id: "rab-33",
    projectId: "jalan-tembalang-rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    item: "Lapis pondasi agregat kelas A",
    quantity: 5_600,
    unit: "m²",
    unitPrice: 155_000,
    total: 868_000_000,
    vendor: "PT Graha Marga Utama",
    fairness: "Normal",
    benchmarkUnitPrice: 150_000,
  },
  {
    id: "rab-34",
    projectId: "jalan-tembalang-rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    item: "Drainase U-Ditch 60 × 60 cm",
    quantity: 1_000,
    unit: "m",
    unitPrice: 280_000,
    total: 280_000_000,
    vendor: "PT Graha Marga Utama",
    fairness: "Normal",
    benchmarkUnitPrice: 275_000,
  },
  {
    id: "rab-35",
    projectId: "jalan-tembalang-rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    item: "Marka jalan & rambu lalu lintas",
    quantity: 1,
    unit: "paket",
    unitPrice: 18_000_000,
    total: 18_000_000,
    vendor: "PT Graha Marga Utama",
    fairness: "Normal",
    benchmarkUnitPrice: 17_000_000,
  },
  {
    id: "rab-36",
    projectId: "jalan-tembalang-rowosari",
    regionId: "tembalang",
    category: "Infrastruktur Jalan",
    item: "Pengawasan teknis & dokumentasi",
    quantity: 1,
    unit: "paket",
    unitPrice: 22_000_000,
    total: 22_000_000,
    vendor: "PT Graha Marga Utama",
    fairness: "Normal",
    benchmarkUnitPrice: 21_500_000,
  },
  {
    id: "rab-37",
    projectId: "revitalisasi-pasar-bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    item: "Struktur utama pasar 2 lantai",
    quantity: 1,
    unit: "paket",
    unitPrice: 1_180_000_000,
    total: 1_180_000_000,
    vendor: "PT Bhumi Karya Persada",
    fairness: "Normal",
    benchmarkUnitPrice: 1_140_000_000,
  },
  {
    id: "rab-38",
    projectId: "revitalisasi-pasar-bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    item: "Atap baja ringan & kanopi",
    quantity: 1_450,
    unit: "m²",
    unitPrice: 385_000,
    total: 558_250_000,
    vendor: "PT Bhumi Karya Persada",
    fairness: "Normal",
    benchmarkUnitPrice: 370_000,
  },
  {
    id: "rab-39",
    projectId: "revitalisasi-pasar-bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    item: "Kios & meja dagang",
    quantity: 48,
    unit: "unit",
    unitPrice: 4_850_000,
    total: 232_800_000,
    vendor: "PT Bhumi Karya Persada",
    fairness: "Normal",
    benchmarkUnitPrice: 4_600_000,
  },
  {
    id: "rab-40",
    projectId: "revitalisasi-pasar-bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    item: "Instalasi listrik, air & sanitasi",
    quantity: 1,
    unit: "paket",
    unitPrice: 96_000_000,
    total: 96_000_000,
    vendor: "PT Bhumi Karya Persada",
    fairness: "Normal",
    benchmarkUnitPrice: 92_000_000,
  },
  {
    id: "rab-41",
    projectId: "revitalisasi-pasar-bulusan",
    regionId: "tembalang",
    category: "Pemberdayaan UMKM",
    item: "Pengawasan & manajemen konstruksi",
    quantity: 1,
    unit: "paket",
    unitPrice: 32_950_000,
    total: 32_950_000,
    vendor: "PT Bhumi Karya Persada",
    fairness: "Normal",
    benchmarkUnitPrice: 31_500_000,
  },
  {
    id: "rab-42",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Renovasi ruang layanan & rawat inap",
    quantity: 1,
    unit: "paket",
    unitPrice: 780_000_000,
    total: 780_000_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 760_000_000,
  },
  {
    id: "rab-43",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Instalasi medis & gas oksigen",
    quantity: 1,
    unit: "paket",
    unitPrice: 265_000_000,
    total: 265_000_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 258_000_000,
  },
  {
    id: "rab-44",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Tempat tidur pasien",
    quantity: 24,
    unit: "unit",
    unitPrice: 8_500_000,
    total: 204_000_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 8_000_000,
  },
  {
    id: "rab-45",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Perbaikan atap & waterproofing",
    quantity: 980,
    unit: "m²",
    unitPrice: 315_000,
    total: 308_700_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 300_000,
  },
  {
    id: "rab-46",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Sistem kelistrikan & genset cadangan",
    quantity: 1,
    unit: "paket",
    unitPrice: 142_300_000,
    total: 142_300_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 138_000_000,
  },
  {
    id: "rab-47",
    projectId: "renovasi-puskesmas-tembalang",
    regionId: "tembalang",
    category: "Kesehatan",
    item: "Pengawasan & commissioning",
    quantity: 1,
    unit: "paket",
    unitPrice: 50_000_000,
    total: 50_000_000,
    vendor: "CV Medika Sarana",
    fairness: "Normal",
    benchmarkUnitPrice: 48_000_000,
  },
];

export const ARCHIVED_BUDGET_ITEMS: BudgetItem[] = BUDGET_ITEMS_RAW.filter(
  (item) => !ACTIVE_REGION_IDS.has(item.regionId),
).map((item) => ({
  ...item,
  archived: true,
  dataSource: item.dataSource ?? "demonstration",
}));

export const BUDGET_ITEMS: BudgetItem[] = BUDGET_ITEMS_RAW.filter((item) =>
  ACTIVE_REGION_IDS.has(item.regionId),
).map((item) => ({
  ...item,
  dataSource: item.dataSource ?? "demonstration",
  // Metadata acuan dilengkapi sebagai acuan demo yang eksplisit. Ini bukan
  // HSPK resmi dan tidak boleh dipakai untuk verdict pelanggaran.
  benchmarkReference:
    item.benchmarkReference ?? "Acuan demo internal PRAJVALA",
  benchmarkYear: item.benchmarkYear ?? 2026,
  benchmarkSpecification: item.benchmarkSpecification ?? item.item,
  benchmarkUnit: item.benchmarkUnit ?? item.unit,
  benchmarkRegionId: item.benchmarkRegionId ?? item.regionId,
  benchmarkUpdatedAt: item.benchmarkUpdatedAt ?? "2026-11-27",
  benchmarkMethod: item.benchmarkMethod ?? "demonstration",
  benchmarkSource: item.benchmarkSource ?? "demonstration",
}));

const CITIZEN_REPORTS_RAW: CitizenReport[] = [
  {
    id: "rep-01",
    projectId: "revitalisasi-jalan-h-saidi",
    author: "Rina Kusuma",
    initials: "RK",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Jalan sekarang jauh lebih mulus dan tidak ada genangan lagi saat hujan. Lampu penerangan juga sudah menyala. Terima kasih, semoga pemeliharaannya rutin.",
    createdAt: "2026-09-18T09:32:00+07:00",
    upvotes: 46,
    photoUrl: img("photo-1449824913935-59a10b8d2000"),
  },
  {
    id: "rep-02",
    projectId: "revitalisasi-jalan-h-saidi",
    author: "Bagas Pratama",
    initials: "BP",
    verified: true,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Pengerjaan selesai lebih cepat dari papan informasi. Akses anak ke sekolah jadi aman, meskipun trotoar di ujung jalan masih perlu dirapikan.",
    createdAt: "2026-08-02T16:10:00+07:00",
    upvotes: 28,
  },
  {
    id: "rep-03",
    projectId: "revitalisasi-jalan-h-saidi",
    author: "Siti Maimunah",
    initials: "SM",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Sudah dua bulan jalan dipakai dan tidak ada kerusakan. Saluran air di depan rumah saya berfungsi dengan baik. Volume aspal sesuai dengan yang dijanjikan.",
    createdAt: "2026-10-11T11:05:00+07:00",
    upvotes: 19,
  },
  {
    id: "rep-04",
    projectId: "pembangunan-posyandu-melati",
    author: "Dewi Lestari",
    initials: "DL",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Posyandu bersih, ada ruang laktasi dan ruang tunggu yang nyaman. Alat ukur balita juga baru. Jadwal imunisasi jadi lebih tertib.",
    createdAt: "2026-09-02T08:45:00+07:00",
    upvotes: 33,
    photoUrl: img("photo-1519494026892-80bbd2d6fd0d"),
  },
  {
    id: "rep-05",
    projectId: "pembangunan-posyandu-melati",
    author: "Ahmad Fauzi",
    initials: "AF",
    verified: false,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Bangunan sudah bagus dan representatif. Hanya perlu tambahan papan nama dan rampa untuk ibu yang membawa kereta bayi.",
    createdAt: "2026-08-15T10:20:00+07:00",
    upvotes: 17,
  },
  {
    id: "rep-06",
    projectId: "normalisasi-drainase-merpati",
    author: "Hendra Wijaya",
    initials: "HW",
    verified: true,
    suitability: "Indikasi Kejanggalan",
    rating: 2,
    comment:
      "Volume beton di depan gang RT 08 terlihat lebih tipis dari spesifikasi di papan proyek. Saat hujan deras, air masih meluap sampai ke halaman rumah warga.",
    createdAt: "2026-10-26T18:40:00+07:00",
    upvotes: 71,
    photoUrl: img("photo-1541888946425-d81bb19240f5"),
  },
  {
    id: "rep-07",
    projectId: "normalisasi-drainase-merpati",
    author: "Lilis Suryani",
    initials: "LS",
    verified: true,
    suitability: "Terlambat",
    rating: 3,
    comment:
      "Pengerjaan sempat berhenti hampir tiga minggu tanpa pemberitahuan. Jalan jadi berlumpur dan menyulitkan pejalan kaki. Mohon info jadwal yang jelas.",
    createdAt: "2026-09-30T07:55:00+07:00",
    upvotes: 38,
  },
  {
    id: "rep-08",
    projectId: "normalisasi-drainase-merpati",
    author: "Joko Setiawan",
    initials: "JS",
    verified: true,
    suitability: "Indikasi Kejanggalan",
    rating: 2,
    comment:
      "Ada retakan pada dinding saluran yang baru dibangun. Panjang saluran yang dikerjakan juga terlihat belum mencapai 620 meter sesuai RAB.",
    createdAt: "2026-11-12T13:15:00+07:00",
    upvotes: 54,
  },
  {
    id: "rep-09",
    projectId: "jembatan-dusun-krajan",
    author: "Mulyadi",
    initials: "MY",
    verified: true,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Jembatan baru sangat membantu. Anak-anak tidak perlu memutar jauh ke sekolah. Pekerjaan rapi dan saluran air di bawah jembatan juga dibersihkan.",
    createdAt: "2026-10-21T15:25:00+07:00",
    upvotes: 26,
  },
  {
    id: "rep-10",
    projectId: "jembatan-dusun-krajan",
    author: "Nur Aini",
    initials: "NA",
    verified: true,
    suitability: "Terlambat",
    rating: 3,
    comment:
      "Sempat berhenti tiga minggu karena material terlambat. Sekarang sudah berjalan lagi, tapi akses sementara untuk motor cukup sempit.",
    createdAt: "2026-09-08T09:10:00+07:00",
    upvotes: 15,
  },
  {
    id: "rep-11",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    author: "Yusuf Hidayat",
    initials: "YH",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Ruang kelas sekarang terang dan tidak bocor lagi. Anak saya semangat berangkat sekolah karena kursinya sudah baru semua.",
    createdAt: "2026-09-14T07:40:00+07:00",
    upvotes: 40,
    photoUrl: img("photo-1580582932707-520aed937b7b"),
  },
  {
    id: "rep-12",
    projectId: "rehabilitasi-sdn-sukamaju-02",
    author: "Endang Susanti",
    initials: "ES",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Pengerjaan dilakukan saat libur sekolah sehingga tidak mengganggu belajar. Hasil pengecatan bersih dan plafon sudah diganti.",
    createdAt: "2026-08-25T14:05:00+07:00",
    upvotes: 22,
  },
  {
    id: "rep-13",
    projectId: "pju-surya-sukamaju",
    author: "Tarmin",
    initials: "TR",
    verified: true,
    suitability: "Indikasi Kejanggalan",
    rating: 2,
    comment:
      "Lampu di depan balai dusun mati sejak dua minggu lalu. Dari 8 titik yang terpasang, baru 4 yang menyala. Harga lampu di RAB juga jauh lebih mahal dari toko online.",
    createdAt: "2026-11-09T19:30:00+07:00",
    upvotes: 48,
    photoUrl: img("photo-1523413651479-597eb2da0ad6"),
  },
  {
    id: "rep-14",
    projectId: "pju-surya-sukamaju",
    author: "Sri Wahyuni",
    initials: "SW",
    verified: true,
    suitability: "Terlambat",
    rating: 2,
    comment:
      "Baru 8 dari 15 titik yang dipasang padahal jadwal selesai tinggal beberapa minggu. Jalan menuju sawah masih gelap dan rawan.",
    createdAt: "2026-10-30T18:12:00+07:00",
    upvotes: 31,
  },
  {
    id: "rep-15",
    projectId: "jalan-tembalang-rowosari",
    author: "Agus Santoso",
    initials: "AS",
    verified: true,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Separuh jalan sudah diaspal dan jauh lebih nyaman dilalui. Drainase di sisi barat juga berfungsi, tidak ada lagi genangan di depan pertokoan.",
    createdAt: "2026-11-06T08:20:00+07:00",
    upvotes: 37,
    photoUrl: img("photo-1449824913935-59a10b8d2000"),
  },
  {
    id: "rep-16",
    projectId: "jalan-tembalang-rowosari",
    author: "Ratna Dewi",
    initials: "RD",
    verified: true,
    suitability: "Terlambat",
    rating: 4,
    comment:
      "Pekerjaan mundur dari jadwal awal karena hujan. Namun kualitas aspal terlihat bagus dan pekerja memberi jalur alternatif saat pengecoran.",
    createdAt: "2026-10-17T17:45:00+07:00",
    upvotes: 21,
  },
  {
    id: "rep-17",
    projectId: "revitalisasi-pasar-bulusan",
    author: "Titik Suryani",
    initials: "TS",
    verified: true,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Pasar sementara bersih dan pedagang tetap bisa berjualan. Progres pembangunan terlihat setiap minggu. Semoga kios nanti terjangkau bagi pedagang lama.",
    createdAt: "2026-10-12T06:50:00+07:00",
    upvotes: 24,
  },
  {
    id: "rep-18",
    projectId: "revitalisasi-pasar-bulusan",
    author: "Bambang Sutrisno",
    initials: "BS",
    verified: false,
    suitability: "Terlambat",
    rating: 3,
    comment:
      "Kios belum selesai padahal sebagian pedagang sudah harus pindah. Informasi jadwal relokasi perlu diperjelas kepada semua pedagang.",
    createdAt: "2026-09-19T12:30:00+07:00",
    upvotes: 13,
  },
  {
    id: "rep-19",
    projectId: "renovasi-puskesmas-tembalang",
    author: "Maya Puspita",
    initials: "MP",
    verified: true,
    suitability: "Sesuai Target",
    rating: 5,
    comment:
      "Ruang tunggu sekarang luas dan bersih. Alur pendaftaran jelas, ruang rawat inap baru juga nyaman. Waktu tunggu layanan lebih singkat.",
    createdAt: "2026-10-03T10:10:00+07:00",
    upvotes: 44,
    photoUrl: img("photo-1576091160399-112ba8d25d1d"),
  },
  {
    id: "rep-20",
    projectId: "renovasi-puskesmas-tembalang",
    author: "Slamet Riyadi",
    initials: "SR",
    verified: true,
    suitability: "Sesuai Target",
    rating: 4,
    comment:
      "Layanan jadi lebih cepat dan ada genset cadangan saat listrik padam. Parkir masih terbatas, tapi secara umum hasil renovasi memuaskan.",
    createdAt: "2026-09-27T09:05:00+07:00",
    upvotes: 29,
  },
];

/**
 * Laporan statis selalu keluar dalam bentuk tersamar.
 *
 * Masking dilakukan di sumber data, bukan hanya di komponen, supaya nama
 * lengkap tidak ikut masuk ke bundle publik atau payload apa pun.
 */
const CITIZEN_REPORTS_ALL: CitizenReport[] = CITIZEN_REPORTS_RAW.map((report) => {
  const maskedAuthor = maskName(report.author);
  const project = ALL_PROJECTS.find((candidate) => candidate.id === report.projectId);
  return {
    ...report,
    author: maskedAuthor,
    initials: initialsFor(maskedAuthor),
    regionId: report.regionId ?? project?.regionId ?? "",
    dataSource: report.dataSource ?? "demonstration",
    authorConsent: report.authorConsent ?? false,
    archived: project?.archived ?? false,
  };
});

export const ARCHIVED_CITIZEN_REPORTS: CitizenReport[] = CITIZEN_REPORTS_ALL.filter(
  (report) => report.archived,
);

export const CITIZEN_REPORTS: CitizenReport[] = CITIZEN_REPORTS_ALL.filter(
  (report) => !report.archived,
);

const PUBLIC_DOCUMENTS_RAW: PublicDocument[] = [
  {
    id: "doc-01",
    title: "APBDes Sukamaju 2026 — Ringkasan Program",
    regionId: "kota-depok",
    category: "APBD/APBDes",
    year: 2026,
    publishedAt: "2026-01-18",
    fileSize: "2,4 MB",
    pageCount: 42,
    highlight: "Prioritas infrastruktur jalan, pendidikan, dan penerangan desa.",
    summaryPoints: [
      "Total belanja desa Rp1.950.000.000 dengan pendapatan terbesar dari Dana Desa.",
      "39% anggaran dialokasikan untuk infrastruktur jalan, termasuk Jembatan Dusun Krajan.",
      "Bidang pendidikan mendapat Rp409.500.000 untuk rehabilitasi sekolah dan bantuan siswa.",
      "Bantuan sosial dialokasikan Rp195.000.000 bagi 310 keluarga penerima manfaat.",
    ],
  },
  {
    id: "doc-02",
    title: "RAB Pembangunan Jembatan Dusun Krajan",
    regionId: "kota-depok",
    category: "RAB",
    year: 2026,
    publishedAt: "2026-04-22",
    fileSize: "1,8 MB",
    pageCount: 36,
    highlight: "Rincian volume dan harga satuan jembatan beton 24 meter.",
    summaryPoints: [
      "Nilai total RAB Rp950.000.000 untuk jembatan beton bertulang K-350.",
      "Komponen terbesar adalah railing dan lantai jembatan sebesar Rp268.000.000.",
      "Masa pelaksanaan 8 bulan dengan dua termin pembayaran.",
      "Harga satuan utama berada dalam rentang harga acuan kabupaten/kota.",
    ],
  },
  {
    id: "doc-03",
    title: "Dokumen Tender Jembatan Dusun Krajan",
    regionId: "kota-depok",
    category: "Tender",
    year: 2026,
    publishedAt: "2026-04-30",
    fileSize: "3,1 MB",
    pageCount: 58,
    highlight: "Tiga penyedia mengikuti tender; pemenang dievaluasi secara terbuka.",
    summaryPoints: [
      "Tiga perusahaan mengikuti proses pemilihan penyedia pada April 2026.",
      "CV Karya Mandiri Sejahtera ditetapkan sebagai pemenang dengan penawaran Rp950.000.000.",
      "Evaluasi mencakup administrasi, teknis, dan kewajaran harga.",
      "Masa sanggah dibuka lima hari kerja tanpa keberatan yang diajukan.",
    ],
  },
  {
    id: "doc-04",
    title: "LPJ Triwulan II Desa Sukamaju 2026",
    regionId: "kota-depok",
    category: "LPJ",
    year: 2026,
    publishedAt: "2026-07-14",
    fileSize: "1,2 MB",
    pageCount: 28,
    highlight: "Realisasi 62% pada triwulan II dengan dua proyek masih berjalan.",
    summaryPoints: [
      "Realisasi belanja sampai Juni 2026 mencapai Rp1.209.000.000 atau 62% dari pagu.",
      "Rehabilitasi SDN Sukamaju 02 telah selesai dan diserahterimakan.",
      "Proyek jembatan dan PJU tenaga surya masih dalam tahap konstruksi.",
      "Terdapat catatan keterlambatan pasokan material pada proyek jembatan.",
    ],
  },
  {
    id: "doc-05",
    title: "APBD Kelurahan Tanjung Barat 2026 — Ringkasan",
    regionId: "tanjung-barat",
    category: "APBD/APBDes",
    year: 2026,
    publishedAt: "2026-01-12",
    fileSize: "1,9 MB",
    pageCount: 34,
    highlight: "Belanja kelurahan difokuskan pada jalan lingkungan dan layanan kesehatan.",
    summaryPoints: [
      "Pagu belanja kelurahan tahun 2026 sebesar Rp4.850.000.000.",
      "Infrastruktur jalan memperoleh porsi terbesar, yaitu Rp1.940.000.000.",
      "Posyandu dan layanan kesehatan ibu-anak mendapat Rp727.500.000.",
      "Program pemberdayaan UMKM dialokasikan Rp606.250.000 melalui pelatihan dan bazar.",
    ],
  },
  {
    id: "doc-06",
    title: "RAB Revitalisasi Jalan H. Saidi",
    regionId: "tanjung-barat",
    category: "RAB",
    year: 2026,
    publishedAt: "2026-01-05",
    fileSize: "2,2 MB",
    pageCount: 40,
    highlight: "Rincian pengaspalan 1.860 m² dan saluran samping 385 meter.",
    summaryPoints: [
      "Total RAB Rp1.250.000.000 untuk pengaspalan, drainase, dan marka jalan.",
      "Pekerjaan hotmix AC-WC 5 cm mencakup 1.860 m² jalan lingkungan.",
      "Saluran samping U-Ditch 40 × 40 cm sepanjang 385 meter.",
      "Seluruh harga satuan utama berada dalam batas kewajaran harga acuan.",
    ],
  },
  {
    id: "doc-07",
    title: "Laporan Akhir Posyandu Melati",
    regionId: "tanjung-barat",
    category: "Laporan Akhir",
    year: 2026,
    publishedAt: "2026-08-09",
    fileSize: "4,6 MB",
    pageCount: 52,
    highlight: "Posyandu selesai lebih cepat dan telah divalidasi 96 warga.",
    summaryPoints: [
      "Bangunan dua lantai seluas 120 m² selesai pada 22 Juli 2026.",
      "Fasilitas mencakup ruang laktasi, ruang pemeriksaan, dan area bermain anak.",
      "Serah terima dilakukan pada 2 Agustus 2026 dengan skor validasi warga 95/100.",
      "Biaya akhir sesuai pagu Rp485.000.000 tanpa perubahan kontrak.",
    ],
  },
  {
    id: "doc-08",
    title: "APBD Kecamatan Tembalang 2026 — Buku I",
    regionId: "tembalang",
    category: "APBD/APBDes",
    year: 2026,
    publishedAt: "2026-01-20",
    fileSize: "6,8 MB",
    pageCount: 118,
    highlight: "Belanja kecamatan Rp12,6 miliar untuk jalan, pasar, dan kesehatan.",
    summaryPoints: [
      "Total belanja tidak langsung dan langsung Kecamatan Tembalang Rp12.600.000.000.",
      "Peningkatan Jalan Tembalang–Rowosari menjadi proyek terbesar senilai Rp3.400.000.000.",
      "Revitalisasi Pasar Bulusan mendapat Rp2.100.000.000 untuk 48 kios.",
      "Renovasi Puskesmas Tembalang senilai Rp1.750.000.000 telah selesai.",
    ],
  },
  {
    id: "doc-09",
    title: "Dokumen Tender Peningkatan Jalan Tembalang–Rowosari",
    regionId: "tembalang",
    category: "Tender",
    year: 2026,
    publishedAt: "2026-03-11",
    fileSize: "4,2 MB",
    pageCount: 76,
    highlight: "Empat penawaran dievaluasi; pemenang dipilih berdasarkan kualitas dan harga.",
    summaryPoints: [
      "Empat penyedia mengikuti tender dengan rentang penawaran Rp3,38–3,55 miliar.",
      "PT Graha Marga Utama ditetapkan sebagai pemenang dengan nilai Rp3.400.000.000.",
      "Metode evaluasi menggunakan sistem gugur dengan ambang batas teknis 75%.",
      "Jadwal pelaksanaan 8,5 bulan dengan masa pemeliharaan 180 hari.",
    ],
  },
  {
    id: "doc-10",
    title: "LPJ Pekerjaan Puskesmas Tembalang 2026",
    regionId: "tembalang",
    category: "LPJ",
    year: 2026,
    publishedAt: "2026-10-02",
    fileSize: "3,7 MB",
    pageCount: 64,
    highlight: "Realisasi 100% dengan peningkatan kapasitas layanan 40%.",
    summaryPoints: [
      "Seluruh pekerjaan renovasi selesai pada 18 September 2026.",
      "Realisasi keuangan mencapai Rp1.750.000.000 atau 100% dari pagu.",
      "Kapasitas tempat tidur bertambah 24 unit dan ruang isolasi tersedia.",
      "Skor validasi warga 91/100 dari 103 laporan lapangan.",
    ],
  },
  {
    id: "doc-11",
    title: "Laporan Akhir Pasar Rakyat Bulusan — Tahap I",
    regionId: "tembalang",
    category: "Laporan Akhir",
    year: 2026,
    publishedAt: "2026-09-25",
    fileSize: "5,1 MB",
    pageCount: 47,
    highlight: "Tahap I selesai 30%; relokasi 126 pedagang berjalan bertahap.",
    summaryPoints: [
      "Pekerjaan tahap I mencakup struktur utama dan area pasar sementara.",
      "Sebanyak 126 pedagang direlokasi bertahap ke lokasi penampungan.",
      "Realisasi keuangan tahap I Rp630.000.000 dari pagu keseluruhan Rp2,1 miliar.",
      "Ditemukan catatan keluhan pedagang terkait informasi jadwal relokasi.",
    ],
  },
];

export const ARCHIVED_PUBLIC_DOCUMENTS: PublicDocument[] = PUBLIC_DOCUMENTS_RAW.filter(
  (document) => !ACTIVE_REGION_IDS.has(document.regionId),
).map((document) => ({
  ...document,
  archived: true,
  dataSource: document.dataSource ?? "demonstration",
}));

export const PUBLIC_DOCUMENTS: PublicDocument[] = PUBLIC_DOCUMENTS_RAW.filter(
  (document) => ACTIVE_REGION_IDS.has(document.regionId),
).map((document) => ({
  ...document,
  dataSource: document.dataSource ?? "demonstration",
  // Institusi penerbit demo ditandai eksplisit; nomor, tautan, dan halaman
  // rujukan tetap kosong karena tidak ada dokumen asli yang dapat dirujuk.
  issuingInstitution:
    document.issuingInstitution ??
    (document.regionId === "kota-depok"
      ? "Pemerintah Kelurahan Sukamaju (demo)"
      : null),
  verificationStatus: document.verificationStatus ?? "unverified",
}));

export const FAQS: FaqItem[] = [
  {
    question: "Apa itu PRAJVALA?",
    answer:
      "PRAJVALA adalah platform independen yang memudahkan warga memantau anggaran publik, melihat progres proyek, dan mengirim laporan lapangan. Nama PRAJVALA diambil dari kata Sanskerta yang berarti cahaya yang menyinari, melambangkan transparansi pengelolaan anggaran.",
  },
  {
    question: "Dari mana data anggaran dan proyek berasal?",
    answer:
      "Data disusun dari contoh dokumen APBD, APBDes, RAB, dan laporan proyek dengan format yang menyerupai dokumen resmi. Pada implementasi penuh, data akan ditarik dari portal APBD/APBDes daerah, SIPD, LPSE, dan kanal resmi pemerintah daerah dengan pencatatan sumber dan waktu pembaruan.",
  },
  {
    question: "Apakah laporan warga langsung dianggap valid?",
    answer:
      "Tidak. Laporan warga ditampilkan sebagai bukti pendukung, bukan vonis. Setiap laporan diverifikasi minimal melalui kecocokan lokasi dan dapat didukung atau dikoreksi warga lain. Status 'Perlu Audit' adalah penanda untuk ditindaklanjuti oleh pihak berwenang, bukan pernyataan bersalah.",
  },
  {
    question: "Bagaimana cara membaca status proyek?",
    answer:
      "Terverifikasi berarti proyek telah selesai dan mayoritas laporan warga menyatakan hasil sesuai target. Dalam Pengerjaan berarti pekerjaan masih berlangsung sesuai atau mendekati jadwal. Perlu Audit menandakan adanya laporan keterlambatan, kualitas, atau kewajaran harga yang perlu diperiksa lebih lanjut.",
  },
  {
    question: "Apakah data pribadi pelapor aman?",
    answer:
      "Ya. Nama pelapor disamarkan secara otomatis dan metadata foto seperti lokasi GPS asli serta identitas perangkat dihapus sebelum ditampilkan. Platform hanya menyimpan lokasi proyek yang dilaporkan, bukan lokasi persis tempat tinggal pelapor.",
  },
  {
    question: "Bagaimana indikator kewajaran harga dihitung?",
    answer:
      "Harga satuan setiap item dibandingkan dengan harga acuan regional dan harga kontrak sejenis. Selisih di atas 15% dari harga acuan ditandai 'Perlu Tinjauan'. Penanda ini bukan kesimpulan korupsi, melainkan ajakan untuk meminta klarifikasi spesifikasi, volume, dan sumber pengadaan.",
  },
];

export const GLOSSARY: GlossaryItem[] = [
  {
    term: "Pagu Anggaran",
    definition:
      "Batas tertinggi anggaran yang boleh digunakan untuk membiayai suatu kegiatan dalam satu tahun anggaran.",
  },
  {
    term: "Realisasi",
    definition:
      "Jumlah dana yang benar-benar telah dikeluarkan atau pekerjaan yang telah dilaksanakan dibandingkan dengan rencana.",
  },
  {
    term: "RAB",
    definition:
      "Rencana Anggaran Biaya, yaitu rincian volume pekerjaan, harga satuan, dan total biaya yang menjadi dasar pelaksanaan kegiatan.",
  },
  {
    term: "LPJ",
    definition:
      "Laporan Pertanggungjawaban, dokumen yang menjelaskan penggunaan anggaran beserta bukti pengeluaran dan capaian pekerjaan.",
  },
  {
    term: "Termin",
    definition:
      "Pembayaran bertahap kepada penyedia jasa berdasarkan persentase progres pekerjaan yang telah diverifikasi.",
  },
  {
    term: "Swakelola",
    definition:
      "Pelaksanaan kegiatan yang dikelola sendiri oleh pemerintah desa/kelurahan atau kelompok masyarakat, tanpa penyedia jasa pihak ketiga.",
  },
  {
    term: "Tender",
    definition:
      "Proses pemilihan penyedia barang atau jasa secara terbuka dan kompetitif sesuai ketentuan pengadaan pemerintah.",
  },
  {
    term: "APBD",
    definition:
      "Anggaran Pendapatan dan Belanja Daerah, yaitu rencana keuangan tahunan pemerintahan daerah yang disetujui DPRD.",
  },
  {
    term: "APBDes",
    definition:
      "Anggaran Pendapatan dan Belanja Desa, rencana keuangan tahunan desa yang dibahas bersama Badan Permusyawaratan Desa.",
  },
  {
    term: "SPJ",
    definition:
      "Surat Pertanggungjawaban, kumpulan bukti pengeluaran yang mendukung laporan penggunaan anggaran.",
  },
  {
    term: "Harga Acuan",
    definition:
      "Harga pembanding yang ditetapkan pemerintah daerah atau unit pengadaan untuk menilai kewajaran harga satuan.",
  },
  {
    term: "EXIF",
    definition:
      "Metadata pada foto digital, termasuk waktu pengambilan dan koordinat GPS. PRAJVALA menghapus metadata pribadi sebelum laporan ditampilkan.",
  },
];

export function getRegion(regionId: string): Region | undefined {
  return ALL_REGIONS.find((region) => region.id === regionId);
}

export function getProject(projectId: string): Project | undefined {
  return ALL_PROJECTS.find((project) => project.id === projectId);
}

export function getProjectsForRegion(regionId: string | "all"): Project[] {
  if (regionId === "all") return PROJECTS;
  if (ARCHIVED_REGIONS.some((region) => region.id === regionId)) {
    return ARCHIVED_PROJECTS.filter((project) => project.regionId === regionId);
  }
  return PROJECTS.filter((project) => project.regionId === regionId);
}

export function getBudgetItems(regionId: string | "all"): BudgetItem[] {
  if (regionId === "all") return BUDGET_ITEMS;
  if (ARCHIVED_REGIONS.some((region) => region.id === regionId)) {
    return ARCHIVED_BUDGET_ITEMS.filter((item) => item.regionId === regionId);
  }
  return BUDGET_ITEMS.filter((item) => item.regionId === regionId);
}

export function getReportsForProject(projectId: string): CitizenReport[] {
  return CITIZEN_REPORTS.filter((report) => report.projectId === projectId);
}

export function getDocumentsForRegion(regionId: string | "all"): PublicDocument[] {
  if (regionId === "all") return PUBLIC_DOCUMENTS;
  if (ARCHIVED_REGIONS.some((region) => region.id === regionId)) {
    return ARCHIVED_PUBLIC_DOCUMENTS.filter(
      (document) => document.regionId === regionId,
    );
  }
  return PUBLIC_DOCUMENTS.filter((document) => document.regionId === regionId);
}

export function getRegionSummary(regionId: string | "all"): RegionSummary {
  if (regionId === "all") {
    const fundedRegions = REGIONS.filter(
      (region) => (region.budgetAvailable ?? true) && region.totalBudget > 0,
    );
    const totalBudget = fundedRegions.reduce((sum, region) => sum + region.totalBudget, 0);
    const absorbed = fundedRegions.reduce((sum, region) => sum + region.absorbed, 0);
    const accountabilityScore =
      totalBudget > 0
        ? Math.round(
            (fundedRegions.reduce(
              (sum, region) => sum + region.accountabilityScore * region.totalBudget,
              0,
            ) /
              totalBudget) *
              10,
          ) / 10
        : 0;

    const sectorMap = new Map<string, SectorAllocation>();

    fundedRegions.forEach((region) => {
      region.sectors.forEach((sector) => {
        const existing = sectorMap.get(sector.sector);
        if (existing) {
          existing.pagu += sector.pagu;
          existing.realized += sector.realized;
        } else {
          sectorMap.set(sector.sector, { ...sector });
        }
      });
    });

    const cashflow: CashflowPoint[] = MONTHS.map((month, index) => ({
      month,
      planned: fundedRegions.reduce(
        (sum, region) => sum + (region.cashflow[index]?.planned ?? 0),
        0,
      ),
      realized: fundedRegions.reduce(
        (sum, region) => sum + (region.cashflow[index]?.realized ?? 0),
        0,
      ),
    }));

    return {
      id: "all",
      name: "Semua Wilayah",
      level: "Nasional",
      population: fundedRegions.reduce((sum, region) => sum + region.population, 0),
      totalBudget,
      absorbed,
      absorptionRate:
        totalBudget > 0 ? Math.round((absorbed / totalBudget) * 1000) / 10 : 0,
      accountabilityScore,
      verifiedProjects: PROJECTS.filter((project) => project.validationScore >= 85).length,
      totalProjects: PROJECTS.length,
      sectors: Array.from(sectorMap.values()),
      cashflow,
      budgetAvailable: fundedRegions.length > 0,
      coveredRegions: fundedRegions.length,
      totalRegions: REGIONS.length,
    };
  }

  const region = getRegion(regionId) ?? REGIONS[0];
  const available = (region.budgetAvailable ?? true) && region.totalBudget > 0;
  return {
    id: region.id,
    name: region.name,
    level: region.level,
    population: region.population,
    totalBudget: region.totalBudget,
    absorbed: region.absorbed,
    absorptionRate:
      available && region.totalBudget > 0
        ? Math.round((region.absorbed / region.totalBudget) * 1000) / 10
        : 0,
    accountabilityScore: region.accountabilityScore,
    verifiedProjects: getProjectsForRegion(region.id).filter(
      (project) => project.validationScore >= 85,
    ).length,
    totalProjects: getProjectsForRegion(region.id).length,
    sectors: region.sectors,
    cashflow: region.cashflow,
    budgetAvailable: available,
    coveredRegions: available ? 1 : 0,
    totalRegions: 1,
  };
}

export const NATIONAL_SUMMARY = getRegionSummary("all");

/**
 * Jumlah laporan historis per proyek hanya untuk arsip/demo.
 * Jangan pernah memakainya sebagai jumlah laporan aktif.
 */
export const LEGACY_DEMO_REPORT_COUNT = PROJECTS.reduce(
  (sum, project) => sum + project.reportCount,
  0,
);
