/**
 * Pembatas laju sederhana berbasis localStorage.
 *
 * Tujuan utama: mencegah tindakan berulang yang tidak wajar dari satu peramban
 * (spam laporan, komentar, percobaan masuk, dan aksi pengelola). Ini adalah
 * pengaman UX di sisi klien, bukan pengganti batas di server. Batas yang
 * mengikat harus tetap ditegakkan oleh Firebase Authentication, Firestore
 * Rules, dan — bila diperlukan — Cloud Functions.
 *
 * Catatan: penghitung disimpan per kunci sehingga pengguna yang menghapus data
 * situs dapat mengulang dari awal. Karena itu, pesan kesalahan tidak boleh
 * mengklaim keamanan absolut.
 */

export interface RateLimitRule {
  /** Jumlah maksimum percobaan dalam jendela waktu. */
  limit: number;
  /** Panjang jendela waktu dalam milidetik. */
  windowMs: number;
}

export interface RateLimitStatus {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Sisa waktu sampai satu slot percobaan kembali tersedia. */
  retryAfterMs: number;
}

const STORAGE_PREFIX = "prajvala:ratelimit:v1:";

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    // Mode privat atau penyimpanan diblokir: jangan gagalkan aksi pengguna.
    return null;
  }
}

function storageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`;
}

function readAttempts(key: string, now: number, windowMs: number): number[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(storageKey(key));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((value): value is number => typeof value === "number")
      .filter((value) => Number.isFinite(value) && value > now - windowMs)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function writeAttempts(key: string, attempts: number[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(storageKey(key), JSON.stringify(attempts));
  } catch {
    // Kuota penuh: abaikan, jangan menghalangi aksi.
  }
}

function evaluate(attempts: number[], rule: RateLimitRule, now: number): RateLimitStatus {
  if (attempts.length < rule.limit) {
    return {
      allowed: true,
      limit: rule.limit,
      remaining: rule.limit - attempts.length,
      retryAfterMs: 0,
    };
  }

  const oldest = attempts[0] ?? now;
  return {
    allowed: false,
    limit: rule.limit,
    remaining: 0,
    retryAfterMs: Math.max(0, oldest + rule.windowMs - now),
  };
}

/** Memeriksa sisa kuota tanpa mencatat percobaan baru. */
export function peekRateLimit(
  key: string,
  rule: RateLimitRule,
  now = Date.now(),
): RateLimitStatus {
  return evaluate(readAttempts(key, now, rule.windowMs), rule, now);
}

/**
 * Mencatat satu percobaan lalu memberi tahu apakah percobaan itu masih boleh
 * dilanjutkan. Panggil sebelum aksi dijalankan.
 */
export function consumeRateLimit(
  key: string,
  rule: RateLimitRule,
  now = Date.now(),
): RateLimitStatus {
  const attempts = readAttempts(key, now, rule.windowMs);
  const status = evaluate(attempts, rule, now);
  if (!status.allowed) return status;

  const next = [...attempts, now];
  writeAttempts(key, next);
  return {
    allowed: true,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - next.length),
    retryAfterMs: 0,
  };
}

/** Menghapus riwayat percobaan, misalnya setelah login berhasil. */
export function resetRateLimit(key: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(storageKey(key));
  } catch {
    // Abaikan.
  }
}

/** Format sisa waktu tunggu agar mudah dibaca pengguna. */
export function formatRateLimitWait(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "beberapa detik";
  const totalSeconds = Math.ceil(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds} detik`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) {
    return seconds > 0 ? `${minutes} menit ${seconds} detik` : `${minutes} menit`;
  }
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes > 0 ? `${hours} jam ${restMinutes} menit` : `${hours} jam`;
}

/** Pesan seragam saat sebuah aksi terkena pembatas laju. */
export function rateLimitMessage(
  action: string,
  status: RateLimitStatus,
): string {
  return `Terlalu sering ${action}. Coba lagi dalam ${formatRateLimitWait(
    status.retryAfterMs,
  )}.`;
}

export interface RateLimitOptions {
  /** Kata kerja untuk pesan, misalnya "mengirim laporan". */
  action: string;
  rule: RateLimitRule;
}

/**
 * Satu tabel kebijakan untuk seluruh aplikasi.
 *
 * Sebelumnya setiap pemanggil menulis angka `limit`/`windowMs` sendiri,
 * sehingga batas yang sebenarnya sulit ditinjau dan mudah menyimpang antar
 * modul. Angka di sini adalah pengaman UX, bukan pengganti aturan server.
 */
export const RATE_LIMIT_POLICIES = {
  reportSubmit: {
    action: "mengirim laporan",
    rule: { limit: 3, windowMs: 10 * 60 * 1000 },
  },
  reportEdit: {
    action: "mengubah laporan",
    rule: { limit: 5, windowMs: 10 * 60 * 1000 },
  },
  officialPublish: {
    action: "menerbitkan bukti resmi",
    rule: { limit: 5, windowMs: 15 * 60 * 1000 },
  },
  reportModerate: {
    action: "meninjau laporan",
    rule: { limit: 30, windowMs: 10 * 60 * 1000 },
  },
  reportDelete: {
    action: "menghapus laporan",
    rule: { limit: 10, windowMs: 10 * 60 * 1000 },
  },
  reportUpvote: {
    action: "memberi dukungan",
    rule: { limit: 30, windowMs: 60 * 1000 },
  },
  reaction: {
    action: "memberi reaksi",
    rule: { limit: 20, windowMs: 60 * 1000 },
  },
  chat: {
    action: "mengirim pesan ke asisten",
    rule: { limit: 15, windowMs: 10 * 60 * 1000 },
  },
  comment: {
    action: "mengirim komentar",
    rule: { limit: 3, windowMs: 2 * 60 * 1000 },
  },
  login: {
    action: "mencoba masuk",
    rule: { limit: 6, windowMs: 10 * 60 * 1000 },
  },
  register: {
    action: "mendaftar akun",
    rule: { limit: 3, windowMs: 60 * 60 * 1000 },
  },
  passwordReset: {
    action: "meminta atur ulang kata sandi",
    rule: { limit: 3, windowMs: 15 * 60 * 1000 },
  },
  passwordChange: {
    action: "mengubah kata sandi",
    rule: { limit: 5, windowMs: 15 * 60 * 1000 },
  },
  adminRole: {
    action: "mengubah peran pengguna",
    rule: { limit: 10, windowMs: 10 * 60 * 1000 },
  },
  adminSuspend: {
    action: "mengubah status penangguhan pengguna",
    rule: { limit: 10, windowMs: 10 * 60 * 1000 },
  },
} as const satisfies Record<string, RateLimitOptions>;

function evaluateAndReport(
  key: string,
  options: RateLimitOptions,
  consume: boolean,
): string | null {
  const status = consume
    ? consumeRateLimit(key, options.rule)
    : peekRateLimit(key, options.rule);
  if (status.allowed) return null;
  return rateLimitMessage(options.action, status);
}

/**
 * Mengembalikan pesan kesalahan bila aksi harus ditahan, atau `null` bila boleh
 * dilanjutkan. Percobaan dicatat hanya ketika `consume` benar.
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  consume = true,
): string | null {
  return evaluateAndReport(key, options, consume);
}

/**
 * Versi yang melempar `Error` untuk dipakai di lapisan API. Pesan sudah siap
 * ditampilkan oleh komponen pemanggil.
 */
export function enforceRateLimit(
  key: string,
  policy: RateLimitOptions,
): void {
  const message = checkRateLimit(key, policy);
  if (message) throw new Error(message);
}
