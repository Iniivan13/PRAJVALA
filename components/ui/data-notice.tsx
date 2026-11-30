import { AlertTriangle, Info, Inbox, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  info: {
    frame: "bg-sky-50 text-sky-950",
    icon: "bg-sky-100 text-sky-800",
    Icon: Info,
  },
  warning: {
    frame: "bg-amber-50 text-amber-950",
    icon: "bg-amber-100 text-amber-800",
    Icon: AlertTriangle,
  },
  error: {
    frame: "bg-rose-50 text-rose-950",
    icon: "bg-rose-100 text-rose-800",
    Icon: ShieldAlert,
  },
  empty: {
    frame: "bg-white text-pixel-line",
    icon: "bg-pixel-panel text-pixel-line",
    Icon: Inbox,
  },
} as const;

type NoticeTone = keyof typeof TONES;

interface DataNoticeProps {
  tone?: NoticeTone;
  title: string;
  children?: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

/**
 * State data yang eksplisit: kosong, gagal, parsial, atau belum tersedia.
 * Jangan pernah mengganti state ini dengan angka 0.
 */
export function DataNotice({
  tone = "info",
  title,
  children,
  className,
  action,
}: DataNoticeProps) {
  const style = TONES[tone];
  const Icon = style.Icon;

  return (
    <div
      className={cn(
        "flex items-start gap-3 border-4 border-pixel-line p-3.5 shadow-card",
        style.frame,
        className,
      )}
    >
      <span
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center border-[3px] border-pixel-line",
          style.icon,
        )}
      >
        <Icon size={14} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-pixel text-[8px] uppercase leading-[1.7]">{title}</p>
        {children ? (
          <div className="mt-1.5 text-[11px] leading-relaxed opacity-85">
            {children}
          </div>
        ) : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}
