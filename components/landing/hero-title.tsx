"use client";

import { useLanguage } from "@/components/providers/language-context";
import type { Locale } from "@/lib/i18n/config";

const HIGHLIGHT_WORD: Record<Locale, string> = {
  id: "Rupiah",
  en: "rupiah",
  ko: "루피아",
  ru: "рупию",
};

/**
 * Judul hero memakai satu kalimat utuh agar terjemahan tidak terpotong oleh
 * markup sorotan. Kata "Rupiah" tetap dibungkus span bergaris bawah.
 */
export function HeroTitle() {
  const { locale, t } = useLanguage();
  const word = HIGHLIGHT_WORD[locale];
  const full = t("Menyinari Setiap {highlight} Anggaran Publik.", {
    highlight: word,
  });
  const index = full.indexOf(word);

  if (index === -1) return <>{full}</>;

  return (
    <>
      {full.slice(0, index)}
      <span className="relative inline-block whitespace-nowrap">
        <span className="relative z-10">{word}</span>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[0.06em] h-[0.34em] bg-pixel-sun"
        />
      </span>
      {full.slice(index + word.length)}
    </>
  );
}