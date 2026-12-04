"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { TranslationVars } from "@/lib/i18n/dictionaries";

export type LanguageContextValue = {
  locale: Locale;
  /** Bahasa target sedang menunggu konfirmasi pengguna. */
  pendingLocale: Locale | null;
  /** Minta ganti bahasa; dialog konfirmasi akan tampil lebih dulu. */
  requestLocale: (locale: Locale) => void;
  confirmLocale: () => void;
  cancelLocale: () => void;
  t: (source: string, vars?: TranslationVars) => string;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage harus digunakan di dalam LanguageProvider.");
  }
  return context;
}