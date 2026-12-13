"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { useEffect } from "react";

/**
 * Route-level error boundary. Keeps the pixel shell and gives the visitor two
 * safe ways out: retry the segment or return home. The raw error is only sent
 * to the browser console, never rendered into the page.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="relative overflow-hidden border-b-4 border-pixel-line bg-pixel-cream">
      <div
        className="pointer-events-none absolute inset-0 opacity-30 surface-grid"
        aria-hidden="true"
      />
      <div className="container-page relative flex min-h-[62vh] flex-col items-center justify-center py-14 text-center">
        <span className="inline-flex items-center gap-1.5 border-2 border-pixel-line bg-rose-100 px-2 py-1 font-pixel text-[7px] uppercase leading-[1.7] text-rose-900 shadow-chip">
          <AlertTriangle size={11} aria-hidden="true" />
          Gangguan sementara
        </span>

        <h1 className="mt-5 max-w-2xl font-pixel text-[18px] uppercase leading-[1.75] text-pixel-line text-shadow-pixel-light sm:text-[24px]">
          Halaman ini gagal dimuat.
        </h1>
        <p className="mt-3 max-w-xl text-pretty text-[12.5px] leading-relaxed text-pixel-ink/85">
          Bisa jadi koneksi terputus atau data sedang diperbarui. Coba muat ulang
          bagian ini. Bila masih gagal, kembali ke beranda dan buka menu yang sama.
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-[10px] text-pixel-ink/60">
            Kode kejadian: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex w-full max-w-md flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <button type="button" onClick={reset} className="btn-primary">
            <RotateCcw size={14} aria-hidden="true" />
            Coba lagi
          </button>
          <Link href="/" className="btn-secondary">
            <Home size={14} aria-hidden="true" />
            Kembali ke beranda
          </Link>
        </div>

        <p className="mt-6 max-w-md text-[10.5px] leading-relaxed text-pixel-ink/70">
          Data yang sudah tersimpan tidak hilang. Laporan dan akun tetap aman di
          Firebase.
        </p>
      </div>
    </section>
  );
}
