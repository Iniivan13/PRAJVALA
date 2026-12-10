/**
 * Gerbang passcode untuk aksi pengelola yang sensitif.
 *
 * Passcode tidak pernah ditulis dalam bentuk polos di antarmuka. Yang disimpan
 * hanya hash SHA-256, dan setiap kegagalan dihitung agar passcode tidak dapat
 * ditebak berulang kali. Ini adalah lapisan konfirmasi tambahan bila sesi
 * administrator diambil alih, bukan pengganti autentikasi Firebase.
 */

import {
  consumeRateLimit,
  formatRateLimitWait,
  peekRateLimit,
  resetRateLimit,
  type RateLimitRule,
  type RateLimitStatus,
} from "@/lib/rate-limit";

/** SHA-256 dari passcode yang hanya diketahui pemilik. */
const PASSCODE_HASH =
  "b79ea17b7c5ca8fe9cccd8cdba6e8f8ed0b3c948f9f709ed0f47d2fd47fcba82";

const PASSCODE_RULE: RateLimitRule = {
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

const PASSCODE_KEY = "admin:passcode";

export interface PasscodeResult {
  ok: boolean;
  /** Sisa percobaan sebelum gerbang terkunci sementara. */
  remainingAttempts: number;
  /** Sisa waktu kunci bila percobaan sudah habis. */
  retryAfterMs: number;
  /** Pesan siap tampil, kosong bila berhasil. */
  error: string;
}

async function sha256Hex(value: string): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Peramban ini belum mendukung verifikasi passcode.");
  }
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function lockedResult(status: RateLimitStatus): PasscodeResult {
  return {
    ok: false,
    remainingAttempts: 0,
    retryAfterMs: status.retryAfterMs,
    error: `Terlalu banyak percobaan passcode. Coba lagi dalam ${formatRateLimitWait(
      status.retryAfterMs,
    )}.`,
  };
}

/**
 * Memeriksa passcode. Kegagalan dicatat, keberhasilan menghapus riwayat
 * kegagalan. Panggil hanya dari aksi yang memang membutuhkan konfirmasi.
 */
export async function verifyAdminPasscode(input: string): Promise<PasscodeResult> {
  const status = peekRateLimit(PASSCODE_KEY, PASSCODE_RULE);
  if (!status.allowed) return lockedResult(status);

  const candidate = input.trim();
  if (candidate.length === 0) {
    return {
      ok: false,
      remainingAttempts: status.remaining,
      retryAfterMs: 0,
      error: "Masukkan passcode pengelola.",
    };
  }

  let digest: string;
  try {
    digest = await sha256Hex(candidate);
  } catch (caught) {
    return {
      ok: false,
      remainingAttempts: status.remaining,
      retryAfterMs: 0,
      error: caught instanceof Error ? caught.message : "Passcode gagal diperiksa.",
    };
  }

  if (digest === PASSCODE_HASH) {
    resetRateLimit(PASSCODE_KEY);
    return { ok: true, remainingAttempts: PASSCODE_RULE.limit, retryAfterMs: 0, error: "" };
  }

  const afterFailure = consumeRateLimit(PASSCODE_KEY, PASSCODE_RULE);
  if (!afterFailure.allowed) return lockedResult(afterFailure);

  const remaining = afterFailure.remaining;
  return {
    ok: false,
    remainingAttempts: remaining,
    retryAfterMs: 0,
    error:
      remaining > 0
        ? `Passcode belum tepat. Sisa ${remaining} percobaan.`
        : "Passcode belum tepat. Gerbang passcode dikunci sementara.",
  };
}

/** Membaca status kunci tanpa mencatat percobaan (untuk tampilan). */
export function getPasscodeGateStatus(): RateLimitStatus {
  return peekRateLimit(PASSCODE_KEY, PASSCODE_RULE);
}
