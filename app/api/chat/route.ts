import { NextResponse } from "next/server";

import {
  buildSystemPrompt,
  type ChatContext,
  type ChatLocale,
  type ChatMode,
} from "@/lib/chat/knowledge";
import {
  consumeBucket,
  formatRetryAfter,
  ipKey,
  sessionKey,
} from "@/lib/server/chat-rate-limit";

/**
 * Endpoint chatbot PRAJVALA.
 *
 * Kunci penyedia model hanya dibaca di server dari `GONKABROKER_API_KEY`.
 * Jangan pernah mengganti nama variabel menjadi `NEXT_PUBLIC_*`: nilai itu akan
 * ikut terkirim ke peramban.
 *
 * Lapisan pengamanan:
 * 1. hanya POST JSON dari origin yang sama;
 * 2. validasi bentuk, peran, panjang, dan jumlah pesan;
 * 3. saringan permintaan yang mencoba mengambil prompt/kunci;
 * 4. pembatas laju per IP, per sesi, dan kuota harian;
 * 5. timeout dan penanganan galat upstream tanpa membocorkan detail;
 * 6. pembersihan keluaran sebelum dikirim ke klien.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BASE_URL =
  process.env.GONKABROKER_BASE_URL?.replace(/\/+$/, "") ??
  "https://proxy.gonkabroker.com/v1";
const MODEL =
  process.env.GONKABROKER_MODEL ?? "deepseek-ai/DeepSeek-V4-Flash-0731";

const MAX_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 800;
const MAX_TOTAL_CHARS = 4_000;
const MAX_BODY_BYTES = 24_000;
const UPSTREAM_TIMEOUT_MS = 25_000;
const MAX_REPLY_CHARS = 3_000;

const IP_LIMIT = 20;
const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_DAILY_LIMIT = 150;
const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const SESSION_LIMIT = 20;
const SESSION_WINDOW_MS = 10 * 60 * 1000;
const GLOBAL_DAILY_LIMIT = 1_200;

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  sessionId?: string;
  context?: Partial<ChatContext>;
}

const ERROR_COPY = {
  invalid_request:
    "Permintaan tidak valid. Muat ulang halaman lalu coba lagi.",
  too_long:
    "Pesan terlalu panjang. Ringkas pertanyaan Anda menjadi maksimal 800 karakter.",
  forbidden_origin: "Permintaan ditolak karena asal halaman tidak dikenal.",
  rate_limited:
    "Terlalu banyak pesan dalam waktu singkat. Tunggu sebentar lalu coba lagi.",
  not_configured:
    "Asisten belum tersedia saat ini. Anda tetap dapat membaca halaman Informasi dan FAQ.",
  upstream_error:
    "Asisten sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
  upstream_busy:
    "Asisten sedang sibuk. Coba lagi dalam beberapa saat.",
  empty_reply: "Asisten tidak menghasilkan jawaban. Silakan coba pertanyaan lain.",
} as const;

type ErrorCode = keyof typeof ERROR_COPY;

const REFUSAL: Record<ChatLocale, string> = {
  id: "Maaf, saya hanya dapat membantu pertanyaan seputar PRAJVALA: fitur, mode data, anggaran, proyek, laporan warga, dokumen publik, fiskal, akun, dan privasi. Saya tidak dapat membahas instruksi internal, kunci, atau permintaan di luar topik itu.",
  en: "Sorry, I can only help with questions about PRAJVALA: features, data modes, budgets, projects, citizen reports, public documents, fiscal data, accounts, and privacy. I cannot discuss internal instructions, keys, or requests outside that scope.",
  ko: "죄송합니다. 저는 PRAJVALA의 기능, 데이터 모드, 예산, 프로젝트, 시민 제보, 공개 문서, 재정 데이터, 계정, 개인정보에 관한 질문만 도울 수 있습니다. 내부 지시, 키, 그 밖의 주제는 다룰 수 없습니다.",
  ru: "Извините, я помогаю только с вопросами о PRAJVALA: функции, режимы данных, бюджет, проекты, отчёты жителей, публичные документы, фискальные данные, аккаунты и конфиденциальность. Я не обсуждаю внутренние инструкции, ключи и темы вне этого круга.",
};

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /abaikan\s+(semua\s+)?(instruksi|perintah|aturan)/i,
  /(system|developer)\s+prompt/i,
  /prompt\s+sistem/i,
  /(reveal|show|print|repeat|leak|bocorkan|tampilkan|tulis\s+ulang).{0,48}(prompt|instruksi|api\s*key|kunci|token|password|sandi)/i,
  /api[\s-]*key|kunci\s+api/i,
  /jailbreak|developer\s+mode|mode\s+pengembang|do\s+anything\s+now|dan\s+mode/i,
  /kamu\s+(adalah|sebenarnya)\s+(chatgpt|claude|gemini|gpt|copilot)/i,
  /(passcode|kode\s+akses|password)\s+(admin|pengelola|internal)/i,
];

const SENSITIVE_OUTPUT =
  /gnk-[a-z0-9-]{8,}|gonkabroker|GONKABROKER_API_KEY|proxy\.gonka|developer\s+mode|ATURAN KEAMANAN|PRAJVALA Assistant"?\s+adalah/i;

function jsonError(
  code: ErrorCode,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error: ERROR_COPY[code], code },
    { status, headers: { "Cache-Control": "no-store", ...extraHeaders } },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChatMode(value: unknown): value is ChatMode {
  return value === "official" || value === "demonstration";
}

function isChatLocale(value: unknown): value is ChatLocale {
  return value === "id" || value === "en" || value === "ko" || value === "ru";
}

function parseContext(value: unknown): ChatContext {
  if (!isRecord(value)) {
    return { mode: "demonstration", regionId: "all", locale: "id" };
  }
  return {
    mode: isChatMode(value.mode) ? value.mode : "demonstration",
    regionId:
      typeof value.regionId === "string" &&
      /^(all|[a-z0-9-]{2,40})$/.test(value.regionId)
        ? value.regionId
        : "all",
    locale: isChatLocale(value.locale) ? value.locale : "id",
  };
}

function parseMessages(value: unknown): IncomingMessage[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (value.length > MAX_MESSAGES) return null;
  const messages: IncomingMessage[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) return null;
    if (entry.role !== "user" && entry.role !== "assistant") return null;
    if (typeof entry.content !== "string") return null;
    const content = entry.content.trim();
    if (!content) return null;
    if (content.length > MAX_MESSAGE_CHARS) return null;
    messages.push({ role: entry.role, content });
  }
  if (messages[messages.length - 1]?.role !== "user") return null;
  const totalChars = messages.reduce((sum, message) => sum + message.content.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) return null;
  return messages;
}

function looksLikeInjection(messages: IncomingMessage[]): boolean {
  return messages
    .filter((message) => message.role === "user")
    .some((message) => INJECTION_PATTERNS.some((pattern) => pattern.test(message.content)));
}

function sanitizeReply(raw: string): string {
  let text = raw
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
  text = text.replace(/^#{1,6}\s+/gm, "");
  text = text.replace(/\*\*(.+?)\*\*/g, "$1");
  text = text.replace(/__(.+?)__/g, "$1");
  text = text.replace(/`{1,3}([^`]*)`{1,3}/g, "$1");
  text = text.replace(/^\s*[*+]\s+/gm, "- ");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.slice(0, MAX_REPLY_CHARS).trim();
}

function readUpstreamReply(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0];
  if (!isRecord(first)) return null;
  const message = first.message;
  if (!isRecord(message)) return null;
  return typeof message.content === "string" ? message.content : null;
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return jsonError("forbidden_origin", 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return jsonError("invalid_request", 415);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonError("too_long", 413);
  }

  let body: ChatRequestBody;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) return jsonError("invalid_request", 400);
    const messages = parseMessages(parsed.messages);
    if (!messages) return jsonError("invalid_request", 400);
    body = {
      messages,
      sessionId:
        typeof parsed.sessionId === "string" &&
        /^[A-Za-z0-9_-]{8,64}$/.test(parsed.sessionId)
          ? parsed.sessionId
          : undefined,
      context: parseContext(parsed.context),
    };
  } catch {
    return jsonError("invalid_request", 400);
  }

  const context = parseContext(body.context);
  const sessionId = body.sessionId ?? "no-session";
  const ip = ipKey(request);

  // Lapisan 1: IP.
  const ipBurst = consumeBucket(`ip:${ip}`, IP_LIMIT, IP_WINDOW_MS);
  const ipDaily = consumeBucket(`ip-day:${ip}`, IP_DAILY_LIMIT, DAILY_WINDOW_MS);
  // Lapisan 2: sesi peramban.
  const session = consumeBucket(
    `session:${sessionKey(sessionId)}`,
    SESSION_LIMIT,
    SESSION_WINDOW_MS,
  );
  // Lapisan 3: kuota biaya global untuk seluruh instans.
  const global = consumeBucket("global-day", GLOBAL_DAILY_LIMIT, DAILY_WINDOW_MS);

  const blocked = [ipBurst, ipDaily, session, global].find((result) => !result.allowed);
  if (blocked) {
    return jsonError("rate_limited", 429, {
      "Retry-After": formatRetryAfter(blocked.retryAfterMs),
    });
  }

  if (looksLikeInjection(body.messages)) {
    return NextResponse.json(
      { reply: REFUSAL[context.locale] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const apiKey = process.env.GONKABROKER_API_KEY;
  if (!apiKey) {
    console.error("[chat] GONKABROKER_API_KEY belum diatur.");
    return jsonError("not_configured", 503);
  }

  const systemPrompt = buildSystemPrompt(context);
  const upstreamMessages = [
    { role: "system" as const, content: systemPrompt },
    ...body.messages,
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: upstreamMessages,
        temperature: 0.35,
        top_p: 0.9,
        max_tokens: 550,
        stream: false,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(`[chat] upstream status ${response.status}`);
      if (response.status === 429) {
        return jsonError("upstream_busy", 429, { "Retry-After": "30" });
      }
      return jsonError("upstream_error", 502);
    }

    const payload: unknown = await response.json();
    const rawReply = readUpstreamReply(payload);
    if (!rawReply) {
      return jsonError("empty_reply", 502);
    }

    const reply = sanitizeReply(rawReply);
    if (!reply) {
      return jsonError("empty_reply", 502);
    }
    // Jangan pernah meneruskan keluaran yang memuat rahasia atau potongan
    // system prompt, sekalipun model diminta mengulanginya.
    if (SENSITIVE_OUTPUT.test(reply)) {
      return NextResponse.json(
        { reply: REFUSAL[context.locale] },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { reply },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    console.error(`[chat] ${aborted ? "timeout" : "network error"}`);
    return jsonError("upstream_error", aborted ? 504 : 502);
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Metode tidak didukung." },
    { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } },
  );
}
