import { BadgeCheck, FlaskConical, Users } from "lucide-react";
import { SOURCE_META } from "@/lib/sources";
import type { DataSource } from "@/types";
import { cn } from "@/lib/utils";

const STYLES: Record<
  DataSource,
  { chip: string; Icon: typeof BadgeCheck }
> = {
  official: {
    chip: "bg-emerald-100 text-emerald-900",
    Icon: BadgeCheck,
  },
  demonstration: {
    chip: "bg-amber-100 text-amber-900",
    Icon: FlaskConical,
  },
  citizen_submitted: {
    chip: "bg-sky-100 text-sky-900",
    Icon: Users,
  },
};

interface SourceBadgeProps {
  source: DataSource;
  className?: string;
  compact?: boolean;
  detail?: string;
}

/**
 * Badge sumber data. Wajib muncul di komponen yang menampilkan angka,
 * bukan hanya di footer.
 */
export function SourceBadge({
  source,
  className,
  compact = false,
  detail,
}: SourceBadgeProps) {
  const meta = SOURCE_META[source];
  const style = STYLES[source];
  const Icon = style.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border-2 border-pixel-line px-1.5 py-0.5 font-pixel uppercase leading-[1.6] shadow-chip",
        compact ? "text-[6px]" : "text-[6.5px]",
        style.chip,
        className,
      )}
      title={detail ?? meta.description}
    >
      <Icon size={compact ? 8 : 9} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
