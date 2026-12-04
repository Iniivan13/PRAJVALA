import { DEFAULT_LOCALE, type Locale } from "./config";
import { manualDictionary } from "./manual";

type Dictionary = Record<string, string>;

/**
 * Kamus mesin dimuat terpisah per bahasa agar bundle awal tetap ringan.
 * Sebelum chunk selesai dimuat, terjemahan manual sudah aktif lebih dulu.
 */
const MACHINE: Partial<Record<Locale, Dictionary>> = {};
const LOADING: Partial<Record<Locale, Promise<void>>> = {};
const MERGED: Partial<Record<Locale, Dictionary>> = {};

const LOADERS: Record<"en" | "ko" | "ru", () => Promise<{ default: Dictionary }>> = {
  en: () => import("./dom-en.json"),
  ko: () => import("./dom-ko.json"),
  ru: () => import("./dom-ru.json"),
};

const MANUAL: Record<Locale, Dictionary> = {
  id: {},
  en: manualDictionary("en"),
  ko: manualDictionary("ko"),
  ru: manualDictionary("ru"),
};

export function getDictionary(locale: Locale): Dictionary {
  if (locale === "id") return MANUAL.id;
  if (!MERGED[locale]) {
    MERGED[locale] = { ...(MACHINE[locale] ?? {}), ...MANUAL[locale] };
  }
  return MERGED[locale] as Dictionary;
}

export function isDictionaryLoaded(locale: Locale): boolean {
  return locale === "id" || Boolean(MACHINE[locale]);
}

/**
 * Memuat kamus mesin untuk satu bahasa. Aman dipanggil berkali-kali.
 */
export function loadDictionary(locale: Locale): Promise<void> {
  if (locale === "id" || MACHINE[locale]) return Promise.resolve();
  if (LOADING[locale]) return LOADING[locale] as Promise<void>;

  const loader = LOADERS[locale as "en" | "ko" | "ru"];
  const promise = loader()
    .then((module) => {
      MACHINE[locale] = module.default;
      delete MERGED[locale];
    })
    .finally(() => {
      delete LOADING[locale];
    });

  LOADING[locale] = promise;
  return promise;
}

export type TranslationVars = Record<string, string | number>;

export function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}

/**
 * Menerjemahkan teks sumber berbahasa Indonesia. Bila tidak ada padanan,
 * teks Indonesia dikembalikan apa adanya supaya konten tidak pernah kosong.
 */
export function translate(
  source: string,
  locale: Locale,
  vars?: TranslationVars,
): string {
  if (!source || locale === "id") return interpolate(source, vars);
  const dictionary = getDictionary(locale);
  const value = dictionary[source];
  return interpolate(value ?? source, vars);
}

export function hasTranslation(source: string, locale: Locale): boolean {
  if (locale === DEFAULT_LOCALE) return true;
  return Object.prototype.hasOwnProperty.call(getDictionary(locale), source);
}