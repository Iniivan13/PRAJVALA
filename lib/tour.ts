export const TOUR_OPEN_EVENT = "prajvala:tour:open";

export type TourOpenDetail = {
  /** Mulai dari langkah pertama dan hapus progres yang tersimpan. */
  restart?: boolean;
};

/**
 * Membuka tur dari mana pun tanpa navigasi halaman.
 *
 * Dipakai oleh menu akun, menu Lainnya, dan footer. Tur mendengarkan event ini
 * di root layout, jadi membuka panduan tidak me-reset posisi langkah dan tidak
 * memuat ulang halaman.
 */
export function requestTourOpen(detail: TourOpenDetail = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<TourOpenDetail>(TOUR_OPEN_EVENT, { detail }),
  );
}