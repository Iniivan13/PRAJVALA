"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ImageIcon,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  ShieldCheck,
  ThumbsUp,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { useDataMode } from "@/components/providers/data-mode-provider";
import { useRegion } from "@/components/providers/region-provider";
import { ReportEngagement } from "@/components/reports/report-engagement";
import { Reveal } from "@/components/ui/reveal";
import { SourceBadge } from "@/components/ui/source-badge";
import { isPublicReport, isReportVisibleToViewer, prajvalaApi } from "@/lib/api";
import { CITIZEN_REPORTS, REGIONS, getProject, getRegion } from "@/lib/data";
import type { CitizenReport, Project, Suitability } from "@/types";
import {
  cn,
  formatDateLong,
  formatNumber,
  formatPercent,
} from "@/lib/utils";

type FilterValue = "Semua" | Suitability;

const FILTERS: { value: FilterValue; label: string; short: string }[] = [
  { value: "Semua", label: "Semua laporan", short: "Semua" },
  { value: "Sesuai Target", label: "Sesuai target", short: "Sesuai" },
  { value: "Terlambat", label: "Terlambat", short: "Terlambat" },
  { value: "Indikasi Kejanggalan", label: "Indikasi kejanggalan", short: "Kejanggalan" },
];

const SUITABILITY_TONE: Record<Suitability, string> = {
  "Sesuai Target": "bg-emerald-50 text-emerald-900",
  Terlambat: "bg-amber-50 text-amber-900",
  "Indikasi Kejanggalan": "bg-rose-50 text-rose-900",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={cn(
            "h-2 w-2 border border-pixel-line",
            star <= rating ? "bg-amber-500" : "bg-pixel-panel",
          )}
        />
      ))}
    </span>
  );
}

/**
 * Citizen report board.
 *
 * Two data sets are kept separate on purpose:
 * - Mode Resmi  → only live reports from Firestore that already passed moderation.
 * - Mode Demo   → only the seeded demonstration reports.
 *
 * They are never merged, so a demo card can never be mistaken for a citizen
 * report. Counters are computed at render time from the active set.
 */
export function ReportsBoard() {
  const { activeRegionId, summary } = useRegion();
  const { user, isAdmin } = useAuth();
  const { isDemonstration, isHydrated: modeHydrated, setMode } = useDataMode();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterValue>("Semua");
  const [liveReports, setLiveReports] = useState<CitizenReport[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [liveError, setLiveError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLiveLoading(true);
    setLiveError("");

    prajvalaApi
      .getAllReports(user?.id)
      .then((stored) => {
        if (cancelled) return;
        const feed = stored
          .map((item) => prajvalaApi.toFeedItem(item, user?.id))
          .filter((report) => isReportVisibleToViewer(report, isAdmin));
        // Laporan asli tetap dimuat di Mode Demo hanya untuk menghitung
        // pengingat. `baseReports` memastikan dataset itu tidak pernah tampil
        // bercampur dengan laporan percontohan.
        setLiveReports(feed);
      })
      .catch(() => {
        if (cancelled) return;
        setLiveError(
          "Laporan warga belum dapat dimuat. Periksa koneksi lalu muat ulang halaman.",
        );
      })
      .finally(() => {
        if (!cancelled) setLiveLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isDemonstration, user?.id, isAdmin]);

  const baseReports = useMemo(
    () => (isDemonstration ? [...liveReports, ...CITIZEN_REPORTS] : liveReports),
    [isDemonstration, liveReports],
  );

  const reports = useMemo(() => {
    const withProject = baseReports
      .map((report) => ({
        report,
        project: getProject(report.projectId),
      }))
      .filter(
        (entry): entry is { report: CitizenReport; project: Project } =>
          Boolean(entry.project),
      );

    const scoped =
      activeRegionId === "all"
        ? withProject
        : withProject.filter(
            (entry) =>
              (entry.report.regionId || entry.project.regionId) === activeRegionId,
          );

    return scoped.sort(
      (a, b) =>
        new Date(b.report.createdAt).getTime() - new Date(a.report.createdAt).getTime(),
    );
  }, [activeRegionId, baseReports]);

  const officialCountInScope = useMemo(() => {
    if (!isDemonstration) return 0;
    const withProject = liveReports
      .map((report) => ({ report, project: getProject(report.projectId) }))
      .filter(
        (entry): entry is { report: CitizenReport; project: Project } =>
          Boolean(entry.project),
      );
    const scoped =
      activeRegionId === "all"
        ? withProject
        : withProject.filter(
            (entry) =>
              (entry.report.regionId || entry.project.regionId) === activeRegionId,
          );
    return scoped.filter((entry) => isPublicReport(entry.report)).length;
  }, [activeRegionId, isDemonstration, liveReports]);

  const counts: Record<FilterValue, number> = useMemo(
    () => ({
      Semua: reports.length,
      "Sesuai Target": reports.filter((entry) => entry.report.suitability === "Sesuai Target")
        .length,
      Terlambat: reports.filter((entry) => entry.report.suitability === "Terlambat").length,
      "Indikasi Kejanggalan": reports.filter(
        (entry) => entry.report.suitability === "Indikasi Kejanggalan",
      ).length,
    }),
    [reports],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return reports.filter(({ report, project }) => {
      const matchesFilter = filter === "Semua" || report.suitability === filter;
      if (!matchesFilter) return false;
      if (normalized.length === 0) return true;
      return [report.author, report.comment, project.name, project.location.district]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [reports, filter, query]);

  const totalUpvotes = reports.reduce((sum, entry) => sum + entry.report.upvotes, 0);
  const verifiedCount = reports.filter((entry) => isPublicReport(entry.report)).length;
  const sourceLabel = isDemonstration
    ? liveReports.length > 0
      ? "demo + warga asli"
      : "dataset demo"
    : "Firestore";

  const stats = [
    {
      label: "Laporan tampil",
      value: modeHydrated && liveLoading && !isDemonstration ? "…" : formatNumber(reports.length),
      hint: `${formatNumber(verifiedCount)} lolos moderasi · ${sourceLabel}`,
      icon: MessageSquare,
      tone: "bg-pixel-sun text-pixel-line",
    },
    {
      label: "Sesuai target",
      value:
        counts.Semua > 0
          ? formatPercent((counts["Sesuai Target"] / counts.Semua) * 100)
          : "—",
      hint:
        counts.Semua > 0
          ? `${formatNumber(counts["Sesuai Target"])} laporan`
          : "belum ada laporan",
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-900",
    },
    {
      label: "Perlu tindak lanjut",
      value: formatNumber(counts["Indikasi Kejanggalan"] + counts.Terlambat),
      hint: "terlambat atau kejanggalan",
      icon: AlertTriangle,
      tone: "bg-rose-100 text-rose-900",
    },
    {
      label: "Dukungan warga",
      value: formatNumber(totalUpvotes),
      hint: "dukungan, bukan bukti penyelesaian",
      icon: ThumbsUp,
      tone: "bg-navy-soft text-navy",
    },
  ];

  const hasFilters = filter !== "Semua" || query.trim().length > 0;
  const reset = () => {
    setFilter("Semua");
    setQuery("");
  };

  const openOfficialMode = () => {
    reset();
    setMode("official");
    window.setTimeout(() => {
      const section = document.getElementById("papan-laporan");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }, 140);
  };

  return (
    <div id="papan-laporan" className="container-page scroll-mt-24 py-8 sm:py-10">
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="border-4 border-pixel-line bg-white p-3.5 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <p className="font-pixel text-[6.5px] uppercase leading-[1.7] text-ink-600">
                {stat.label}
              </p>
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center border-2 border-pixel-line",
                  stat.tone,
                )}
              >
                <stat.icon size={12} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-pixel text-[12px] leading-[1.5] text-pixel-line">
              {stat.value}
            </p>
            <p className="mt-1 text-[9.5px] leading-snug text-pixel-ink/70">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex border-2 border-pixel-line bg-pixel-sun px-2 py-0.5 font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line shadow-chip">
              Papan laporan warga
            </span>
            <SourceBadge
              source={isDemonstration ? "demonstration" : "citizen_submitted"}
            />
          </div>
          <h2 className="mt-2 font-pixel text-[16px] uppercase leading-[1.8] text-pixel-line sm:text-[19px]">
            Catatan lapangan dari warga.
          </h2>
          <p className="mt-2.5 font-retro text-[17px] leading-snug text-pixel-ink/85">
            {activeRegionId === "all"
              ? `Gabungan laporan dari ${REGIONS.length} wilayah percontohan.`
              : `Laporan warga untuk ${summary.name}.`}{" "}
            Setiap laporan adalah bukti pendukung, bukan vonis.
          </p>
        </div>

        <label className="relative block w-full lg:w-[330px]">
          <span className="sr-only">Cari laporan warga</span>
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pixel-line/85"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, proyek, atau isi laporan…"
            className="h-11 w-full border-2 border-pixel-line bg-white pl-9 pr-9 text-[12px] text-pixel-line shadow-inset-field outline-none placeholder:text-ink-500 focus:border-pixel-wood-cta"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center border border-pixel-line/40 text-pixel-line hover:bg-pixel-sun"
            >
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
        </label>
      </div>

      {isDemonstration && officialCountInScope > 0 ? (
        <div className="mt-4 flex flex-col gap-3 border-4 border-pixel-line bg-emerald-50 px-3.5 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-emerald-950">
            <BadgeCheck
              size={14}
              className="mt-0.5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              <strong className="font-bold">
                {formatNumber(officialCountInScope)} laporan warga asli
              </strong>{" "}
              untuk wilayah ini tidak digabung ke Mode Demo agar dataset
              percontohan tetap terpisah.
            </span>
          </p>
          <button
            type="button"
            onClick={openOfficialMode}
            className="btn-secondary shrink-0"
          >
            Buka Mode Resmi
          </button>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 border-2 border-pixel-line px-2.5 py-1 font-pixel text-[7px] uppercase leading-[1.6] shadow-chip transition-transform",
                active
                  ? "bg-pixel-line text-pixel-sun"
                  : "bg-white text-pixel-line hover:bg-pixel-sun",
              )}
            >
              {option.short}
              <span
                className={cn(
                  "border px-1 text-[9px] font-bold",
                  active
                    ? "border-pixel-cream/40 text-pixel-cream"
                    : "border-pixel-line/30 text-pixel-line",
                )}
              >
                {counts[option.value]}
              </span>
            </button>
          );
        })}
        {hasFilters ? (
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-9 items-center gap-1 border-2 border-transparent px-2 py-1 font-pixel text-[7px] uppercase text-pixel-ink/75 hover:border-pixel-line hover:text-pixel-line"
          >
            <RotateCcw size={10} aria-hidden="true" />
            Reset
          </button>
        ) : null}
        <span className="ml-auto hidden items-center gap-1.5 text-[10px] text-pixel-ink/70 sm:flex">
          <Users size={11} aria-hidden="true" />
          {formatNumber(filtered.length)} dari {formatNumber(reports.length)} laporan
        </span>
      </div>

      {!isDemonstration && modeHydrated && liveLoading ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2" aria-live="polite">
          <div className="h-52 animate-pulse border-4 border-pixel-line bg-white" />
          <div className="h-52 animate-pulse border-4 border-pixel-line bg-white" />
          <p className="sr-only">Memuat laporan warga dari Firestore…</p>
        </div>
      ) : !isDemonstration && liveError ? (
        <div className="mt-5 border-4 border-pixel-line bg-rose-50 px-4 py-3">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-rose-900">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            {liveError}
          </p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {filtered.map(({ report, project }, index) => {
            const region = getRegion(project.regionId);
            return (
              <Reveal key={report.id} className="h-full" delay={Math.min(index, 5) * 70}>
              <article
                className="flex h-full flex-col border-4 border-pixel-line bg-white shadow-card transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3 border-b-[3px] border-pixel-line/20 px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-wood-cta font-pixel text-[8px] text-pixel-cream">
                      {report.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-bold text-pixel-line">
                        <span className="truncate">{report.author}</span>
                        {isDemonstration && report.source === "firebase" ? (
                          <span className="inline-flex items-center gap-0.5 border border-pixel-line bg-sky-50 px-1 py-0.5 text-[9px] font-semibold text-sky-900">
                            <BadgeCheck size={9} aria-hidden="true" />
                            Warga asli
                          </span>
                        ) : null}
                        {isPublicReport(report) ? (
                          <span className="inline-flex items-center gap-0.5 border border-pixel-line bg-emerald-50 px-1 py-0.5 text-[9px] font-semibold text-emerald-900">
                            <BadgeCheck size={9} aria-hidden="true" />
                            Lolos moderasi
                          </span>
                        ) : report.moderationStatus === "flagged" ? (
                          <span className="inline-flex items-center gap-0.5 border border-pixel-line bg-rose-50 px-1 py-0.5 text-[9px] font-semibold text-rose-900">
                            <AlertTriangle size={9} aria-hidden="true" />
                            Ditandai
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 border border-pixel-line bg-amber-50 px-1 py-0.5 text-[9px] font-semibold text-amber-900">
                            <Clock3 size={9} aria-hidden="true" />
                            Menunggu tinjauan
                          </span>
                        )}
                        {report.isUserSubmitted ? (
                          <span className="inline-flex items-center gap-0.5 border border-pixel-line bg-pixel-sun px-1 py-0.5 text-[9px] font-bold text-pixel-line">
                            <UserRound size={9} aria-hidden="true" />
                            Laporan Anda
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-pixel-ink/75">
                        <CalendarDays size={9} aria-hidden="true" />
                        {formatDateLong(report.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 border-2 border-pixel-line px-1.5 py-0.5 text-[8.5px] font-semibold leading-[1.6]",
                      SUITABILITY_TONE[report.suitability],
                    )}
                  >
                    {report.suitability}
                  </span>
                </div>

                <div className="flex flex-1 flex-col px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <Stars rating={report.rating} />
                    <span className="text-[9.5px] text-pixel-ink/70">
                      Kesesuaian dengan RAB: {report.rating}/5
                    </span>
                  </div>

                  <p className="mt-2 flex-1 whitespace-pre-line text-[11.5px] leading-relaxed text-pixel-ink/90">
                    {report.comment}
                  </p>

                  {report.photoUrl ? (
                    <div className="mt-2.5 border-[3px] border-pixel-line bg-pixel-panel p-1">
                      <div className="relative h-[150px] w-full overflow-hidden border-2 border-pixel-line bg-pixel-panel">
                        <Image
                          src={report.photoUrl}
                          alt={`Foto bukti laporan dari ${report.author}`}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="pixelated object-cover"
                        />
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 border-2 border-pixel-line bg-pixel-line/90 px-1.5 py-0.5 text-[9px] font-semibold text-pixel-cream">
                          <ImageIcon size={9} aria-hidden="true" />
                          Bukti foto warga
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="border-t-[3px] border-pixel-line/20 px-3.5 py-2.5">
                  <p className="flex items-start gap-1.5 text-[10px] font-semibold leading-snug text-pixel-line">
                    <MapPin size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <Link href={`/proyek/${project.id}`} className="hover:text-pixel-wood-cta">
                      {project.name}
                    </Link>
                  </p>
                  <p className="mt-0.5 pl-[18px] text-[9.5px] text-pixel-ink/75">
                    {project.location.district} · {region?.city}
                  </p>
                  <div className="mt-2 flex items-center justify-end gap-2">
                    <Link
                      href={`/proyek/${project.id}#validasi`}
                      className="inline-flex min-h-8 items-center gap-1 border-2 border-pixel-line bg-pixel-sun px-2 py-0.5 font-pixel text-[7px] uppercase text-pixel-line shadow-chip hover:-translate-y-0.5"
                    >
                      Buka proyek
                      <ArrowRight size={10} aria-hidden="true" />
                    </Link>
                  </div>
                  <ReportEngagement
                    reportId={report.id}
                    baselineLikes={report.upvotes}
                    variant="board"
                  />
                </div>
              </article>
              </Reveal>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 border-4 border-dashed border-pixel-line/50 bg-white px-6 py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center border-[3px] border-pixel-line bg-pixel-panel text-pixel-line">
            {liveLoading && !isDemonstration ? (
              <Loader2 size={19} className="animate-spin" aria-hidden="true" />
            ) : (
              <Search size={19} aria-hidden="true" />
            )}
          </span>
          <h3 className="mt-4 font-pixel text-[10px] uppercase leading-[1.8] text-pixel-line">
            {reports.length === 0 && !hasFilters
              ? isDemonstration
                ? "Belum ada laporan demo untuk wilayah ini"
                : "Belum ada laporan warga yang lolos moderasi"
              : "Belum ada laporan yang cocok"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-[11.5px] leading-relaxed text-pixel-ink/75">
            {reports.length === 0 && !hasFilters
              ? isDemonstration
                ? "Aktifkan Mode Demonstrasi lain atau ubah wilayah pantau. Kami tidak menampilkan laporan dari wilayah lain sebagai pengganti."
                : "Laporan yang Anda kirim akan tampil di sini setelah ditinjau pengelola. Kami tidak menampilkan laporan demo sebagai pengganti."
              : "Coba kata kunci lain, pilih kategori berbeda, atau ubah wilayah pantau pada pemilih di atas."}
          </p>
          {reports.length === 0 && !hasFilters ? (
            <Link href="/proyek" className="btn-secondary mt-4">
              <ArrowRight size={12} aria-hidden="true" />
              Buka halaman proyek
            </Link>
          ) : (
            <button type="button" onClick={reset} className="btn-secondary mt-4">
              <RotateCcw size={12} aria-hidden="true" />
              Tampilkan semua laporan
            </button>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-3 border-4 border-pixel-line bg-pixel-cream-deep p-4 shadow-card sm:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Lokasi dicocokkan",
            text: "Laporan hanya diterima jika koordinatnya sesuai lokasi proyek.",
          },
          {
            icon: Clock3,
            title: "Waktu tercatat",
            text: "Setiap laporan menyimpan tanggal kirim agar mudah ditelusuri.",
          },
          {
            icon: AlertTriangle,
            title: "Bukan vonis",
            text: "Temuan warga adalah sinyal untuk diperiksa, bukan putusan hukum.",
          },
        ].map((item) => (
          <div key={item.title} className="flex items-start gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-sun text-pixel-line">
              <item.icon size={14} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-pixel-line">{item.title}</p>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-pixel-ink/75">
                {item.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
