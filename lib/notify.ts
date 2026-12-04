import type { TranslationVars } from "@/lib/i18n/dictionaries";

export type NotificationTone = "success" | "info";

export type NotificationIcon = "login" | "logout" | "account" | "language";

export type AppNotificationInput = {
  title: string;
  description?: string;
  tone?: NotificationTone;
  icon?: NotificationIcon;
  /** Durasi tampil dalam milidetik. Default 4800. */
  duration?: number;
  /** Nilai untuk placeholder {nama} pada judul/deskripsi. */
  vars?: TranslationVars;
};

export type AppNotification = Required<Pick<AppNotificationInput, "title">> &
  Omit<AppNotificationInput, "title"> & {
    id: string;
  };

export const NOTIFY_EVENT = "prajvala:notify";

let sequence = 0;

/**
 * Menampilkan pop-up pemberitahuan dari mana saja di sisi klien.
 *
 * Teks yang dikirim adalah teks sumber berbahasa Indonesia; ToastHost
 * menerjemahkannya saat render sehingga bahasa yang sedang aktif selalu dipakai.
 */
export function notify(input: AppNotificationInput): void {
  if (typeof window === "undefined") return;
  sequence += 1;
  const detail: AppNotification = {
    id: `notify-${Date.now()}-${sequence}`,
    tone: input.tone ?? "success",
    icon: input.icon ?? "account",
    duration: input.duration ?? 4800,
    ...input,
  };
  window.dispatchEvent(new CustomEvent<AppNotification>(NOTIFY_EVENT, { detail }));
}

export const NOTIFICATIONS = {
  login: () =>
    notify({
      title: "Anda berhasil login",
      description: "Selamat datang kembali di PRAJVALA.",
      tone: "success",
      icon: "login",
    }),
  logout: () =>
    notify({
      title: "Anda telah logout",
      description: "Sesi Anda sudah diakhiri dengan aman.",
      tone: "info",
      icon: "logout",
    }),
  registered: () =>
    notify({
      title: "Akun berhasil dibuat",
      description: "Akun Anda siap digunakan.",
      tone: "success",
      icon: "account",
    }),
} as const;