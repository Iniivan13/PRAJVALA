export const LOCALES = ["id", "en", "ko", "ru"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";

export const LOCALE_STORAGE_KEY = "prajvala:locale:v1";

/** Nama bahasa ditulis dalam bahasa aslinya agar mudah dikenali. */
export const LOCALE_NAMES: Record<Locale, string> = {
  id: "Bahasa Indonesia",
  en: "English",
  ko: "한국어",
  ru: "Русский",
};

export const LOCALE_SHORT: Record<Locale, string> = {
  id: "ID",
  en: "EN",
  ko: "KO",
  ru: "RU",
};

export const LOCALE_HTML_LANG: Record<Locale, string> = {
  id: "id",
  en: "en",
  ko: "ko",
  ru: "ru",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function readStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function storeLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // localStorage bisa gagal pada mode privat; bahasa tetap berlaku di sesi ini.
  }
}