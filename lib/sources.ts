import type { DataSource } from "@/types";

export const DEMO_AS_OF = "2026-11-30";

export const SOURCE_META: Record<
  DataSource,
  { label: string; description: string; short: string }
> = {
  official: {
    label: "Resmi",
    short: "Resmi",
    description:
      "Diterbitkan lembaga resmi dan dapat ditelusuri ke sumber aslinya. Contoh: APBD dari DJPK SIKD.",
  },
  demonstration: {
    label: "Demonstrasi",
    short: "Demo",
    description:
      "Data percontohan atau arsip. Bukan klaim resmi dan tidak boleh dibaca sebagai temuan audit.",
  },
  citizen_submitted: {
    label: "Warga",
    short: "Warga",
    description:
      "Dikirim warga. Status verifikasi mengikuti moderasi; dukungan warga bukan bukti penyelesaian.",
  },
};

export function sourceLabel(source: DataSource): string {
  return SOURCE_META[source].label;
}
