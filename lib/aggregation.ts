import {
  BUDGET_ITEMS,
  CITIZEN_REPORTS,
  PROJECTS,
  PUBLIC_DOCUMENTS,
  REGIONS,
  getProject,
  getRegionSummary,
} from "@/lib/data";
import { DEMO_AS_OF } from "@/lib/sources";
import type {
  CashflowPoint,
  DataSource,
  Project,
  SectorAllocation,
  Suitability,
} from "@/types";

/**
 * Satu read model untuk angka yang tampil di UI.
 *
 * Aturan:
 * - Jangan menjumlahkan pagu wilayah dengan pagu proyek/RAB.
 * - Jangan menurunkan jumlah laporan dari `project.reportCount`.
 * - `null` berarti belum tersedia; jangan pernah diubah menjadi 0.
 */

export type AggregateScope = "all" | string;

export interface BudgetMetrics {
  scope: AggregateScope;
  /** `false` = belum ada data anggaran; UI harus menampilkan state kosong. */
  available: boolean;
  coveredRegions: number;
  totalRegions: number;
  /** Amplop alokasi wilayah (dapat berasal dari entitas induk). */
  regionAllocation: number;
  regionAbsorbed: number;
  regionAbsorptionRate: number | null;
  /** Portofolio proyek yang sudah dipetakan ke RAB. */
  projectPortfolio: number;
  projectRealized: number;
  projectAbsorptionRate: number | null;
  /** Total baris RAB; harus sama dengan projectPortfolio pada data yang sehat. */
  rabTotal: number;
  /** Selisih yang belum terpetakan ke proyek; bukan angka yang disembunyikan. */
  unmappedAllocation: number;
  unallocatedRealization: number;
  projects: number;
  budgetItems: number;
  reviewItems: number;
  sectors: SectorAllocation[];
  cashflow: CashflowPoint[];
  source: DataSource;
  asOf: string;
}

export interface ReportMetrics {
  scope: AggregateScope;
  projectId?: string;
  /** Laporan yang benar-benar ada di dataset publik. */
  published: number;
  /** Laporan yang ditandai lolos moderasi/verifikasi. */
  verified: number;
  upvotes: number;
  bySuitability: Record<Suitability, number>;
  /** Klaim historis per proyek; hanya untuk arsip/demo, bukan count aktif. */
  legacyProjectReports: number;
  source: DataSource;
  asOf: string;
}

export interface DocumentMetrics {
  scope: AggregateScope;
  documents: number;
  pages: number;
  verified: number;
  withSourceUrl: number;
  source: DataSource;
  asOf: string;
}

export interface PlatformMetrics {
  regions: number;
  projects: number;
  budget: BudgetMetrics;
  reports: ReportMetrics;
  documents: DocumentMetrics;
  source: DataSource;
  asOf: string;
}

const sum = (values: number[]): number =>
  values.reduce((total, value) => total + value, 0);

function projectsForScope(scope: AggregateScope): Project[] {
  if (scope === "all") return PROJECTS;
  return PROJECTS.filter((project) => project.regionId === scope);
}

function reportsForScope(
  scope: AggregateScope,
  projectId?: string,
): typeof CITIZEN_REPORTS {
  if (projectId) {
    return CITIZEN_REPORTS.filter((report) => report.projectId === projectId);
  }
  if (scope === "all") return CITIZEN_REPORTS;
  return CITIZEN_REPORTS.filter((report) => {
    const regionId =
      report.regionId ?? getProject(report.projectId)?.regionId ?? "";
    return regionId === scope;
  });
}

export function getBudgetMetrics(scope: AggregateScope = "all"): BudgetMetrics {
  const summary = getRegionSummary(scope);
  const projects = projectsForScope(scope);
  const items =
    scope === "all"
      ? BUDGET_ITEMS
      : BUDGET_ITEMS.filter((item) => item.regionId === scope);

  const projectPortfolio = sum(projects.map((project) => project.budget));
  const projectRealized = sum(projects.map((project) => project.realized));
  const rabTotal = sum(items.map((item) => item.total));
  const regionAllocation = summary.totalBudget;
  const regionAbsorbed = summary.absorbed;

  return {
    scope,
    available: summary.budgetAvailable,
    coveredRegions: summary.coveredRegions,
    totalRegions: summary.totalRegions,
    regionAllocation,
    regionAbsorbed,
    regionAbsorptionRate:
      regionAllocation > 0
        ? Math.round((regionAbsorbed / regionAllocation) * 1000) / 10
        : null,
    projectPortfolio,
    projectRealized,
    projectAbsorptionRate:
      projectPortfolio > 0
        ? Math.round((projectRealized / projectPortfolio) * 1000) / 10
        : null,
    rabTotal,
    unmappedAllocation: regionAllocation - projectPortfolio,
    unallocatedRealization: regionAbsorbed - projectRealized,
    projects: projects.length,
    budgetItems: items.length,
    reviewItems: items.filter((item) => item.fairness === "Perlu Tinjauan").length,
    sectors: summary.sectors,
    cashflow: summary.cashflow,
    source: "demonstration",
    asOf: DEMO_AS_OF,
  };
}

export function getReportMetrics(
  scope: AggregateScope = "all",
  projectId?: string,
): ReportMetrics {
  const reports = reportsForScope(scope, projectId);
  const projects = projectId
    ? PROJECTS.filter((project) => project.id === projectId)
    : projectsForScope(scope);

  const bySuitability: Record<Suitability, number> = {
    "Sesuai Target": 0,
    Terlambat: 0,
    "Indikasi Kejanggalan": 0,
  };
  for (const report of reports) bySuitability[report.suitability] += 1;

  return {
    scope,
    projectId,
    published: reports.length,
    verified: reports.filter((report) => report.verified).length,
    upvotes: sum(reports.map((report) => report.upvotes)),
    bySuitability,
    legacyProjectReports: sum(projects.map((project) => project.reportCount)),
    source: "demonstration",
    asOf: DEMO_AS_OF,
  };
}

export function getProjectReportMetrics(projectId: string): ReportMetrics {
  return getReportMetrics("all", projectId);
}

export function getDocumentMetrics(scope: AggregateScope = "all"): DocumentMetrics {
  const documents =
    scope === "all"
      ? PUBLIC_DOCUMENTS
      : PUBLIC_DOCUMENTS.filter((document) => document.regionId === scope);

  return {
    scope,
    documents: documents.length,
    pages: sum(documents.map((document) => document.pageCount)),
    verified: documents.filter(
      (document) => document.verificationStatus === "verified",
    ).length,
    withSourceUrl: documents.filter((document) => Boolean(document.sourceUrl)).length,
    source: "demonstration",
    asOf: DEMO_AS_OF,
  };
}

export function getPlatformMetrics(): PlatformMetrics {
  return {
    regions: REGIONS.length,
    projects: PROJECTS.length,
    budget: getBudgetMetrics("all"),
    reports: getReportMetrics("all"),
    documents: getDocumentMetrics("all"),
    source: "demonstration",
    asOf: DEMO_AS_OF,
  };
}

/**
 * Label cakupan yang wajib dipakai bersama angka.
 * Contoh: "20 laporan terpublikasi · 18 lolos moderasi (demo)".
 */
export function reportScopeLabel(metrics: ReportMetrics): string {
  const base = `${metrics.published} laporan terpublikasi`;
  if (metrics.published === 0) return `${base} · belum ada data`;
  return `${base} · ${metrics.verified} lolos moderasi`;
}
