"use client";

import Link from "next/link";
import { Bot, Send, Sparkles, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useDataMode } from "@/components/providers/data-mode-provider";
import { useLanguage } from "@/components/providers/language-context";
import { useRegion } from "@/components/providers/region-provider";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
} from "@/lib/rate-limit";
import { cn } from "@/lib/utils";

/**
 * Widget tanya-jawab PRAJVALA.
 *
 * Panel bersifat non-modal: pengguna tetap dapat membaca halaman di belakangnya.
 * Karena itu fokus tidak dikunci, tetapi Escape menutup panel dan fokus kembali
 * ke tombol pembuka. Semua pesan dirender sebagai teks biasa (bukan HTML), jadi
 * keluaran model tidak dapat menyuntikkan markup ke halaman.
 */

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatErrorPayload {
  error?: unknown;
  code?: unknown;
}

const PANEL_ID = "prajvala-chat-panel";
const TITLE_ID = "prajvala-chat-title";
const DISCLAIMER_ID = "prajvala-chat-disclaimer";
const MAX_INPUT_CHARS = 800;

const SUGGESTIONS = [
  "Apa itu PRAJVALA?",
  "Apa bedanya mode Resmi dan Demo?",
  "Bagaimana cara mengirim laporan?",
  "Bagaimana cara membaca status proyek?",
] as const;

const ERROR_KEYS: Record<string, string> = {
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
  upstream_busy: "Asisten sedang sibuk. Coba lagi dalam beberapa saat.",
  empty_reply: "Asisten tidak menghasilkan jawaban. Silakan coba pertanyaan lain.",
};

function createSessionId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID().replace(/-/g, "");
    }
  } catch {
    // Lanjut ke cadangan.
  }
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function createMessageId(prefix: string): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // Lanjut ke cadangan.
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ChatWidget() {
  const { t } = useLanguage();
  const { mode } = useDataMode();
  const { activeRegionId, activeRegion } = useRegion();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId] = useState(createSessionId);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const helpId = useId();

  const modeLabel =
    mode === "demonstration" ? t("Mode Demonstrasi") : t("Mode Resmi");
  const regionLabel = activeRegion?.name ?? t("Semua Wilayah");

  const scrollToLatest = useCallback(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTo({
      top: log.scrollHeight,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      launcherRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  useEffect(() => {
    scrollToLatest();
  }, [messages, loading, error, scrollToLatest]);

  const closePanel = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus({ preventScroll: true });
  }, []);

  const clearConversation = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setInput("");
    setError(null);
    setLoading(false);
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(
    async (rawText?: string) => {
      const text = (rawText ?? input).trim();
      if (!text || loading) return;

      if (text.length > MAX_INPUT_CHARS) {
        setError(ERROR_KEYS.too_long);
        return;
      }

      const clientLimit = checkRateLimit("chat", RATE_LIMIT_POLICIES.chat);
      if (clientLimit) {
        setError(clientLimit);
        return;
      }

      const userMessage: ChatMessage = {
        id: createMessageId("u"),
        role: "user",
        content: text,
      };
      const history = [...messages, userMessage].slice(-8);
      setMessages(history);
      setInput("");
      setError(null);
      setLoading(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            context: {
              mode,
              regionId: activeRegionId,
              locale: document.documentElement.lang || "id",
            },
            messages: history.map(({ role, content }) => ({ role, content })),
          }),
          signal: controller.signal,
        });

        const payload: unknown = await response.json().catch(() => null);
        const data =
          typeof payload === "object" && payload !== null
            ? (payload as ChatErrorPayload)
            : null;

        if (!response.ok) {
          const code = typeof data?.code === "string" ? data.code : "";
          const fallback =
            typeof data?.error === "string" && data.error
              ? data.error
              : "Asisten sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.";
          setError(ERROR_KEYS[code] ?? fallback);
          return;
        }

        const reply =
          typeof (data as { reply?: unknown } | null)?.reply === "string"
            ? (data as { reply: string }).reply.trim()
            : "";

        if (!reply) {
          setError(ERROR_KEYS.empty_reply);
          return;
        }

        setMessages((current) => [
          ...current,
          {
            id: createMessageId("a"),
            role: "assistant",
            content: reply,
          },
        ]);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          "Asisten sedang tidak dapat dihubungi. Periksa koneksi lalu coba lagi.",
        );
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setLoading(false);
      }
    },
    [activeRegionId, input, loading, messages, mode, sessionId],
  );

  const isEmpty = messages.length === 0;

  return (
    <>
      {open ? (
        <section
          id={PANEL_ID}
          role="dialog"
          aria-labelledby={TITLE_ID}
          aria-describedby={DISCLAIMER_ID}
          className="fixed inset-x-2 bottom-[calc(13rem+env(safe-area-inset-bottom))] z-30 flex h-[min(58dvh,460px)] max-h-[calc(100dvh-15.5rem)] flex-col border-4 border-pixel-line bg-pixel-cream shadow-panel sm:inset-x-auto sm:right-2 sm:w-[420px] lg:bottom-[10.5rem] lg:right-6 lg:h-[min(600px,calc(100dvh-12rem))] lg:max-h-none lg:w-[392px]"
        >
          <header className="flex items-start gap-2 border-b-4 border-pixel-line bg-pixel-panel px-2.5 py-2">
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line shadow-chip"
            >
              <Bot size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id={TITLE_ID}
                className="whitespace-nowrap font-pixel text-[8px] uppercase leading-[1.7] text-pixel-line min-[380px]:text-[9px]"
              >
                {t("Asisten PRAJVALA")}
              </h2>
              <p className="mt-0.5 text-[10px] leading-snug text-pixel-ink/80">
                {modeLabel}
                <span className="hidden min-[380px]:inline">
                  {" · "}
                  {regionLabel}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={clearConversation}
              disabled={isEmpty && !error}
              aria-label={t("Hapus percakapan")}
              title={t("Hapus percakapan")}
              className="grid h-10 w-10 shrink-0 place-items-center border-[3px] border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={closePanel}
              aria-label={t("Tutup asisten PRAJVALA")}
              className="grid h-10 w-10 shrink-0 place-items-center border-[3px] border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </header>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label={t("Percakapan dengan asisten")}
            aria-busy={loading}
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-pixel-cream px-2.5 py-3 [scrollbar-gutter:stable] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-pixel-sun sm:px-3"
          >
            {isEmpty ? (
              <div className="border-[3px] border-pixel-line bg-white p-2.5 shadow-chip">
                <p className="font-retro text-[17px] leading-tight text-pixel-line">
                  {t("Tanya apa saja tentang PRAJVALA.")}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-pixel-ink/80">
                  {t(
                    "Asisten ini menjelaskan fitur, mode data, wilayah, anggaran demo, proyek, laporan warga, fiskal, dan privasi.",
                  )}
                </p>
                <p className="mt-2.5 font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line">
                  {t("Coba tanyakan")}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((suggestion, index) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(t(suggestion))}
                      className={cn(
                        "min-h-9 border-2 border-pixel-line bg-white px-2 py-1.5 text-left text-[10.5px] font-semibold leading-snug text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun/60",
                        index >= 2 && "hidden min-[380px]:inline-flex",
                      )}
                    >
                      {t(suggestion)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2.5">
              {messages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <article
                    key={message.id}
                    className={cn("flex gap-1.5", isUser && "justify-end")}
                  >
                    {!isUser ? (
                      <span
                        aria-hidden="true"
                        className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-sun"
                      >
                        <Bot size={12} />
                      </span>
                    ) : null}
                    <p
                      className={cn(
                        "max-w-[85%] whitespace-pre-wrap break-words border-[3px] border-pixel-line px-2.5 py-2 text-[11.5px] leading-relaxed shadow-chip",
                        isUser
                          ? "bg-pixel-sun text-pixel-line"
                          : "bg-white text-pixel-line",
                      )}
                    >
                      <span className="sr-only">
                        {isUser ? `${t("Anda")}: ` : `${t("Asisten")}: `}
                      </span>
                      {message.content}
                    </p>
                  </article>
                );
              })}
            </div>

            {loading ? (
              <div className="mt-2.5 flex gap-1.5" role="status">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-sun"
                >
                  <Bot size={12} />
                </span>
                <span className="inline-flex items-center gap-1.5 border-[3px] border-pixel-line bg-white px-2.5 py-2 shadow-chip">
                  <span className="sr-only">{t("Asisten sedang menulis…")}</span>
                  <span
                    aria-hidden="true"
                    className="flex items-center gap-1"
                  >
                    <span className="h-1.5 w-1.5 animate-pulse bg-pixel-line" />
                    <span className="h-1.5 w-1.5 animate-pulse bg-pixel-line [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse bg-pixel-line [animation-delay:240ms]" />
                  </span>
                </span>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="mt-2.5 border-[3px] border-rose-700 bg-rose-50 px-2.5 py-2 text-[11px] leading-relaxed text-rose-950"
              >
                {error}
              </div>
            ) : null}
          </div>

          <div className="border-t-4 border-pixel-line bg-pixel-panel p-2">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
            >
              <label htmlFor={`${helpId}-input`} className="sr-only">
                {t("Tulis pertanyaan tentang PRAJVALA")}
              </label>
              <div className="flex items-end gap-1.5">
                <textarea
                  id={`${helpId}-input`}
                  ref={inputRef}
                  rows={2}
                  maxLength={MAX_INPUT_CHARS}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                  aria-describedby={DISCLAIMER_ID}
                  placeholder={t("Tulis pertanyaan tentang PRAJVALA…")}
                  className="min-h-[56px] flex-1 resize-none border-[3px] border-pixel-line bg-white px-2.5 py-2 text-[12px] leading-snug text-pixel-line placeholder:text-pixel-ink/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pixel-sun"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label={t("Kirim pesan")}
                  className="btn-primary !min-h-[56px] !px-3"
                >
                  <Send size={15} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-1 flex items-start justify-between gap-2">
                <p
                  id={DISCLAIMER_ID}
                  className="text-[9.5px] leading-snug text-pixel-ink/75"
                >
                  {t(
                    "Jawaban AI dapat keliru. Data demo bukan temuan resmi. Jangan kirim data pribadi.",
                  )}{" "}
                  <Link
                    href="/privasi"
                    className="font-semibold underline decoration-2 underline-offset-2 hover:text-pixel-line"
                  >
                    {t("Cara data diproses")}
                  </Link>
                </p>
                {input.length > 650 ? (
                  <span
                    className="shrink-0 font-mono text-[9px] text-pixel-ink/70"
                    aria-live="polite"
                  >
                    {input.length}/{MAX_INPUT_CHARS}
                  </span>
                ) : null}
              </div>
            </form>
          </div>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={
          open ? t("Tutup asisten PRAJVALA") : t("Buka asisten PRAJVALA")
        }
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "fixed right-2 z-30 inline-flex min-h-[52px] items-center gap-2 border-4 border-pixel-line px-2.5 font-pixel text-[8px] uppercase leading-[1.6] shadow-btn-sun transition-transform hover:-translate-y-0.5 bottom-[calc(9.2rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-[6.5rem]",
          open
            ? "bg-pixel-line text-pixel-sun"
            : "bg-pixel-sun text-pixel-line",
        )}
      >
        <span className="grid h-8 w-8 place-items-center" aria-hidden="true">
          {open ? <X size={18} /> : <Sparkles size={18} />}
        </span>
        <span className="hidden min-[380px]:inline">
          {open ? t("Tutup") : t("Tanya PRAJVALA")}
        </span>
      </button>
    </>
  );
}
