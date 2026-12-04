"use client";

import { requestTourOpen } from "@/lib/tour";

/**
 * Tombol pembuka tur untuk permukaan yang dirender server (mis. footer).
 * Tampil seperti tautan biasa, tetapi membuka tur lewat event tanpa navigasi.
 */
export function TourOpenButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => requestTourOpen()}
      className={className}
    >
      {children}
    </button>
  );
}