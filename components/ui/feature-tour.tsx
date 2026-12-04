"use client";

import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Compass,
  Eye,
  Info,
  Map,
  MapPin,
  MessageSquare,
  RotateCcw,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-context";
import { trapFocus } from "@/lib/focus-trap";
import { TOUR_OPEN_EVENT, type TourOpenDetail } from "@/lib/tour";
import { cn } from "@/lib/utils";

const LAUNCHER_KEY = "prajvala:tour:launcher:v1";
const PROGRESS_KEY = "prajvala:tour:progress:v1";
const EXCLUDED_PREFIXES = ["/admin", "/masuk", "/daftar"];

type TourStep = {
  key: string;
  tag: string;
  title: string;
  body: string;
  guestBody?: string;
  note?: string;
  icon: typeof Compass;
  targets?: string[];
  setup?: "account";
  final?: boolean;
};

const STEPS: TourStep[] = [
  {
    key: "welcome",
    tag: "Mulai",
    title: "Selamat datang di PRAJVALA",
    body:
      "Tur ini menyorot tombol sungguhan di layar, bukan sekadar kartu pop-up. Posisi langkah tersimpan, jadi menutup tur tidak memaksa Anda mengulang dari awal.",
    note:
      "Halaman dikunci selama tur agar klik tidak memulai ulang. Gunakan Lanjut/Kembali atau tombol panah; tekan Esc untuk keluar dan fokus keyboard tetap di dalam kartu.",
    icon: Compass,
    targets: ['[data-tour="logo"]'],
  },
  {
    key: "navigation",
    tag: "Navigasi",
    title: "Lima pintu masuk utama",
    body:
      "Beranda, Anggaran, Proyek, Laporan, dan Informasi adalah rute utama PRAJVALA. Di layar kecil, deretan tombol yang sama berpindah ke bar bawah agar selalu terjangkau.",
    note: "Tur menyorot deretan tombol yang sedang terlihat di layar Anda.",
    icon: Map,
    targets: ['[data-tour="nav"]'],
  },
  {
    key: "region",
    tag: "Wilayah",
    title: "Pilih wilayah pantau",
    body:
      "Pemilih wilayah — di header pada layar lebar, di menu Lainnya pada layar kecil, atau di puncak halaman anggaran, proyek, dan laporan — menyaring proyek, anggaran, dan laporan sesuai daerah. Pilihan “Semua wilayah” menampilkan gabungan tiga wilayah percontohan.",
    note:
      "Halaman proyek dan laporan memakai filter yang sama, sehingga angka di kedua permukaan tetap konsisten.",
    icon: MapPin,
    targets: ['[data-tour="region-picker"]', '[data-tour="more-button"]'],
  },
  {
    key: "mode",
    tag: "Sumber data",
    title: "Mode Resmi vs Mode Demo",
    body:
      "Mode Resmi adalah default: hanya data resmi dan laporan warga yang lolos moderasi. Mode Demo menampilkan dataset percontohan. Keduanya tidak pernah dicampur, dan setiap kartu membawa badge sumbernya.",
    note: "Sakelar mode ada di header dan di footer.",
    icon: Eye,
    targets: ['[data-tour="data-mode"]'],
  },
  {
    key: "account",
    tag: "Akun warga",
    title: "Identitas, laporan, dan tur",
    body:
      "Menu akun memuat nama, email, Akun saya, Laporan saya, dan tombol Tur fitur. Keluar dari akun juga ada di sini, sehingga Anda bisa membuka panduan ini lagi kapan pun dibutuhkan.",
    guestBody:
      "Masuk atau daftar untuk membuka Akun saya dan Laporan saya. Setelah masuk, menu akun juga menyimpan tombol Tur fitur agar panduan ini bisa dibuka lagi kapan pun.",
    note:
      "Tombol Tur fitur di menu akun dan menu Lainnya tidak mengubah data apa pun.",
    icon: UserRound,
    targets: [
      '[data-tour="account-menu"]',
      '[data-tour="account-button"]',
      '[data-tour="more-button"]',
      '[data-tour="signin"]',
    ],
    setup: "account",
  },
  {
    key: "budget",
    tag: "Anggaran",
    title: "Baca anggaran tanpa spin",
    body:
      "Tombol Anggaran membuka dashboard pagu, realisasi, dan item RAB. Angka yang belum tersedia ditulis “tidak tersedia”, bukan nol. Gunakan kategori dan tabel untuk menelusuri rupiah.",
    note: "Sorotan menunjukkan tombol yang akan membuka dashboard tersebut.",
    icon: Wallet,
    targets: ['[data-tour="nav-anggaran"]'],
  },
  {
    key: "projects",
    tag: "Proyek",
    title: "Periksa proyek dari peta sampai RAB",
    body:
      "Tombol Proyek membuka peta dan daftar proyek. Setiap proyek membawa foto sebelum-sesudah, progres, matriks verifikasi, dan rincian RAB dengan penanda sumbernya sendiri.",
    note: "Titik peta dan kartu proyek membuka halaman detail yang sama.",
    icon: Map,
    targets: ['[data-tour="nav-proyek"]'],
  },
  {
    key: "reports",
    tag: "Laporan warga",
    title: "Dengar catatan lapangan",
    body:
      "Tombol Laporan membuka papan laporan warga. Nama pelapor disamarkan otomatis, dan laporan bukan vonis — hanya bukti pendukung yang bisa didukung, dikoreksi, dan ditindaklanjuti.",
    note:
      "Laporan yang tampil di detail proyek juga muncul di papan laporan pada mode dan wilayah yang sama.",
    icon: MessageSquare,
    targets: ['[data-tour="nav-laporan"]'],
  },
  {
    key: "finish",
    tag: "Selesai",
    title: "Tur selesai — atur ikon TUR",
    body:
      "Itu seluruh fitur utama PRAJVALA. Sekarang pilih apakah ikon TUR mengambang harus muncul setiap kali Anda membuka situs.",
    note:
      "Tur ini tetap bisa dibuka lagi dari menu akun, menu Lainnya, atau tautan footer.",
    icon: Award,
    final: true,
  },
];

type SpotlightRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type CardLayout = {
  top: number;
  left: number;
  width: number;
};

function readLauncherHidden(): boolean {
  try {
    return window.localStorage.getItem(LAUNCHER_KEY) === "hidden";
  } catch {
    return false;
  }
}

function readProgress(): number {
  try {
    const raw = Number(window.localStorage.getItem(PROGRESS_KEY));
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(Math.trunc(raw), STEPS.length - 1));
  } catch {
    return 0;
  }
}

function saveProgress(index: number): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, String(index));
  } catch {
    // localStorage bisa gagal pada mode privat.
  }
}

function clearProgress(): void {
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // Abaikan kegagalan penyimpanan.
  }
}

function isVisible(element: HTMLElement): boolean {
  if (element.closest('[aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    Number(style.opacity) === 0
  ) {
    return false;
  }
  const rect = element.getBoundingClientRect();
  return (
    rect.width > 2 &&
    rect.height > 2 &&
    rect.bottom > 0 &&
    rect.top < window.innerHeight
  );
}

/**
 * Mencari target pertama yang benar-benar terlihat. Selector alternatif dipakai
 * untuk menangani desktop/mobile tanpa harus menduplikasi langkah.
 */
function findVisibleTargets(selectors: string[] | undefined): HTMLElement[] {
  if (!selectors?.length) return [];
  for (const selector of selectors) {
    const found = Array.from(
      document.querySelectorAll<HTMLElement>(selector),
    ).filter(isVisible);
    if (found.length > 0) return found;
  }
  return [];
}

function unionRect(elements: HTMLElement[]): DOMRect {
  const rects = elements.map((element) => element.getBoundingClientRect());
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  const right = Math.max(...rects.map((rect) => rect.right));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Tur fitur bergaya game: spotlight mengikuti tombol nyata, kartu berada di
 * dekat target, dan progres disimpan agar tur tidak mengulang dari awal.
 *
 * Overlay sengaja memblokir klik di luar kartu. Sorotan adalah petunjuk visual,
 * bukan tombol yang bisa ditekan; ini mencegah navigasi tak sengaja yang
 * membuat tur tertutup lalu dianggap mengulang.
 */
export function FeatureTour() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [layout, setLayout] = useState<CardLayout | null>(null);
  const [isNarrow, setIsNarrow] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const hasOpenedRef = useRef(false);
  const openedAccountRef = useRef(false);

  const excluded = EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  useEffect(() => {
    setMounted(true);

    const launcherHidden = readLauncherHidden();
    setHidden(launcherHidden);
    setIndex(readProgress());

    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") === "1") {
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }

    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<TourOpenDetail>).detail;
      if (detail?.restart) {
        clearProgress();
        setIndex(0);
      } else {
        setIndex(readProgress());
      }
      setOpen(true);
    };

    window.addEventListener(TOUR_OPEN_EVENT, onRequest as EventListener);
    return () => {
      window.removeEventListener(TOUR_OPEN_EVENT, onRequest as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    saveProgress(index);
  }, [index, open]);

  const close = useCallback(() => setOpen(false), []);

  const openTour = useCallback(() => {
    setIndex(readProgress());
    setOpen(true);
  }, []);

  const finish = useCallback(() => {
    clearProgress();
    setIndex(0);
    setOpen(false);
  }, []);

  const restart = useCallback(() => {
    clearProgress();
    setIndex(0);
  }, []);

  const setLauncherPreference = useCallback((next: boolean) => {
    setHidden(!next);
    try {
      window.localStorage.setItem(
        LAUNCHER_KEY,
        next ? "shown" : "hidden",
      );
    } catch {
      // Abaikan kegagalan penyimpanan.
    }
  }, []);

  const hideLauncher = useCallback(() => {
    setLauncherPreference(false);
  }, [setLauncherPreference]);

  const next = useCallback(() => {
    setIndex((current) => Math.min(current + 1, STEPS.length - 1));
  }, []);

  const previous = useCallback(() => {
    setIndex((current) => Math.max(current - 1, 0));
  }, []);

  useEffect(() => {
    if (!open) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    hasOpenedRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((current) => Math.min(current + 1, STEPS.length - 1));
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((current) => Math.max(current - 1, 0));
        return;
      }
      trapFocus(panelRef.current, event);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Spotlight diukur ulang setiap langkah, perubahan rute, dan resize. Menu
  // akun desktop dibuka sementara agar isinya bisa disorot, lalu ditutup saat
  // langkah ditinggalkan.
  useEffect(() => {
    if (!open) return;

    const step = STEPS[index];
    let cancelled = false;
    const timers: number[] = [];

    if (step.setup === "account") {
      const accountButton = document.querySelector<HTMLButtonElement>(
        '[data-tour="account-button"]',
      );
      if (accountButton && window.innerWidth >= 1024) {
        if (accountButton.getAttribute("aria-expanded") !== "true") {
          accountButton.click();
        }
        openedAccountRef.current = true;
      }
    }

    const measure = () => {
      if (cancelled) return;

      const targets = findVisibleTargets(step.targets);
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      setIsNarrow(viewportWidth < 1024);

      if (targets.length === 0) {
        setSpotlight(null);
        setLayout(null);
        return;
      }

      const raw = unionRect(targets);
      const padding = 6;
      const top = Math.max(0, raw.top - padding);
      const left = Math.max(0, raw.left - padding);
      const right = Math.min(viewportWidth, raw.right + padding);
      const bottom = Math.min(viewportHeight, raw.bottom + padding);

      if (right - left < 8 || bottom - top < 8) {
        setSpotlight(null);
        setLayout(null);
        return;
      }

      setSpotlight({
        top,
        left,
        width: right - left,
        height: bottom - top,
      });

      if (viewportWidth < 1024) {
        setLayout(null);
        return;
      }

      const cardWidth = Math.min(420, viewportWidth - 32);
      const cardHeight = Math.min(
        panelRef.current?.offsetHeight ?? 360,
        viewportHeight - 32,
      );
      const gap = 16;

      const centeredLeft = clamp(
        raw.left + raw.width / 2 - cardWidth / 2,
        16,
        viewportWidth - cardWidth - 16,
      );
      const middleLeft = clamp(
        viewportWidth / 2 - cardWidth / 2,
        16,
        viewportWidth - cardWidth - 16,
      );
      const sideTop = clamp(raw.top, 16, viewportHeight - cardHeight - 16);

      let cardTop: number;
      let cardLeft: number;

      if (viewportHeight - bottom - gap >= cardHeight) {
        cardTop = bottom + gap;
        cardLeft = centeredLeft;
      } else if (top - gap >= cardHeight) {
        cardTop = top - gap - cardHeight;
        cardLeft = centeredLeft;
      } else if (left - gap >= cardWidth) {
        cardTop = sideTop;
        cardLeft = left - gap - cardWidth;
      } else if (viewportWidth - right - gap >= cardWidth) {
        cardTop = sideTop;
        cardLeft = right + gap;
      } else {
        cardTop = viewportHeight / 2 - cardHeight / 2;
        cardLeft = middleLeft;
      }

      setLayout({
        top: Math.round(cardTop),
        left: Math.round(cardLeft),
        width: cardWidth,
      });
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    timers.push(window.setTimeout(measure, 80));
    timers.push(window.setTimeout(measure, 220));
    timers.push(window.setTimeout(measure, 420));
    window.addEventListener("resize", measure);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("resize", measure);
      if (openedAccountRef.current) {
        const accountButton = document.querySelector<HTMLButtonElement>(
          '[data-tour="account-button"]',
        );
        if (accountButton?.getAttribute("aria-expanded") === "true") {
          accountButton.click();
        }
        openedAccountRef.current = false;
      }
    };
  }, [index, open, pathname, user?.id]);

  useEffect(() => {
    if (open || !hasOpenedRef.current) return;
    hasOpenedRef.current = false;

    const timer = window.setTimeout(() => {
      if (launcherRef.current?.isConnected) {
        launcherRef.current.focus();
      } else if (previouslyFocusedRef.current?.isConnected) {
        previouslyFocusedRef.current.focus();
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [open]);

  if (!mounted || excluded) return null;

  const step = STEPS[index];
  const StepIcon = step.icon;
  const isLast = index === STEPS.length - 1;
  const body = step.key === "account" && !user ? (step.guestBody ?? step.body) : step.body;
  const cardStyle: CSSProperties | undefined =
    !isNarrow && layout
      ? { top: layout.top, left: layout.left, width: layout.width }
      : undefined;

  return createPortal(
    <>
      {!open && !hidden ? (
        <div className="tour-launcher fixed z-50">
          <div className="relative">
            <button
              ref={launcherRef}
              type="button"
              onClick={openTour}
              aria-label={t("Buka tur fitur PRAJVALA")}
              aria-haspopup="dialog"
              className="group flex h-14 w-14 flex-col items-center justify-center gap-0.5 border-4 border-pixel-line bg-pixel-sun text-pixel-line shadow-panel transition-transform duration-150 hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
            >
              <Compass size={18} strokeWidth={2.4} aria-hidden="true" />
              <span className="font-pixel text-[6.5px] uppercase leading-none">
                {t("Tur")}
              </span>
            </button>
            <button
              type="button"
              onClick={hideLauncher}
              aria-label={t("Sembunyikan ikon tur fitur")}
              title={t("Sembunyikan ikon tur")}
              className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center border-2 border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-rose-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
            >
              <X size={11} strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {open ? (
        <>
          {/* Shield transparan: memblokir klik ke halaman di bawah sorotan. */}
          <div className="fixed inset-0 z-[94]" aria-hidden="true" />

          {spotlight ? (
            <>
              <div
                className="tour-dim pointer-events-none fixed left-0 top-0 z-[95]"
                style={{ width: "100%", height: spotlight.top }}
                aria-hidden="true"
              />
              <div
                className="tour-dim pointer-events-none fixed bottom-0 left-0 z-[95]"
                style={{
                  top: spotlight.top + spotlight.height,
                  width: "100%",
                }}
                aria-hidden="true"
              />
              <div
                className="tour-dim pointer-events-none fixed left-0 z-[95]"
                style={{
                  top: spotlight.top,
                  width: spotlight.left,
                  height: spotlight.height,
                }}
                aria-hidden="true"
              />
              <div
                className="tour-dim pointer-events-none fixed right-0 z-[95]"
                style={{
                  top: spotlight.top,
                  left: spotlight.left + spotlight.width,
                  height: spotlight.height,
                }}
                aria-hidden="true"
              />
            </>
          ) : (
            <div className="tour-dim pointer-events-none fixed inset-0 z-[95]" aria-hidden="true" />
          )}

          {spotlight ? (
            <div
              className="tour-target-frame pointer-events-none fixed z-[96] border-[3px] border-pixel-sun"
              style={{
                top: spotlight.top,
                left: spotlight.left,
                width: spotlight.width,
                height: spotlight.height,
              }}
              aria-hidden="true"
            >
              <span className="tour-corner -left-1.5 -top-1.5" />
              <span className="tour-corner -right-1.5 -top-1.5" />
              <span className="tour-corner -bottom-1.5 -left-1.5" />
              <span className="tour-corner -bottom-1.5 -right-1.5" />
            </div>
          ) : null}

          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
            aria-describedby="tour-body"
            tabIndex={-1}
            style={cardStyle}
            className={cn(
              "fixed z-[97] flex flex-col overflow-y-auto border-4 border-pixel-line bg-pixel-cream shadow-panel",
              isNarrow
                ? "inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] max-h-[calc(100dvh-7rem)]"
                : layout
                  ? "max-h-[calc(100dvh-2rem)]"
                  : "left-1/2 top-1/2 max-h-[calc(100dvh-2rem)] w-[26rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2",
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b-4 border-pixel-line bg-pixel-panel px-3.5 py-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line">
                  <Compass size={14} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-pixel text-[7px] uppercase leading-[1.7] tracking-[0.06em] text-ink-600">
                    {t("Tur fitur")}
                  </p>
                  <p className="mt-0.5 font-pixel text-[8px] uppercase leading-[1.6] text-pixel-line">
                    {t("Langkah")} {index + 1} / {STEPS.length}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={restart}
                  aria-label={t("Mulai tur dari awal")}
                  title={t("Mulai dari awal")}
                  className="grid h-9 w-9 place-items-center border-2 border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
                >
                  <RotateCcw size={13} strokeWidth={2.4} aria-hidden="true" />
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label={t("Tutup tur fitur")}
                  className="grid h-9 w-9 place-items-center border-2 border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-rose-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
                >
                  <X size={15} strokeWidth={2.6} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="px-4 py-4 sm:px-5 sm:py-5" aria-live="polite">
              {step.final ? (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="grid h-12 w-12 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line shadow-chip">
                      <Award size={23} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="inline-flex border-2 border-pixel-line bg-white px-1.5 py-0.5 font-pixel text-[6.5px] uppercase leading-[1.6] text-pixel-line">
                        {t(step.tag)}
                      </span>
                      <h2
                        id="tour-title"
                        className="mt-1.5 font-pixel text-[13px] uppercase leading-[1.8] text-pixel-line sm:text-[15px]"
                      >
                        {t(step.title)}
                      </h2>
                    </div>
                  </div>

                  <p id="tour-body" className="mt-3 text-[12px] leading-relaxed text-pixel-ink/85">
                    {t(body)}
                  </p>

                  <label className="mt-3 flex cursor-pointer items-start gap-2.5 border-[3px] border-pixel-line bg-white p-3 shadow-chip">
                    <input
                      type="checkbox"
                      checked={hidden}
                      onChange={(event) =>
                        setLauncherPreference(!event.target.checked)
                      }
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 border-pixel-line bg-white text-pixel-line peer-checked:bg-pixel-sun peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-pixel-line"
                    >
                      <Check
                        size={12}
                        strokeWidth={3}
                        className={hidden ? "opacity-100" : "opacity-0"}
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-pixel text-[7.5px] uppercase leading-[1.8] text-pixel-line">
                        {t("Jangan tampilkan ikon TUR setiap membuka situs")}
                      </span>
                      <span className="mt-1 block text-[10.5px] leading-relaxed text-pixel-ink/70">
                        {t(
                          "Centang jika tidak ingin ikon mengambang muncul. Tur tetap bisa dibuka dari menu akun, menu Lainnya, atau tautan footer.",
                        )}
                      </span>
                    </span>
                  </label>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={restart}
                      className="inline-flex min-h-10 items-center gap-1.5 border-2 border-pixel-line bg-white px-2.5 py-1 font-pixel text-[7px] uppercase leading-[1.6] text-pixel-line shadow-chip hover:bg-pixel-sun"
                    >
                      <RotateCcw size={11} aria-hidden="true" />
                      {t("Mulai ulang tur")}
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[9.5px] text-pixel-ink/60">
                      <BookOpen size={11} aria-hidden="true" />
                      {t("Panduan bisa dibuka lagi kapan saja")}
                    </span>
                  </div>

                  {step.note ? (
                    <p className="mt-3 flex items-start gap-1.5 border-l-4 border-pixel-sun bg-white/70 px-2.5 py-2 text-[10.5px] leading-relaxed text-pixel-ink/75">
                      <Info
                        size={11}
                        className="mt-0.5 shrink-0 text-pixel-line"
                        aria-hidden="true"
                      />
                      {t(step.note)}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="grid h-12 w-12 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line shadow-chip">
                      <StepIcon size={22} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="inline-flex border-2 border-pixel-line bg-white px-1.5 py-0.5 font-pixel text-[6.5px] uppercase leading-[1.6] text-pixel-line">
                        {t(step.tag)}
                      </span>
                      <h2
                        id="tour-title"
                        className="mt-1.5 font-pixel text-[13px] uppercase leading-[1.8] text-pixel-line sm:text-[15px]"
                      >
                        {t(step.title)}
                      </h2>
                    </div>
                  </div>

                  <p id="tour-body" className="mt-3 text-[12px] leading-relaxed text-pixel-ink/85">
                    {t(body)}
                  </p>

                  {step.note ? (
                    <p className="mt-3 flex items-start gap-1.5 border-l-4 border-pixel-sun bg-white/70 px-2.5 py-2 text-[10.5px] leading-relaxed text-pixel-ink/75">
                      <Info
                        size={11}
                        className="mt-0.5 shrink-0 text-pixel-line"
                        aria-hidden="true"
                      />
                      {t(step.note)}
                    </p>
                  ) : null}
                </div>
              )}
            </div>

            <div className="border-t-[3px] border-pixel-line/20 bg-white/50 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="hidden flex-1 flex-wrap items-center gap-1 min-[340px]:flex"
                >
                  {STEPS.map((item, pip) => (
                    <span
                      key={item.key}
                      className={cn(
                        "h-2 w-2 border-2 border-pixel-line",
                        pip < index
                          ? "bg-pixel-line"
                          : pip === index
                            ? "bg-pixel-sun"
                            : "bg-white",
                      )}
                    />
                  ))}
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={previous}
                    disabled={index === 0}
                    aria-label={t("Langkah sebelumnya")}
                    className="inline-flex min-h-9 items-center gap-1 border-2 border-pixel-line bg-white px-2 py-1 font-pixel text-[7px] uppercase leading-[1.6] text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                  >
                    <ArrowLeft size={11} aria-hidden="true" />
                    <span className="hidden min-[380px]:inline">{t("Kembali")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={isLast ? finish : next}
                    className="inline-flex min-h-9 items-center gap-1 border-2 border-pixel-line bg-pixel-sun px-2.5 py-1 font-pixel text-[7px] uppercase leading-[1.6] text-pixel-line shadow-chip transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
                  >
                    {isLast ? (
                      <>
                        <Check size={11} aria-hidden="true" />
                        {t("Selesai")}
                      </>
                    ) : (
                      <>
                        {t("Lanjut")}
                        <ArrowRight size={11} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>,
    document.body,
  );
}