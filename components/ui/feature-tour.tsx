"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Eye,
  Info,
  Landmark,
  Map,
  MapPin,
  MessageSquare,
  Wallet,
  X,
} from "lucide-react";
import { trapFocus } from "@/lib/focus-trap";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "prajvala:tour:launcher:v1";
const EXCLUDED_PREFIXES = ["/admin", "/masuk", "/daftar"];

type TourStep = {
  tag: string;
  title: string;
  body: string;
  note?: string;
  href?: string;
  hrefLabel?: string;
  icon: typeof Compass;
};

const STEPS: TourStep[] = [
  {
    tag: "Mulai",
    title: "Selamat datang di PRAJVALA",
    body:
      "PRAJVALA adalah peta terbuka anggaran dan proyek warga. Tur singkat ini menunjukkan delapan tempat penting. Pakai tombol Lanjut seperti alur game, atau tutup kapan saja.",
    note: "Tekan Esc untuk keluar. Fokus keyboard tetap berada di dalam kartu tur.",
    icon: Compass,
  },
  {
    tag: "Wilayah",
    title: "Pilih wilayah pantau",
    body:
      "Pemilih wilayah di navbar dan di tiap halaman menyaring proyek, anggaran, dan laporan sesuai daerah. Pilihan “Semua wilayah” menampilkan gabungan tiga wilayah percontohan.",
    href: "/proyek",
    hrefLabel: "Buka peta proyek",
    icon: MapPin,
  },
  {
    tag: "Sumber data",
    title: "Mode Resmi vs Mode Demo",
    body:
      "Default-nya Mode Resmi: hanya data resmi dan laporan warga yang lolos moderasi. Mode Demo menampilkan dataset percontohan. Keduanya tidak pernah dicampur, dan setiap kartu membawa badge sumbernya.",
    note: "Sakelar mode ada di navbar dan di footer.",
    icon: Eye,
  },
  {
    tag: "Anggaran",
    title: "Baca anggaran tanpa spin",
    body:
      "Dashboard anggaran memecah pagu, realisasi, dan item RAB. Angka yang belum tersedia ditulis “tidak tersedia”, bukan nol. Gunakan kategori dan tabel untuk menelusuri rupiah.",
    href: "/anggaran",
    hrefLabel: "Buka dashboard anggaran",
    icon: Wallet,
  },
  {
    tag: "Proyek",
    title: "Periksa proyek dari peta sampai RAB",
    body:
      "Klik titik atau kartu proyek untuk melihat foto sebelum-sesudah, progres, matriks verifikasi, dan rincian RAB. Setiap klaim punya penanda sumber dan status verifikasinya sendiri.",
    href: "/proyek",
    hrefLabel: "Lihat daftar proyek",
    icon: Map,
  },
  {
    tag: "Laporan warga",
    title: "Dengar catatan lapangan",
    body:
      "Papan laporan warga memuat laporan yang sudah lolos moderasi. Nama pelapor disamarkan otomatis, dan laporan bukan vonis — hanya bukti pendukung untuk ditindaklanjuti.",
    href: "/laporan",
    hrefLabel: "Buka papan laporan",
    icon: MessageSquare,
  },
  {
    tag: "Fiskal",
    title: "Cek APBD dengan sumbernya",
    body:
      "Monitor Fiskal menampilkan APBD resmi dari DJPK beserta catatan cakupan dan tanggal data. Angka fiskal tidak dicampur dengan pagu proyek percontohan.",
    href: "/fiskal",
    hrefLabel: "Buka monitor fiskal",
    icon: Landmark,
  },
  {
    tag: "Selesai",
    title: "Sekarang giliran Anda",
    body:
      "Itu seluruh fitur utama PRAJVALA. Ikon TUR mengambang bisa disembunyikan lewat tombol X kecil, lalu dibuka lagi dari tautan “Tur fitur interaktif” di footer.",
    note: "Tur ini bisa diulang kapan saja dan tidak mengubah data apa pun.",
    href: "/informasi",
    hrefLabel: "Buka pusat informasi",
    icon: BookOpen,
  },
];

/**
 * Tur fitur mengambang.
 *
 * Dua kontrol sengaja dipisah: tombol utama membuka tur, sedangkan tombol X
 * kecil menyembunyikan ikon (disimpan di localStorage). Kalau ikon sudah
 * disembunyikan, tur tetap bisa dibuka lewat tautan footer `/?tour=1`.
 */
export function FeatureTour() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const hasOpenedRef = useRef(false);
  const previousPath = useRef(pathname);
  const excluded = EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  useEffect(() => {
    setMounted(true);
    try {
      setHidden(window.localStorage.getItem(STORAGE_KEY) === "hidden");
    } catch {
      // localStorage bisa gagal pada mode privat.
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") === "1") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Abaikan kegagalan penyimpanan.
      }
      setHidden(false);
      setIndex(0);
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }, []);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    setOpen(false);
  }, [pathname]);

  const close = useCallback(() => setOpen(false), []);
  const openTour = useCallback(() => {
    setIndex(0);
    setOpen(true);
  }, []);
  const hideLauncher = useCallback(() => {
    setHidden(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "hidden");
    } catch {
      // Abaikan kegagalan penyimpanan.
    }
  }, []);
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

  // Setelah modal tertutup, launcher hasil render baru dipakai sebagai tujuan
  // fokus. Elemen yang fokus sebelum modal (launcher lama) sudah di-unmount,
  // jadi menyimpannya sebagai target akan membuat fokus jatuh ke body.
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

  return createPortal(
    <>
      {!open && !hidden ? (
        <div className="tour-launcher fixed z-50">
          <div className="relative">
            <button
              ref={launcherRef}
              type="button"
              onClick={openTour}
              aria-label="Buka tur fitur PRAJVALA"
              aria-haspopup="dialog"
              className="group flex h-14 w-14 flex-col items-center justify-center gap-0.5 border-4 border-pixel-line bg-pixel-sun text-pixel-line shadow-panel transition-transform duration-150 hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
            >
              <Compass size={18} strokeWidth={2.4} aria-hidden="true" />
              <span className="font-pixel text-[6.5px] uppercase leading-none">
                Tur
              </span>
            </button>
            <button
              type="button"
              onClick={hideLauncher}
              aria-label="Sembunyikan ikon tur fitur"
              title="Sembunyikan ikon tur"
              className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center border-2 border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-rose-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
            >
              <X size={11} strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-[95] flex items-end justify-center p-3 sm:items-center sm:p-6">
          <button
            type="button"
            onClick={close}
            aria-label="Tutup tur fitur"
            className="absolute inset-0 h-full w-full cursor-default bg-pixel-line/70 animate-fade-in motion-reduce:animate-none"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
            aria-describedby="tour-body"
            tabIndex={-1}
            className="relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[34rem] flex-col overflow-y-auto border-4 border-pixel-line bg-pixel-cream shadow-panel animate-sheet-up motion-reduce:animate-none sm:max-h-[calc(100dvh-3rem)]"
          >
            <div className="flex items-center justify-between gap-3 border-b-4 border-pixel-line bg-pixel-panel px-3.5 py-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line">
                  <Compass size={14} strokeWidth={2.4} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-pixel text-[7px] uppercase leading-[1.7] tracking-[0.06em] text-ink-600">
                    Tur fitur
                  </p>
                  <p className="mt-0.5 font-pixel text-[8px] uppercase leading-[1.6] text-pixel-line">
                    Langkah {index + 1} / {STEPS.length}
                  </p>
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Tutup tur fitur"
                className="grid h-9 w-9 shrink-0 place-items-center border-2 border-pixel-line bg-white text-pixel-line shadow-chip transition-colors hover:bg-rose-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
              >
                <X size={15} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 py-4 sm:px-5 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-sun text-pixel-line shadow-chip">
                  <StepIcon
                    size={22}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <span className="inline-flex border-2 border-pixel-line bg-white px-1.5 py-0.5 font-pixel text-[6.5px] uppercase leading-[1.6] text-pixel-line">
                    {step.tag}
                  </span>
                  <h2
                    id="tour-title"
                    className="mt-1.5 font-pixel text-[13px] uppercase leading-[1.8] text-pixel-line sm:text-[15px]"
                  >
                    {step.title}
                  </h2>
                </div>
              </div>

              <p
                id="tour-body"
                className="mt-3 text-[12px] leading-relaxed text-pixel-ink/85"
              >
                {step.body}
              </p>

              {step.note ? (
                <p className="mt-3 flex items-start gap-1.5 border-l-4 border-pixel-sun bg-white/70 px-2.5 py-2 text-[10.5px] leading-relaxed text-pixel-ink/75">
                  <Info
                    size={11}
                    className="mt-0.5 shrink-0 text-pixel-line"
                    aria-hidden="true"
                  />
                  {step.note}
                </p>
              ) : null}

              {step.href ? (
                <Link
                  href={step.href}
                  onClick={close}
                  className="btn-secondary mt-4"
                >
                  {step.hrefLabel}
                  <ArrowRight size={12} aria-hidden="true" />
                </Link>
              ) : null}
            </div>

            <div className="border-t-[3px] border-pixel-line/20 bg-white/50 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="hidden flex-1 flex-wrap gap-1 min-[360px]:flex"
                >
                  {STEPS.map((_, pip) => (
                    <span
                      key={pip}
                      className={cn(
                        "h-2.5 w-3.5 border-2 border-pixel-line",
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
                    aria-label="Langkah sebelumnya"
                    className="inline-flex min-h-9 items-center gap-1 border-2 border-pixel-line bg-white px-2 py-1 font-pixel text-[7px] uppercase leading-[1.6] text-pixel-line shadow-chip transition-colors hover:bg-pixel-sun disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                  >
                    <ArrowLeft size={11} aria-hidden="true" />
                    <span className="hidden min-[380px]:inline">Kembali</span>
                  </button>
                  <button
                    type="button"
                    onClick={isLast ? close : next}
                    className="inline-flex min-h-9 items-center gap-1 border-2 border-pixel-line bg-pixel-sun px-2.5 py-1 font-pixel text-[7px] uppercase leading-[1.6] text-pixel-line shadow-chip transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
                  >
                    {isLast ? (
                      <>
                        <Check size={11} aria-hidden="true" />
                        Selesai
                      </>
                    ) : (
                      <>
                        Lanjut
                        <ArrowRight size={11} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  );
}