"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock3,
  Star,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { prajvalaApi } from "@/lib/api";
import { getProject } from "@/lib/data";
import type { CitizenReport, ModerationStatus } from "@/types";
import { cn, formatNumber } from "@/lib/utils";

function statusOf(report: CitizenReport): ModerationStatus {
  return report.moderationStatus ?? (report.verified ? "verified" : "pending");
}

/**
 * Lonceng notifikasi pengelola.
 *
 * Menampilkan jumlah laporan yang menunggu tinjauan dan laporan dengan
 * bintang ≤ 2, tanpa harus membuka panel admin. Untuk PJ daerah, hitungan
 * dibatasi ke wilayah tugasnya. Notifikasi hanya dimuat saat pengguna benar-
 * benar memiliki peran pengelola.
 */
export function StaffNotifications() {
  const pathname = usePathname();
  const { user, isAdmin, isModerator } = useAuth();
  const [open, setOpen] = useState(false);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [loading, setLoading] = useState(false);
  // ID laporan yang sudah dibaca disimpan per akun agar lonceng tidak terus
  // menampilkan angka setelah panel pernah dibuka.
  const [readIds, setReadIds] = useState<string[]>([]);
  const [sessionIds, setSessionIds] = useState<string[] | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    if (!isModerator || !user) return;
    setLoading(true);
    try {
      const stored = await prajvalaApi.getAllReports(user.id);
      setReports(stored.map((item) => prajvalaApi.toFeedItem(item, user.id)));
    } catch {
      // Notifikasi bersifat tambahan; kegagalan muat tidak boleh mengganggu
      // navigasi. Panel admin tetap menampilkan pesan kesalahan sendiri.
    } finally {
      setLoading(false);
    }
  }, [isModerator, user]);

  useEffect(() => {
    void load();
  }, [load, pathname]);

  const readStorageKey = user ? `prajvala:staff-notifs:read:v1:${user.id}` : "";

  useEffect(() => {
    if (!readStorageKey) {
      setReadIds([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(readStorageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      setReadIds(
        Array.isArray(parsed)
          ? parsed.filter((value): value is string => typeof value === "string")
          : [],
      );
    } catch {
      setReadIds([]);
    }
  }, [readStorageKey]);

  const markRead = useCallback(
    (ids: string[]) => {
      if (!readStorageKey || ids.length === 0) return;
      setReadIds((previous) => {
        const merged = Array.from(new Set([...previous, ...ids])).slice(-200);
        try {
          window.localStorage.setItem(readStorageKey, JSON.stringify(merged));
        } catch {
          // localStorage bisa diblokir; notifikasi tetap jalan tanpa persistensi.
        }
        return merged;
      });
    },
    [readStorageKey],
  );

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const scoped = useMemo(() => {
    if (!user) return [];
    if (isAdmin) return reports;
    return reports.filter((report) => {
      const regionId =
        report.regionId || getProject(report.projectId)?.regionId || "";
      return regionId === user.regionId;
    });
  }, [reports, isAdmin, user]);

  const pending = useMemo(
    () => scoped.filter((report) => statusOf(report) === "pending"),
    [scoped],
  );
  const lowRating = useMemo(
    () => scoped.filter((report) => report.rating <= 2),
    [scoped],
  );
  const attention = useMemo(() => {
    const seen = new Set<string>();
    const merged: CitizenReport[] = [];
    [...pending, ...lowRating].forEach((report) => {
      if (seen.has(report.id)) return;
      seen.add(report.id);
      merged.push(report);
    });
    return merged.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [pending, lowRating]);

  if (!isModerator) return null;

  const readSet = new Set(readIds);
  const unread = attention.filter((report) => !readSet.has(report.id));
  const unreadCount = unread.length;
  const visible = sessionIds
    ? attention.filter((report) => sessionIds.includes(report.id))
    : unread;
  const recent = visible.slice(0, 5);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            const ids = unread.map((report) => report.id);
            setSessionIds(ids);
            // Membuka panel berarti notifikasi sudah dibaca; badge langsung
            // hilang dan tidak kembali saat halaman dimuat ulang.
            markRead(ids);
            void load();
          } else {
            setSessionIds(null);
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifikasi pengelola, ${unreadCount} notifikasi baru`
            : "Notifikasi pengelola"
        }
        className="relative grid h-10 w-10 place-items-center border-[3px] border-pixel-line bg-white text-pixel-line shadow-chip transition-transform duration-100 hover:-translate-y-0.5 hover:bg-pixel-sun"
      >
        <Bell size={16} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center border-2 border-pixel-line bg-rose-600 px-1 font-pixel text-[7px] leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Notifikasi pengelola"
          className="staff-notifications-panel z-50 border-4 border-pixel-line bg-white shadow-card"
        >
          <div className="flex items-center justify-between gap-2 border-b-4 border-pixel-line bg-pixel-panel px-3 py-2">
            <p className="font-pixel text-[8px] uppercase leading-[1.7] text-pixel-line">
              Notifikasi pengelola
            </p>
            {loading ? (
              <span className="text-[9px] text-pixel-ink/60">Memuat…</span>
            ) : (
              <span className="border-2 border-pixel-line bg-white px-1.5 py-0.5 text-[9px] font-bold text-pixel-line">
                {formatNumber(visible.length)}
                <span className="sr-only"> notifikasi baru</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 divide-x-2 divide-pixel-line border-b-2 border-pixel-line">
            <div className="flex items-start gap-2 px-3 py-2.5">
              <Clock3 size={13} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-pixel text-[9px] leading-[1.5] text-pixel-line">
                  {formatNumber(pending.length)}
                </p>
                <p className="text-[9px] leading-snug text-pixel-ink/70">
                  Menunggu tinjauan
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 px-3 py-2.5">
              <Star size={13} className="mt-0.5 shrink-0 text-rose-700" aria-hidden="true" />
              <div>
                <p className="font-pixel text-[9px] leading-[1.5] text-pixel-line">
                  {formatNumber(lowRating.length)}
                </p>
                <p className="text-[9px] leading-snug text-pixel-ink/70">Bintang ≤ 2</p>
              </div>
            </div>
          </div>

          <div className="max-h-[320px] overflow-y-auto">
            {recent.length > 0 ? (
              recent.map((report) => {
                const project = getProject(report.projectId);
                const status = statusOf(report);
                return (
                  <Link
                    key={report.id}
                    href="/admin"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-2 border-b-2 border-pixel-line/10 px-3 py-2.5 hover:bg-pixel-sun/40"
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-6 w-6 shrink-0 place-items-center border-2 border-pixel-line",
                        report.rating <= 2
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {status === "pending" ? (
                        <Clock3 size={11} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={11} aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-semibold text-pixel-line">
                        {report.author}
                      </p>
                      <p className="truncate text-[9.5px] text-pixel-ink/65">
                        {project?.name ?? "Proyek tidak dikenal"}
                      </p>
                      <p className="mt-0.5 text-[9px] text-pixel-ink/60">
                        {report.rating}/5 · {status === "pending" ? "menunggu" : status === "flagged" ? "ditandai" : "terverifikasi"}
                      </p>
                    </div>
                  </Link>
                );
              })
            ) : unread.length === 0 ? (
              <p className="px-3 py-4 text-[10px] leading-relaxed text-pixel-ink/65">
                Tidak ada notifikasi baru. Semua laporan yang perlu perhatian
                sudah dibaca — buka panel moderasi untuk meninjaunya.
              </p>
            ) : (
              <p className="px-3 py-4 text-[10px] leading-relaxed text-pixel-ink/65">
                Tidak ada laporan yang menunggu tinjauan atau berbintang rendah
                di wilayah Anda.
              </p>
            )}
          </div>

          <Link
            href="/admin"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center justify-between gap-2 border-t-4 border-pixel-line bg-pixel-sun px-3 font-pixel text-[7.5px] uppercase text-pixel-line hover:bg-pixel-sun/80"
          >
            Buka panel moderasi
            <ArrowRight size={11} aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
