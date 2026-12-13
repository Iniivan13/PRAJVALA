"use client";

import { Eye, EyeOff } from "lucide-react";
import { useDataMode } from "@/components/providers/data-mode-provider";
import { useLanguage } from "@/components/providers/language-context";
import { DataNotice } from "@/components/ui/data-notice";
import { cn } from "@/lib/utils";

/**
 * Sakelar mode data. Mode Demonstrasi adalah default kunjungan pertama; mode
 * Resmi harus dipilih secara sadar dan tidak pernah menampilkan angka demo.
 */
export function DataModeToggle({ className }: { className?: string }) {
  const { mode, setMode } = useDataMode();
  const { t } = useLanguage();
  const isDemo = mode === "demonstration";

  return (
    <div
      role="group"
      aria-label={t("Mode tampilan data")}
      className={cn(
        "inline-flex shrink-0 border-[3px] border-pixel-line bg-white shadow-chip",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setMode("official")}
        aria-label={t("Resmi")}
        aria-pressed={!isDemo}
        className={cn(
          "inline-flex min-h-8 items-center gap-1 px-1.5 py-1 font-pixel text-[6.5px] uppercase leading-[1.6] transition-colors sm:px-2",
          !isDemo
            ? "bg-emerald-100 text-emerald-950"
            : "bg-white text-pixel-ink/75 hover:bg-pixel-sun/60",
        )}
      >
        <Eye size={9} aria-hidden="true" />
        <span className="hidden min-[380px]:inline">{t("Resmi")}</span>
      </button>
      <button
        type="button"
        onClick={() => setMode("demonstration")}
        aria-label={t("Demo")}
        aria-pressed={isDemo}
        className={cn(
          "inline-flex min-h-8 items-center gap-1 border-l-[3px] border-pixel-line px-1.5 py-1 font-pixel text-[6.5px] uppercase leading-[1.6] transition-colors sm:px-2",
          isDemo
            ? "bg-amber-100 text-amber-950"
            : "bg-white text-pixel-ink/75 hover:bg-pixel-sun/60",
        )}
      >
        <EyeOff size={9} aria-hidden="true" />
        <span className="hidden min-[380px]:inline">{t("Demo")}</span>
      </button>
    </div>
  );
}

/**
 * Banner yang menandai seluruh halaman sedang menampilkan dataset
 * percontohan. Tidak dapat ditutup selama mode demonstrasi aktif.
 */
export function DataModeBanner() {
  const { isDemonstration, setMode } = useDataMode();
  const { t } = useLanguage();
  if (!isDemonstration) return null;

  return (
    <div
      role="region"
      aria-label={t("Status mode data")}
      className="border-b-4 border-pixel-line bg-amber-100"
    >
      <div className="container-page flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <p className="text-[10.5px] font-semibold leading-snug text-amber-950">
          {t(
            "Mode Demonstrasi aktif — proyek, RAB, dan dokumen di halaman ini adalah contoh, bukan temuan resmi.",
          )}
        </p>
        <button
          type="button"
          onClick={() => setMode("official")}
          className="inline-flex min-h-7 items-center border-2 border-amber-900 bg-white px-2 py-0.5 font-pixel text-[6.5px] uppercase text-amber-950 hover:bg-amber-50"
        >
          {t("Kembali ke Mode Resmi")}
        </button>
      </div>
    </div>
  );
}

/**
 * Menyembunyikan data demonstrasi saat mode resmi aktif. Anak komponen tetap
 * dirender oleh server; gate hanya mengatur apakah konten itu ditampilkan.
 */
export function DemoDataGate({
  children,
  title = "Data ini hanya tersedia dalam Mode Demonstrasi",
  description = "Mode Resmi hanya menampilkan data resmi dan laporan warga. Aktifkan mode demonstrasi untuk melihat contoh proyek, RAB, dan dokumen.",
  className,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
}) {
  const { isDemonstration, setMode } = useDataMode();
  const { t } = useLanguage();

  if (isDemonstration) return <>{children}</>;

  return (
    <div className={className}>
      <DataNotice
        tone="empty"
        title={t(title)}
        action={
          <button
            type="button"
            onClick={() => setMode("demonstration")}
            className="btn-secondary"
          >
            <EyeOff size={11} aria-hidden="true" />
            {t("Lihat Mode Demonstrasi")}
          </button>
        }
      >
        <p>{t(description)}</p>
      </DataNotice>
    </div>
  );
}

/**
 * Menyembunyikan data demonstrasi tanpa menampilkan pesan tambahan.
 * Gunakan untuk bagian yang seluruhnya merupakan dataset percontohan.
 */
export function DemoOnly({ children }: { children: React.ReactNode }) {
  const { isDemonstration } = useDataMode();
  if (!isDemonstration) return null;
  return <>{children}</>;
}

/**
 * Kebalikan dari `DemoOnly`: hanya tampil di Mode Resmi setelah hidrasi.
 * Dipakai untuk laporan warga asli pada halaman proyek yang profilnya masih
 * berupa dataset demonstrasi.
 */
export function OfficialOnly({ children }: { children: React.ReactNode }) {
  const { isDemonstration, isHydrated } = useDataMode();
  if (!isHydrated || isDemonstration) return null;
  return <>{children}</>;
}

/**
 * Pesan untuk permukaan yang belum memiliki data resmi sama sekali.
 */
export function OfficialEmptyPanel({
  title,
  description,
  className,
}: {
  title: string;
  description: string;
  className?: string;
}) {
  const { setMode } = useDataMode();
  const { t } = useLanguage();

  return (
    <div className={className}>
      <DataNotice
        tone="empty"
        title={t(title)}
        action={
          <button
            type="button"
            onClick={() => setMode("demonstration")}
            className="btn-secondary"
          >
            <EyeOff size={11} aria-hidden="true" />
            {t("Lihat Mode Demonstrasi")}
          </button>
        }
      >
        <p>{t(description)}</p>
      </DataNotice>
    </div>
  );
}