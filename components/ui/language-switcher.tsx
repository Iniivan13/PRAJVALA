"use client";

import { Check, Globe2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useLanguage } from "@/components/providers/language-context";
import {
  LOCALE_NAMES,
  LOCALE_SHORT,
  LOCALES,
  type Locale,
} from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type LanguageSwitcherProps = {
  variant?: "compact" | "inline";
  className?: string;
  align?: "left" | "right";
  /** Gunakan menuitemradio bila pengalih berada di dalam role="menu". */
  menuItems?: boolean;
};

export function LanguageSwitcher({
  variant = "compact",
  className,
  align = "right",
  menuItems = false,
}: LanguageSwitcherProps) {
  const { locale, requestLocale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (next: Locale) => {
    setOpen(false);
    requestLocale(next);
  };

  if (variant === "inline") {
    return (
      <div
        role="group"
        aria-label={t("Pilih bahasa antarmuka")}
        data-no-translate
        className={cn("flex flex-wrap items-center gap-1.5", className)}
      >
        {LOCALES.map((option) => {
          const active = option === locale;
          return (
            <button
              key={option}
              type="button"
              role={menuItems ? "menuitemradio" : undefined}
              lang={option}
              title={LOCALE_NAMES[option]}
              aria-label={`${LOCALE_SHORT[option]} — ${LOCALE_NAMES[option]}${active ? " ✓" : ""}`}
              aria-pressed={menuItems ? undefined : active}
              aria-checked={menuItems ? active : undefined}
              onClick={() => choose(option)}
              className={cn(
                "inline-flex h-8 min-w-9 items-center justify-center border-2 border-pixel-line px-1.5 font-pixel text-[7.5px] uppercase leading-none shadow-chip transition-transform duration-100",
                active
                  ? "bg-pixel-sun text-pixel-line"
                  : "bg-white text-pixel-line hover:-translate-y-0.5 hover:bg-pixel-panel",
              )}
            >
              {LOCALE_SHORT[option]}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("Ganti bahasa")} — ${LOCALE_SHORT[locale]}, ${LOCALE_NAMES[locale]}`}
        className="inline-flex h-9 min-w-10 items-center gap-1.5 border-[3px] border-pixel-line bg-white px-2 font-pixel text-[8px] uppercase leading-none text-pixel-line shadow-chip transition-transform duration-100 hover:-translate-y-0.5 hover:bg-pixel-sun focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
      >
        <Globe2 size={12} strokeWidth={2.6} aria-hidden="true" />
        {LOCALE_SHORT[locale]}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={t("Pilih bahasa")}
          data-no-translate
          className={cn(
            "absolute top-full z-50 mt-2 w-[186px] border-4 border-pixel-line bg-white shadow-card",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {LOCALES.map((option) => {
            const active = option === locale;
            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={option}
                onClick={() => choose(option)}
                className={cn(
                  "flex min-h-10 w-full items-center justify-between gap-2 border-b-2 border-pixel-line/15 px-2.5 py-2 text-left text-[12px] font-semibold last:border-b-0",
                  active
                    ? "bg-pixel-sun text-pixel-line"
                    : "text-pixel-line hover:bg-pixel-panel",
                )}
              >
                <span className="min-w-0 truncate">{LOCALE_NAMES[option]}</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="font-pixel text-[7px] text-ink-600">
                    {LOCALE_SHORT[option]}
                  </span>
                  <Check
                    size={12}
                    strokeWidth={3}
                    aria-hidden="true"
                    className={active ? "opacity-100" : "opacity-0"}
                  />
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}