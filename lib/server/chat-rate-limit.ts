import { createHash } from "node:crypto";

/**
 * Pembatas laju sisi server untuk endpoint chatbot.
 *
 * Berbeda dari `lib/rate-limit.ts` yang berjalan di peramban, modul ini tidak
 * dapat dihapus pengguna. Penyimpanannya in-memory: cukup untuk satu instans
 * server dan untuk menahan penyalahgunaan sederhana, tetapi tidak menggantikan
 * pembatas terdistribusi (mis. Redis/Upstash) pada deployment multi-instans.
 * Karena itu batas dibuat berlapis: per IP, per sesi, dan kuota harian global
 * sebagai pengaman biaya.
 *
 * Kunci tidak menyimpan IP mentah. IP di-hash dengan salt server agar log dan
 * memori tidak berisi alamat yang dapat dikaitkan langsung ke pengunjung.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5_000;

function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Bila masih penuh (mis. serangan banyak IP), buang entri terlama.
  if (buckets.size > MAX_BUCKETS) {
    const excess = buckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export interface LimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

/** Menghitung satu percobaan pada jendela waktu tetap. */
export function consumeBucket(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): LimitResult {
  if (buckets.size > MAX_BUCKETS) sweep(now);
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterMs: 0 };
  }
  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, current.resetAt - now),
    };
  }
  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterMs: 0,
  };
}

/** Membaca header proxy tanpa mempercayai seluruh rantai `X-Forwarded-For`. */
function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return (
    first ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

/**
 * Kunci perangkat: hash IP + salt. Jangan pernah mengembalikan nilai ini ke
 * klien atau menuliskannya ke log publik.
 */
export function ipKey(request: Request): string {
  const salt =
    process.env.CHAT_RATE_SALT ??
    process.env.GONKABROKER_API_KEY?.slice(-12) ??
    "prajvala-local";
  return createHash("sha256")
    .update(`${salt}:${clientIp(request)}`)
    .digest("hex")
    .slice(0, 32);
}

/** Kunci sesi dari klien, sudah divalidasi sebelum dipakai. */
export function sessionKey(sessionId: string): string {
  return createHash("sha256").update(`session:${sessionId}`).digest("hex").slice(0, 32);
}

export function formatRetryAfter(ms: number): string {
  return String(Math.max(1, Math.ceil(ms / 1000)));
}
