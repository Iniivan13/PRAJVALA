import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatIDR(value: number): string {
  return `Rp${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(value))}`;
}

export function formatCompactIDR(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) {
    return `Rp${trimDecimal(value / 1_000_000_000_000)} T`;
  }
  if (abs >= 1_000_000_000) {
    return `Rp${trimDecimal(value / 1_000_000_000)} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp${trimDecimal(value / 1_000_000)} jt`;
  }
  if (abs >= 1_000) {
    return `Rp${trimDecimal(value / 1_000)} rb`;
  }
  return formatIDR(value);
}

function trimDecimal(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatPercent(value: number, fractionDigits = 1): string {
  return `${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value)}%`;
}

export type MetricFormat =
  | "compactCurrency"
  | "currency"
  | "percent"
  | "number"
  | "score";

/**
 * Formatter tunggal untuk angka metrik.
 *
 * `null`/`undefined` berarti belum tersedia — jangan pernah dikonversi ke 0.
 */
export function formatMetricValue(
  value: number | null | undefined,
  format: MetricFormat = "number",
  decimals?: number,
  suffix = "",
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Belum tersedia";
  }

  let text: string;
  switch (format) {
    case "compactCurrency":
      text = formatCompactIDR(value);
      break;
    case "currency":
      text = formatIDR(value);
      break;
    case "percent":
      text = formatPercent(value, decimals ?? 1);
      break;
    case "score":
      text = formatNumber(value, decimals ?? 0);
      break;
    case "number":
    default:
      text = formatNumber(value, decimals ?? 0);
      break;
  }

  return `${text}${suffix}`;
}

/**
 * Format tanggal deterministik untuk HTML server dan klien.
 *
 * `Intl` memakai zona waktu mesin perender (Vercel: UTC, warga: lokal), sehingga
 * tanggal bisa berbeda satu hari antara HTML server dan hasil hidrasi. Semua
 * tampilan tanggal PRAJVALA memakai WIB (UTC+7, tanpa DST) dan nama bulan tetap
 * agar hasilnya identik di server maupun browser.
 */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

function jakartaParts(value: string): {
  day: number;
  month: number;
  year: number;
  hour: number;
  minute: number;
} | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const shifted = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    day: shifted.getUTCDate(),
    month: shifted.getUTCMonth(),
    year: shifted.getUTCFullYear(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatDateLong(value: string): string {
  const parts = jakartaParts(value);
  if (!parts) return value;
  return `${parts.day} ${MONTHS_LONG[parts.month]} ${parts.year}`;
}

export function formatDateShort(value: string): string {
  const parts = jakartaParts(value);
  if (!parts) return value;
  return `${parts.day} ${MONTHS_SHORT[parts.month]} ${parts.year}`;
}

export function formatDateTime(value: string): string {
  const parts = jakartaParts(value);
  if (!parts) return value;
  return `${parts.day} ${MONTHS_SHORT[parts.month]} ${parts.year}, ${pad2(
    parts.hour,
  )}:${pad2(parts.minute)}`;
}

export function timeAgo(value: string): string {
  const date = new Date(value).getTime();
  if (Number.isNaN(date)) return value;
  const diff = Date.now() - date;
  if (diff < 0) return formatDateShort(value);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan lalu`;
  const years = Math.floor(months / 12);
  return `${years} tahun lalu`;
}

export function initialsFor(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function maskName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Warga Anonim";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    // Nama tunggal tetap berisiko mengidentifikasi. Simpan inisial + bintang.
    const only = parts[0];
    if (only.length <= 2) return `${only.charAt(0).toUpperCase()}.`;
    return `${only.charAt(0).toUpperCase()}${"*".repeat(
      Math.min(3, Math.max(1, only.length - 1)),
    )}`;
  }
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function toCoordinateLabel(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}
