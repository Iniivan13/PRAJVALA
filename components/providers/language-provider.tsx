"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Globe2, Languages, ShieldQuestion } from "lucide-react";
import { LanguageContext } from "@/components/providers/language-context";
import { DomTranslator } from "@/components/ui/dom-translator";
import { ToastHost } from "@/components/ui/toast-host";
import {
  DEFAULT_LOCALE,
  LOCALE_HTML_LANG,
  LOCALE_NAMES,
  readStoredLocale,
  storeLocale,
  type Locale,
} from "@/lib/i18n/config";
import {
  loadDictionary,
  translate,
  type TranslationVars,
} from "@/lib/i18n/dictionaries";
import { trapFocus } from "@/lib/focus-trap";
import { notify } from "@/lib/notify";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const [mounted, setMounted] = useState(false);
  const [dictionaryVersion, setDictionaryVersion] = useState(0);

  useEffect(() => {
    const stored = readStoredLocale();
    setLocale(stored);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    void loadDictionary(locale).then(() => {
      if (!cancelled) setDictionaryVersion((version) => version + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [locale, mounted]);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.lang = LOCALE_HTML_LANG[locale];
    document.documentElement.dataset.locale = locale;
  }, [locale, mounted]);

  const requestLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      setPendingLocale(next);
    },
    [locale],
  );

  const cancelLocale = useCallback(() => setPendingLocale(null), []);

  const confirmLocale = useCallback(() => {
    const next = pendingLocale;
    if (!next || next === locale) {
      setPendingLocale(null);
      return;
    }

    setLocale(next);
    storeLocale(next);
    setPendingLocale(null);

    notify({
      title: "Bahasa berhasil diubah ke {language}.",
      description:
        "Seluruh antarmuka akan berubah ke {language}. Pilihan ini tersimpan di peramban Anda.",
      vars: { language: LOCALE_NAMES[next] },
      tone: "success",
      icon: "language",
    });
  }, [locale, pendingLocale]);

  const t = useCallback(
    (source: string, vars?: TranslationVars) => translate(source, locale, vars),
    // dictionaryVersion memaksa render ulang setelah chunk kamus selesai dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, dictionaryVersion],
  );

  const value = useMemo(
    () => ({
      locale,
      pendingLocale,
      requestLocale,
      confirmLocale,
      cancelLocale,
      t,
    }),
    [locale, pendingLocale, requestLocale, confirmLocale, cancelLocale, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      <DomTranslator locale={locale} version={dictionaryVersion} />
      <ToastHost />
      {mounted && pendingLocale ? (
        <LanguageConfirmDialog
          current={locale}
          next={pendingLocale}
          onConfirm={confirmLocale}
          onCancel={cancelLocale}
        />
      ) : null}
    </LanguageContext.Provider>
  );
}

function LanguageConfirmDialog({
  current,
  next,
  onConfirm,
  onCancel,
}: {
  current: Locale;
  next: Locale;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const language = LOCALE_NAMES[next];

  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => confirmRef.current?.focus(), 30);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }
      trapFocus(panelRef.current, event);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, [onCancel]);

  const title = translate("Apakah kamu yakin untuk merubah bahasa?", current);
  const description = translate(
    "Seluruh antarmuka akan berubah ke {language}. Pilihan ini tersimpan di peramban Anda.",
    current,
    { language },
  );

  return createPortal(
    <div className="fixed inset-0 z-[92] flex items-end justify-center p-3 sm:items-center">
      <button
        type="button"
        aria-label={translate("Batal", current)}
        onClick={onCancel}
        className="absolute inset-0 h-full w-full bg-pixel-line/70"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-dialog-title"
        aria-describedby="language-dialog-description"
        data-no-translate
        className="language-dialog relative w-full max-w-[440px] border-4 border-pixel-line bg-pixel-cream shadow-panel"
      >
        <div className="flex items-center gap-3 border-b-4 border-pixel-line bg-pixel-panel px-4 py-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line">
            <Languages size={20} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-pixel text-[7px] uppercase leading-[1.8] text-ink-600">
              <Globe2 size={10} aria-hidden="true" />
              {translate("Ganti bahasa", current)}
            </p>
            <h2
              id="language-dialog-title"
              className="mt-1 font-pixel text-[11px] uppercase leading-[1.8] text-pixel-line"
            >
              {title}
            </h2>
          </div>
        </div>

        <div className="p-4">
          <p
            id="language-dialog-description"
            className="text-[12px] leading-relaxed text-pixel-ink/80"
          >
            {description}
          </p>

          <div className="mt-3 flex items-center gap-2 border-[3px] border-pixel-line bg-white px-3 py-2">
            <ShieldQuestion
              size={15}
              className="shrink-0 text-pixel-line"
              aria-hidden="true"
            />
            <p className="min-w-0 text-[11px] font-semibold text-pixel-line">
              {LOCALE_NAMES[current]} → {language}
            </p>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-10 items-center justify-center border-[3px] border-pixel-line bg-white px-3 font-pixel text-[8px] uppercase leading-[1.7] text-pixel-line shadow-chip hover:bg-pixel-panel"
            >
              {translate("Batal", current)}
            </button>
            <button
              ref={confirmRef}
              type="button"
              onClick={onConfirm}
              className="inline-flex min-h-10 items-center justify-center border-[3px] border-pixel-line bg-pixel-sun px-3 font-pixel text-[8px] uppercase leading-[1.7] text-pixel-line shadow-chip hover:bg-pixel-sun/80"
            >
              {translate("Ya, ganti bahasa", current)}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export { useLanguage } from "@/components/providers/language-context";