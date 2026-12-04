"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  Languages,
  LogIn,
  LogOut,
  UserRoundCheck,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-context";
import {
  NOTIFY_EVENT,
  type AppNotification,
  type NotificationIcon,
} from "@/lib/notify";

const ICONS: Record<NotificationIcon, typeof CheckCircle2> = {
  login: LogIn,
  logout: LogOut,
  account: UserRoundCheck,
  language: Languages,
};

export function ToastHost() {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const timers = useRef(new Map<string, number>());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    const timerMap = timers.current;
    const onNotify = (event: Event) => {
      const detail = (event as CustomEvent<AppNotification>).detail;
      if (!detail?.title) return;
      setToasts((current) => [...current.slice(-2), detail]);
      const timer = window.setTimeout(
        () => dismiss(detail.id),
        Math.max(2200, detail.duration ?? 4800),
      );
      timers.current.set(detail.id, timer);
    };

    window.addEventListener(NOTIFY_EVENT, onNotify as EventListener);
    return () => {
      window.removeEventListener(NOTIFY_EVENT, onNotify as EventListener);
      for (const timer of timerMap.values()) window.clearTimeout(timer);
      timerMap.clear();
    };
  }, [dismiss]);

  if (!mounted) return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-3 top-[5.5rem] z-[85] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:w-[366px]"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.icon ?? "account"];
        const tone =
          toast.tone === "info"
            ? { accent: "bg-pixel-sky", border: "border-pixel-line" }
            : { accent: "bg-pixel-grass", border: "border-pixel-line" };

        return (
          <div
            key={toast.id}
            role="status"
            data-no-translate
            className={`toast-enter pointer-events-auto relative overflow-hidden border-4 ${tone.border} bg-white shadow-panel`}
          >
            <div className={`absolute inset-y-0 left-0 w-2 ${tone.accent}`} aria-hidden="true" />
            <div className="flex items-start gap-3 py-3 pl-4 pr-3">
              <span
                className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center border-[3px] border-pixel-line ${
                  toast.tone === "info" ? "bg-pixel-sky" : "bg-pixel-sun"
                } text-pixel-line`}
              >
                <Icon size={17} strokeWidth={2.4} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-pixel text-[8px] uppercase leading-[1.7] text-pixel-line">
                  {t(toast.title, toast.vars)}
                </p>
                {toast.description ? (
                  <p className="mt-1 text-[11.5px] leading-relaxed text-pixel-ink/75">
                    {t(toast.description, toast.vars)}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label={t("Tutup")}
                className="grid h-7 w-7 shrink-0 place-items-center border-2 border-pixel-line bg-white text-pixel-line hover:bg-pixel-panel focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-pixel-line"
              >
                <X size={12} strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
            <span
              aria-hidden="true"
              className="toast-progress absolute bottom-0 left-0 h-1 w-full bg-pixel-sun"
              style={{ animationDuration: `${toast.duration ?? 4800}ms` }}
            />
          </div>
        );
      })}
    </div>,
    document.body,
  );
}