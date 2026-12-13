import Link from "next/link";
import { ArrowRight, FileText, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";

export interface LegalSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface LegalDocumentProps {
  eyebrow: string;
  title: string;
  description: string;
  /** ISO-style human date shown under the title. */
  updated: string;
  badge: string;
  sections: LegalSection[];
  /** Short summary shown in the sidebar above the table of contents. */
  aside?: React.ReactNode;
  actions?: React.ReactNode;
  tone?: "sky" | "paper" | "dirt";
}

/** Bulleted list with the same rhythm as the Write Up chapters. */
export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2.5">
          <span
            aria-hidden="true"
            className="mt-[7px] h-1.5 w-1.5 shrink-0 border border-pixel-line bg-pixel-sun"
          />
          <span className="min-w-0 flex-1">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Highlighted paragraph for the one thing a reader must not miss. */
export function LegalCallout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 border-l-4 border-pixel-sun bg-pixel-cream-deep px-3.5 py-2.5 text-[11.5px] leading-[1.8] text-pixel-ink/90">
      {children}
    </div>
  );
}

/**
 * Shared shell for policy-style pages (privacy, terms, about).
 *
 * The layout mirrors `/write-up`: sticky chapter index on the left, numbered
 * paper cards on the right. Content is passed as nodes so every page keeps its
 * own wording while sharing the same pixel chrome and anchor behaviour.
 */
export function LegalDocument({
  eyebrow,
  title,
  description,
  updated,
  badge,
  sections,
  aside,
  actions,
  tone = "paper",
}: LegalDocumentProps) {
  return (
    <>
      <PageHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        breadcrumb={[{ label: title }]}
        tone={tone}
        actions={
          actions ?? (
            <Link href="/informasi" className="btn-secondary">
              <FileText size={14} aria-hidden="true" />
              Pusat informasi
            </Link>
          )
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-pixel-ink/80">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={12} aria-hidden="true" />
            {badge}
          </span>
          <span>Terakhir diperbarui: {updated}</span>
          <span>{sections.length} bagian</span>
        </div>
      </PageHero>

      <div className="bg-pixel-cream">
        <div className="container-page py-8 sm:py-10">
          <div className="grid gap-7 lg:grid-cols-[268px_minmax(0,1fr)] lg:items-start">
            <aside className="lg:sticky lg:top-24">
              <div className="border-4 border-pixel-line bg-white shadow-card">
                <div className="border-b-[3px] border-pixel-line bg-pixel-panel px-3 py-2.5">
                  <p className="flex items-center gap-1.5 font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line">
                    <FileText size={11} aria-hidden="true" />
                    Daftar isi
                  </p>
                </div>
                <nav aria-label={`Daftar isi ${title}`}>
                  <ol className="divide-y-2 divide-pixel-line/10">
                    {sections.map((section, index) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className="group flex min-h-9 items-start gap-2 px-3 py-2 text-[10.5px] leading-snug text-pixel-ink/80 hover:bg-pixel-sun/30 hover:text-pixel-line"
                        >
                          <span className="mt-0.5 shrink-0 font-pixel text-[6.5px] leading-[1.7] text-pixel-wood-cta">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="flex-1">{section.title}</span>
                          <ArrowRight
                            size={10}
                            className="mt-0.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
                {aside ? (
                  <div className="border-t-[3px] border-pixel-line bg-pixel-cream-deep px-3 py-2.5 text-[9.5px] leading-relaxed text-pixel-ink/75">
                    {aside}
                  </div>
                ) : null}
              </div>
            </aside>

            <article className="min-w-0 space-y-5">
              {sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-28 border-4 border-pixel-line bg-white p-4 shadow-card sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center border-[3px] border-pixel-line bg-pixel-line font-pixel text-[9px] leading-none text-pixel-sun">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className="mt-1 font-pixel text-[10px] uppercase leading-[1.85] text-pixel-line sm:text-[11px]">
                      {section.title}
                    </h2>
                  </div>
                  <div className="mt-3 space-y-2.5 border-l-4 border-pixel-sun/70 pl-3.5 text-[12px] leading-[1.85] text-pixel-ink/90">
                    {section.content}
                  </div>
                </section>
              ))}

              <div className="flex flex-col gap-3 border-4 border-pixel-line bg-pixel-sun/35 p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] leading-relaxed text-pixel-line">
                  Ada pertanyaan tentang halaman ini? Hubungi pengelola PRAJVALA.
                </p>
                <a
                  href="mailto:halo@prajvala.id"
                  className="btn-secondary shrink-0 bg-white text-[11px]"
                >
                  halo@prajvala.id
                  <ArrowRight size={12} aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </div>
      </div>
    </>
  );
}
