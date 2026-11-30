"use client";

import {
  BadgeCheck,
  Landmark,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useRegion } from "@/components/providers/region-provider";
import { DemoDataGate } from "@/components/ui/data-mode";
import { DataNotice } from "@/components/ui/data-notice";
import { KpiCard } from "@/components/ui/kpi-card";
import { getBudgetMetrics, getReportMetrics } from "@/lib/aggregation";
import { formatCompactIDR, formatNumber } from "@/lib/utils";

/**
 * Budget indicators as a 2×2 inventory on mobile (matching the reference's
 * backpack grid) and a single row of four slots on wide screens.
 */
export function LandingKpis() {
  const { summary, activeRegionId } = useRegion();
  const budget = getBudgetMetrics(activeRegionId);
  const reports = getReportMetrics(activeRegionId);

  return (
    <DemoDataGate
      title="KPI proyek dan RAB menunggu data resmi"
      description="Mode Resmi hanya menampilkan data anggaran resmi. Angka proyek, RAB, dan laporan pada panel ini berasal dari dataset demonstrasi, sehingga disembunyikan sampai ada sumber resmi."
    >
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label="Total Anggaran Terpantau"
          value={budget.available ? budget.regionAllocation : null}
          format="compactCurrency"
          icon={Landmark}
          tone="navy"
          delta="TA 2026"
          deltaDirection="neutral"
          hint={`${budget.projects} proyek · ${formatNumber(reports.published)} laporan terpublikasi`}
          source="demonstration"
          scope="Alokasi wilayah"
          asOf="Nov 2026"
        />
        <KpiCard
          label="Persentase Serapan Dana"
          value={budget.available ? budget.regionAbsorptionRate : null}
          format="percent"
          decimals={1}
          icon={TrendingUp}
          tone="amber"
          delta={formatCompactIDR(budget.regionAbsorbed)}
          deltaDirection="neutral"
          hint="terealisasi dari pagu wilayah"
          source="demonstration"
          scope="Realisasi wilayah"
          asOf="Nov 2026"
        />
        <KpiCard
          label="Proyek Skor Warga ≥85"
          value={budget.available ? summary.verifiedProjects : null}
          format="number"
          icon={BadgeCheck}
          tone="emerald"
          delta={`dari ${summary.totalProjects} proyek`}
          deltaDirection="neutral"
          hint="skor warga ≥ 85"
          source="demonstration"
          scope="Skor warga, bukan audit resmi"
          asOf="Nov 2026"
        />
        <KpiCard
          label="Tingkat Akuntabilitas"
          value={budget.available ? summary.accountabilityScore : null}
          format="score"
          decimals={1}
          suffix="/100"
          icon={ShieldCheck}
          tone="sky"
          delta="Indeks wilayah"
          deltaDirection="neutral"
          hint="metode belum dipublikasikan"
          source="demonstration"
          scope="Indeks wilayah"
          asOf="Nov 2026"
        />
      </div>

      {!budget.available ? (
        <DataNotice
          tone="empty"
          title="Belum ada data anggaran untuk wilayah ini"
          action={
            <p className="text-[10px] leading-relaxed">
              APBD entitas induk dapat diperiksa di{" "}
              <a href="/fiskal" className="underline decoration-2 underline-offset-2">
                Monitor Fiskal
              </a>
              , tanpa didistribusikan ke wilayah ini.
            </p>
          }
        >
          Angka Rp0 tidak ditampilkan karena data belum tersedia.
        </DataNotice>
      ) : (
      <DataNotice
        tone="warning"
        title="Pagu wilayah bukan jumlah pagu proyek"
        action={
          <p className="text-[10px] leading-relaxed">
            Pagu wilayah <strong>{formatCompactIDR(budget.regionAllocation)}</strong>{" "}
            adalah amplop alokasi. Pagu proyek/RAB yang sudah dipetakan{" "}
            <strong>{formatCompactIDR(budget.projectPortfolio)}</strong>. Selisih{" "}
            <strong>{formatCompactIDR(budget.unmappedAllocation)}</strong> belum
            terpetakan ke proyek. APBD resmi DJPK dipisahkan di{" "}
            <a href="/fiskal" className="underline decoration-2 underline-offset-2">
              Monitor Fiskal
            </a>
            .
          </p>
        }
      >
        Proyek, RAB, dan laporan di beranda saat ini adalah data demonstrasi.
        Jangan membacanya sebagai temuan audit resmi.
      </DataNotice>
      )}
    </div>
    </DemoDataGate>
  );
}
