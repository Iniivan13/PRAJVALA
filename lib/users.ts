import {
  collection,
  doc,
  getDocs,
  Timestamp,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { checkRateLimit } from "@/lib/rate-limit";
import type { UserRole } from "@/types";
import { createFirebaseClient } from "@/utils/firebase/client";

/**
 * Direktori pengguna untuk panel administrator.
 *
 * Data berasal dari koleksi `profiles` yang sudah dibuat saat pendaftaran.
 * Custom claim tetap menjadi jalur bootstrap administrator pertama; setelah
 * itu peran pengelola dapat diatur dari panel ini dan ditegakkan oleh aturan
 * Firestore. Klien tidak dapat menaikkan perannya sendiri.
 */

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  warga: "Warga",
  pj_daerah: "Penanggung Jawab Daerah",
  admin: "Administrator",
};

export const USER_ROLE_HINT: Record<UserRole, string> = {
  warga: "Dapat mengirim laporan dan dukungan seperti biasa.",
  pj_daerah: "Dapat meninjau laporan di wilayah yang ditugaskan.",
  admin: "Akses penuh: moderasi, bukti resmi, pengguna, dan log audit.",
};

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  regionId: string;
  role: UserRole;
  createdAt: string;
  updatedAt?: string;
  promotedBy?: string;
  /** Akun yang ditangguhkan tidak dapat masuk atau menulis sampai diaktifkan. */
  suspended: boolean;
  suspendedAt?: string;
  suspendedBy?: string;
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return "";
}

function mapUser(id: string, data: DocumentData): ManagedUser {
  const role: UserRole =
    data.role === "admin" || data.role === "pj_daerah" ? data.role : "warga";

  return {
    id,
    name:
      typeof data.fullName === "string" && data.fullName.trim().length > 0
        ? data.fullName.trim()
        : "Warga PRAJVALA",
    email: typeof data.email === "string" ? data.email : "",
    regionId: typeof data.regionId === "string" ? data.regionId : "all",
    role,
    createdAt: toIso(data.createdAt),
    updatedAt:
      typeof data.updatedAt !== "undefined" ? toIso(data.updatedAt) : undefined,
    promotedBy:
      typeof data.promotedBy === "string" ? data.promotedBy : undefined,
    suspended: data.suspended === true,
    suspendedAt:
      typeof data.suspendedAt !== "undefined"
        ? toIso(data.suspendedAt)
        : undefined,
    suspendedBy:
      typeof data.suspendedBy === "string" ? data.suspendedBy : undefined,
  };
}

const ROLE_ORDER: UserRole[] = ["admin", "pj_daerah", "warga"];

/**
 * Memilih satu dokumen profil terbaik saat ada beberapa dokumen dengan email
 * yang sama. Peran pengelola menang agar akun yang sudah punya akses tidak
 * hilang dari pandangan; bila seri, dokumen yang paling awal dibuat dipakai.
 */
function preferProfile(candidate: ManagedUser, current: ManagedUser): boolean {
  const candidateRank = ROLE_ORDER.indexOf(candidate.role);
  const currentRank = ROLE_ORDER.indexOf(current.role);
  if (candidateRank !== currentRank) return candidateRank < currentRank;

  const candidateCreated = Date.parse(candidate.createdAt);
  const currentCreated = Date.parse(current.createdAt);
  const candidateTime = Number.isNaN(candidateCreated)
    ? Number.POSITIVE_INFINITY
    : candidateCreated;
  const currentTime = Number.isNaN(currentCreated)
    ? Number.POSITIVE_INFINITY
    : currentCreated;
  if (candidateTime !== currentTime) return candidateTime < currentTime;

  // Fallback deterministik agar urutan tidak berubah antar pemuatan.
  return candidate.id < current.id;
}

/**
 * Menggabungkan dokumen profil yang emailnya sama. Duplikat dapat muncul bila
 * dokumen lama tertinggal setelah akun dibuat ulang dengan email yang sama;
 * menghapus dokumen secara otomatis terlalu berisiko, jadi penggabungan
 * dilakukan di lapisan baca.
 */
export function dedupeManagedUsers(users: ManagedUser[]): ManagedUser[] {
  const byEmail = new Map<string, ManagedUser>();
  const withoutEmail: ManagedUser[] = [];

  users.forEach((user) => {
    const key = user.email.trim().toLowerCase();
    if (!key) {
      withoutEmail.push(user);
      return;
    }
    const current = byEmail.get(key);
    if (!current || preferProfile(user, current)) {
      byEmail.set(key, user);
    }
  });

  return [...byEmail.values(), ...withoutEmail];
}

export interface UserDirectorySnapshot {
  users: ManagedUser[];
  /** Jumlah dokumen profil mentah sebelum digabung. */
  rawCount: number;
  /** Jumlah dokumen yang digabung karena emailnya sama. */
  duplicateCount: number;
}

export async function getUserDirectory(): Promise<UserDirectorySnapshot> {
  const client = createFirebaseClient();
  if (!client) return { users: [], rawCount: 0, duplicateCount: 0 };

  const snapshot = await getDocs(collection(client.db, "profiles"));
  const mapped = snapshot.docs.map((item) => mapUser(item.id, item.data()));
  const users = dedupeManagedUsers(mapped).sort((a, b) => {
    if (a.role !== b.role) {
      return ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return {
    users,
    rawCount: mapped.length,
    duplicateCount: mapped.length - users.length,
  };
}

export async function getAllUsers(): Promise<ManagedUser[]> {
  const { users } = await getUserDirectory();
  return users;
}

function rateLimitFor(action: string, actorId: string): void {
  const message = checkRateLimit(`admin:${action}:${actorId}`, {
    action:
      action === "role"
        ? "mengubah peran pengguna"
        : "mengubah status penangguhan pengguna",
    rule: { limit: 10, windowMs: 10 * 60 * 1000 },
  });
  if (message) throw new Error(message);
}

function requireAdminClient(): NonNullable<ReturnType<typeof createFirebaseClient>> {
  const client = createFirebaseClient();
  if (!client || !client.auth.currentUser) {
    throw new Error("Masuk sebagai administrator untuk mengelola pengguna.");
  }
  return client;
}

function mapWriteError(error: unknown, fallback: string): never {
  throw new Error(
    error instanceof Error && error.message.includes("permission")
      ? `${fallback} Pastikan akun Anda masih memiliki akses administrator.`
      : `${fallback} Coba lagi.`,
  );
}

export async function updateUserRole(input: {
  uid: string;
  role: UserRole;
  regionId: string;
  actorId: string;
}): Promise<void> {
  const client = requireAdminClient();
  if (input.role === "pj_daerah" && input.regionId === "all") {
    throw new Error("Pilih wilayah tugas untuk penanggung jawab daerah.");
  }
  rateLimitFor("role", input.actorId);

  try {
    await updateDoc(doc(client.db, "profiles", input.uid), {
      role: input.role,
      regionId: input.regionId,
      updatedAt: Timestamp.now(),
      promotedBy: input.actorId,
    });
  } catch (error) {
    mapWriteError(error, "Peran gagal disimpan.");
  }
}

export async function setUserSuspension(input: {
  uid: string;
  suspended: boolean;
  actorId: string;
}): Promise<void> {
  const client = requireAdminClient();
  if (input.uid === input.actorId) {
    throw new Error("Anda tidak dapat menangguhkan akun sendiri.");
  }
  rateLimitFor("suspend", input.actorId);

  try {
    await updateDoc(doc(client.db, "profiles", input.uid), {
      suspended: input.suspended,
      suspendedAt: input.suspended ? Timestamp.now() : null,
      suspendedBy: input.actorId,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    mapWriteError(
      error,
      input.suspended
        ? "Akun gagal ditangguhkan."
        : "Akun gagal diaktifkan kembali.",
    );
  }
}
