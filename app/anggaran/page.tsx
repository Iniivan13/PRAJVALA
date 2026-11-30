import type { Metadata } from "next";
import { BudgetDashboard } from "@/components/budget/budget-dashboard";

import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Dashboard Anggaran",
  description:
    "Visualisasi pagu dan realisasi anggaran wilayah serta rincian RAB/LPJ dari dataset demonstrasi, dengan penanda sumber dan indikator kewajaran harga.",
  path: "/anggaran",
});

export default function AnggaranPage() {
  return <BudgetDashboard />;
}
