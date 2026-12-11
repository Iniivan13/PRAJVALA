"use client";

import { AlertTriangle, KeyRound, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PixelCloseButton } from "@/components/layout/navbar";
import { verifyAdminPasscode } from "@/lib/admin-passcode";
import { trapFocus } from "@/lib/focus-trap";
import { cn } from "@/lib/utils";

interface AdminPasscodeDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "default" | "danger";
  /** Dijalankan setelah passcode benar. Bila melempar error, pesan ditampilkan. */
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

/**
 * Dialog konfirmasi passcode untuk aksi pengelola yang sensitif.
 *
 * Passcode diperiksa terhadap hash, bukan teks polos, dan setiap kegagalan
 * dihitung. Dialog ini tidak menggantikan aturan Firestore; ia menambah satu
 * langkah konfirmasi bila sesi administrator diambil alih di perangkat terbuka.
 */
export function AdminPasscodeDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "default",
  onConfirm,
  onClose,
}: AdminPasscodeDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPasscode("");
    setError("");
    setPending(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
      trapFocus(dialogRef.current, event);
    };
    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose, pending]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setError("");

    const result = await verifyAdminPasscode(passcode);
    if (!result.ok) {
      setError(result.error);
      setPasscode("");
      inputRef.current?.focus();
      return;
    }

    setPending(true);
    try {
      await onConfirm();
      setPasscode("");
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Aksi gagal dijalankan. Coba lagi.",
      );
      setPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[96]">
      <div
        className="fixed inset-0 bg-pixel-line/80 animate-fade-in"
        onClick={() => {
          if (!pending) onClose();
        }}
        aria-hidden="true"
      />
      <div className="relative flex min-h-full items-center justify-center p-3 sm:p-6">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-passcode-title"
          aria-describedby="admin-passcode-description"
          tabIndex={-1}
          className="w-full max-w-md border-4 border-pixel-line bg-pixel-cream shadow-panel"
        >
          <div className="flex items-start justify-between gap-3 border-b-4 border-pixel-line bg-pixel-panel px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-sun text-pixel-line">
                <LockKeyhole size={14} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line">
                  Konfirmasi pengelola
                </p>
                <h2
                  id="admin-passcode-title"
                  className="truncate text-[12px] font-bold text-pixel-line"
                >
                  {title}
                </h2>
              </div>
            </div>
            <PixelCloseButton
              onClick={() => {
                if (!pending) onClose();
              }}
              label="Tutup konfirmasi passcode"
            />
          </div>

          <form onSubmit={handleSubmit} className="p-4 sm:p-5">
            <p
              id="admin-passcode-description"
              className="text-[11px] leading-relaxed text-pixel-ink/80"
            >
              {description}
            </p>

            {error ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 border-2 border-rose-700 bg-rose-50 p-2.5 text-[10.5px] leading-relaxed text-rose-900"
              >
                <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                {error}
              </div>
            ) : null}

            <label
              htmlFor="admin-passcode-input"
              className="mt-3.5 block font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line"
            >
              Passcode pengelola
            </label>
            <div className="relative mt-1.5">
              <KeyRound
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pixel-line/60"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="admin-passcode-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={16}
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                disabled={pending}
                className="h-11 w-full border-2 border-pixel-line bg-white pl-9 pr-3 text-[13px] tracking-[0.18em] text-pixel-line shadow-inset-field outline-none focus:border-pixel-wood-cta disabled:opacity-60"
                placeholder="••••••"
              />
            </div>

            <p className="mt-2 flex items-start gap-1.5 text-[9.5px] leading-relaxed text-pixel-ink/75">
              <ShieldCheck size={11} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
              Passcode tidak disimpan di perangkat. Setelah beberapa kali salah,
              konfirmasi dikunci sementara.
            </p>

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={pending}
                className="btn-secondary justify-center"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pending || passcode.trim().length === 0}
                className={cn(
                  "btn-primary justify-center",
                  tone === "danger" && "bg-rose-700 text-white hover:bg-rose-800",
                )}
              >
                {pending ? (
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                ) : (
                  <LockKeyhole size={13} aria-hidden="true" />
                )}
                {pending ? "Memproses…" : confirmLabel}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
