"use client";

import { useEffect } from "react";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type TextState = {
  original: string;
  applied: string;
};

type AttrState = {
  original: string;
  applied: string;
};

const SKIP_SELECTOR = [
  "script",
  "style",
  "noscript",
  "code",
  "pre",
  "textarea",
  "svg",
  "[data-no-translate]",
  "[contenteditable='true']",
].join(", ");

const TRANSLATED_ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;

const textState = new WeakMap<Text, TextState>();
const attrState = new WeakMap<Element, Map<string, AttrState>>();

function whitespace(raw: string): { lead: string; trail: string } {
  const lead = raw.match(/^\s*/)?.[0] ?? "";
  const trail = raw.match(/\s*$/)?.[0] ?? "";
  return { lead, trail };
}

function shouldSkipText(node: Text): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest(SKIP_SELECTOR)) return true;
  return false;
}

function translateTextNode(node: Text, dictionary: Record<string, string>, locale: Locale): void {
  const current = node.nodeValue ?? "";
  if (!current.trim()) return;

  let state = textState.get(node);
  if (!state) {
    state = { original: current, applied: current };
    textState.set(node, state);
  } else if (current !== state.applied) {
    // React (atau skrip lain) mengganti isi node; anggap teks baru sebagai sumber.
    state.original = current;
  }

  const source = state.original.trim();
  let next = state.original;

  if (locale !== "id" && source) {
    const translated = dictionary[source];
    if (translated) {
      const { lead, trail } = whitespace(state.original);
      next = `${lead}${translated}${trail}`;
    }
  }

  if (current !== next) node.nodeValue = next;
  state.applied = next;
}

function translateAttributes(
  element: Element,
  dictionary: Record<string, string>,
  locale: Locale,
): void {
  let states = attrState.get(element);
  if (!states) {
    states = new Map();
    attrState.set(element, states);
  }

  for (const name of TRANSLATED_ATTRS) {
    if (!element.hasAttribute(name)) continue;
    const current = element.getAttribute(name) ?? "";
    if (!current.trim()) continue;

    let state = states.get(name);
    if (!state) {
      state = { original: current, applied: current };
      states.set(name, state);
    } else if (current !== state.applied) {
      state.original = current;
    }

    const source = state.original.trim();
    let next = state.original;
    if (locale !== "id" && source) {
      const translated = dictionary[source];
      if (translated) {
        const { lead, trail } = whitespace(state.original);
        next = `${lead}${translated}${trail}`;
      }
    }

    if (current !== next) element.setAttribute(name, next);
    state.applied = next;
  }
}

/**
 * Lapisan penerjemah untuk halaman lama yang masih menulis teks Indonesia
 * langsung di JSX. Teks asli disimpan di WeakMap sehingga kembali ke bahasa
 * Indonesia memulihkan kalimat aslinya, bukan hasil terjemahan.
 */
export function DomTranslator({
  locale,
  version = 0,
}: {
  locale: Locale;
  /** Berubah saat chunk kamus mesin selesai dimuat. */
  version?: number;
}) {
  useEffect(() => {
    let titleSource = document.title;
    let lastTitleApplied = document.title;

    const apply = () => {
      const dictionary = getDictionary(locale);

      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      let node: Node | null = walker.nextNode();
      while (node) {
        const text = node as Text;
        if (!shouldSkipText(text)) translateTextNode(text, dictionary, locale);
        node = walker.nextNode();
      }

      for (const element of document.body.querySelectorAll<HTMLElement>(
        "[placeholder], [aria-label], [title], [alt]",
      )) {
        translateAttributes(element, dictionary, locale);
      }

      const currentTitle = document.title;
      if (currentTitle !== lastTitleApplied) titleSource = currentTitle;
      const titleNext =
        locale === "id" ? titleSource : (dictionary[titleSource] ?? titleSource);
      if (currentTitle !== titleNext) document.title = titleNext;
      lastTitleApplied = titleNext;
    };

    let timer = 0;
    const schedule = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        apply();
      }, 120);
    };

    apply();

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATED_ATTRS],
    });

    const titleObserver = new MutationObserver(schedule);
    titleObserver.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      titleObserver.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [locale, version]);

  return null;
}