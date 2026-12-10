"use client";

import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getIdTokenResult,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { REGIONS } from "@/lib/data";
import { NOTIFICATIONS } from "@/lib/notify";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import type { AuthResult, RegisterInput, UserProfile } from "@/types";
import { createFirebaseClient, isFirebaseConfigured } from "@/utils/firebase/client";

interface AuthContextValue {
  user: UserProfile | null;
  isHydrated: boolean;
  isFirebaseMode: boolean;
  /** Akun memiliki peran administrator (custom claim atau profil). */
  isAdmin: boolean;
  /** Akun ditugaskan sebagai penanggung jawab daerah. */
  isPjDaerah: boolean;
  /** Akun boleh membuka panel pengelola (admin atau PJ daerah). */
  isModerator: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (input: RegisterInput) => Promise<AuthResult>;
  /** Kirim tautan atur ulang kata sandi ke email terdaftar. */
  resetPassword: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<AuthResult>;
  changePassword: (currentPassword: string, nextPassword: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

function validateRegistration(input: RegisterInput): string | null {
  if (normalizeName(input.name).length < 3) {
    return "Nama minimal 3 karakter agar laporan mudah dikenali.";
  }
  if (!EMAIL_PATTERN.test(normalizeEmail(input.email))) {
    return "Alamat email belum valid. Contoh: nama@email.com.";
  }
  if (input.password.length < 8) {
    return "Kata sandi minimal 8 karakter.";
  }
  if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    return "Kata sandi perlu mengandung huruf dan angka.";
  }
  return null;
}

function resolveRegionId(regionId?: string): string {
  return REGIONS.some((region) => region.id === regionId) ? (regionId as string) : "all";
}

/**
 * Pesan error Firebase Auth dipetakan lewat `code` resmi agar pengguna
 * mendapat penjelasan yang jelas, bukan pesan generik.
 */
function mapAuthError(
  error: { code?: string; message?: string } | string,
  fallback = "Terjadi kendala. Silakan coba lagi.",
): string {
  const code = typeof error === "string" ? undefined : error.code;
  const message = typeof error === "string" ? error : (error.message ?? "");
  const value = message.toLowerCase();

  switch (code) {
    case "auth/email-already-in-use":
      return "Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.";
    case "auth/invalid-email":
      return "Alamat email belum valid. Contoh: nama@email.com.";
    case "auth/weak-password":
      return "Kata sandi terlalu lemah. Gunakan minimal 8 karakter berisi huruf dan angka.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email atau kata sandi belum cocok. Periksa kembali lalu coba lagi.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.";
    case "auth/network-request-failed":
      return "Server Firebase belum dapat dijangkau. Periksa koneksi internet lalu coba lagi.";
    case "auth/requires-recent-login":
      return "Demi keamanan, silakan masuk ulang sebelum menghapus akun.";
    case "auth/operation-not-allowed":
      return "Metode masuk email/kata sandi belum diaktifkan. Hubungi pengelola PRAJVALA.";
    case "auth/configuration-not-found":
      return "Layanan autentikasi Firebase belum diaktifkan untuk proyek ini. Hubungi pengelola PRAJVALA.";
    case "auth/user-disabled":
      return "Akun ini dinonaktifkan. Hubungi pengelola PRAJVALA.";
    case "permission-denied":
      return "Akses data ditolak. Pastikan aturan Firestore sudah dipasang.";
    default:
      break;
  }

  if (value.includes("network") || value.includes("offline")) {
    return "Server Firebase belum dapat dijangkau. Periksa koneksi internet lalu coba lagi.";
  }
  if (value.includes("configuration-not-found") || value.includes("configuration_not_found")) {
    return "Layanan autentikasi Firebase belum diaktifkan untuk proyek ini. Hubungi pengelola PRAJVALA.";
  }
  if (value.includes("permission")) {
    return "Akses data ditolak. Pastikan aturan Firestore sudah dipasang.";
  }
  return fallback;
}

function metadataName(user: FirebaseUser): string {
  const displayName = user.displayName?.trim();
  if (displayName && displayName.length >= 3) return normalizeName(displayName);
  const email = user.email ?? "";
  return email.split("@")[0] || "Warga PRAJVALA";
}

async function profileFromFirebase(user: FirebaseUser): Promise<UserProfile> {
  const fallback: UserProfile = {
    id: user.uid,
    name: metadataName(user),
    email: user.email ?? "",
    regionId: "all",
    createdAt: user.metadata.creationTime ?? new Date().toISOString(),
    source: "firebase",
    role: "warga",
    suspended: false,
  };

  // Custom claim adalah sumber kebenaran utama. Peran `pj_daerah` dan
  // `warga` dibaca dari dokumen profil; klaim admin selalu menang.
  let claimAdmin = false;
  try {
    const token = await getIdTokenResult(user, true);
    if (token.claims.admin === true) claimAdmin = true;
  } catch {
    // Token gagal dibaca (offline). Peran admin tidak diberikan secara default.
  }

  const client = createFirebaseClient();
  if (!client) {
    return { ...fallback, role: claimAdmin ? "admin" : "warga" };
  }

  try {
    const snapshot = await getDoc(doc(client.db, "profiles", user.uid));
    if (snapshot.exists()) {
      const data = snapshot.data();
      const storedRole: UserProfile["role"] =
        data.role === "admin" || data.role === "pj_daerah" ? data.role : "warga";

      return {
        ...fallback,
        role: claimAdmin ? "admin" : storedRole,
        name:
          typeof data.fullName === "string" && data.fullName.trim().length >= 3
            ? data.fullName.trim()
            : fallback.name,
        regionId: resolveRegionId(
          typeof data.regionId === "string" ? data.regionId : undefined,
        ),
        suspended: data.suspended === true,
      };
    }
  } catch {
    // Dokumen profil belum tersedia; metadata auth tetap dapat dipakai.
  }

  return { ...fallback, role: claimAdmin ? "admin" : "warga" };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const client = createFirebaseClient();

    if (!client) {
      setUser(null);
      setIsHydrated(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(client.auth, (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setIsHydrated(true);
        return;
      }

      void profileFromFirebase(firebaseUser).then(async (profile) => {
        if (profile.suspended) {
          // Sesi lama milik akun yang baru ditangguhkan harus dihentikan.
          try {
            const activeClient = createFirebaseClient();
            if (activeClient) await signOut(activeClient.auth);
          } catch {
            // Abaikan; state di memori tetap dibersihkan.
          }
          setUser(null);
          setIsHydrated(true);
          return;
        }
        setUser(profile);
        setIsHydrated(true);
      });
    });

    return unsubscribe;
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const normalized = normalizeEmail(email);
      if (!EMAIL_PATTERN.test(normalized)) {
        return { ok: false, error: "Masukkan alamat email yang valid." };
      }
      if (password.length === 0) {
        return { ok: false, error: "Masukkan kata sandi akun Anda." };
      }

      const client = createFirebaseClient();
      if (!client) {
        return {
          ok: false,
          error: "Firebase belum dikonfigurasi. Hubungi pengelola PRAJVALA.",
        };
      }

      const limited = checkRateLimit(`login:${normalized}`, {
        action: "mencoba masuk",
        rule: { limit: 6, windowMs: 10 * 60 * 1000 },
      });
      if (limited) return { ok: false, error: limited };

      try {
        const credential = await signInWithEmailAndPassword(
          client.auth,
          normalized,
          password,
        );
        const profile = await profileFromFirebase(credential.user);
        if (profile.suspended) {
          try {
            await signOut(client.auth);
          } catch {
            // Abaikan; pengguna tetap tidak diberi sesi di aplikasi.
          }
          setUser(null);
          return {
            ok: false,
            error:
              "Akun ini ditangguhkan oleh pengelola. Hubungi pengelola PRAJVALA untuk mengaktifkannya kembali.",
          };
        }
        resetRateLimit(`login:${normalized}`);
        setUser(profile);
        NOTIFICATIONS.login();
        return { ok: true, message: "Berhasil masuk." };
      } catch (error) {
        return { ok: false, error: mapAuthError(error as { code?: string }) };
      }
    },
    [],
  );

  const register = useCallback(async (input: RegisterInput): Promise<AuthResult> => {
    const validationError = validateRegistration(input);
    if (validationError) return { ok: false, error: validationError };

    const client = createFirebaseClient();
    if (!client) {
      return {
        ok: false,
        error: "Firebase belum dikonfigurasi. Hubungi pengelola PRAJVALA.",
      };
    }

    const normalized = normalizeEmail(input.email);
    const displayName = normalizeName(input.name);

    const limited = checkRateLimit(`register:${normalized}`, {
      action: "mendaftar akun",
      rule: { limit: 3, windowMs: 60 * 60 * 1000 },
    });
    if (limited) return { ok: false, error: limited };

    try {
      const credential = await createUserWithEmailAndPassword(
        client.auth,
        normalized,
        input.password,
      );

      await updateProfile(credential.user, { displayName });

      const profile: UserProfile = {
        id: credential.user.uid,
        name: displayName,
        email: normalized,
        regionId: resolveRegionId(input.regionId),
        createdAt: new Date().toISOString(),
        source: "firebase",
        role: "warga",
      };

      try {
        await setDoc(doc(client.db, "profiles", credential.user.uid), {
          fullName: profile.name,
          regionId: profile.regionId,
          email: profile.email,
          role: "warga",
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        // Akun Auth sudah jadi; profil dapat dilengkapi saat login berikutnya.
        console.error("Gagal menyimpan profil Firebase:", error);
      }

      setUser(profile);
      NOTIFICATIONS.registered();
      return { ok: true, message: "Akun berhasil dibuat dan Anda sudah masuk." };
    } catch (error) {
      return { ok: false, error: mapAuthError(error as { code?: string }) };
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthResult> => {
    const normalized = normalizeEmail(email);
    if (!EMAIL_PATTERN.test(normalized)) {
      return { ok: false, error: "Masukkan alamat email yang valid." };
    }

    const client = createFirebaseClient();
    if (!client) {
      return {
        ok: false,
        error: "Firebase belum dikonfigurasi. Hubungi pengelola PRAJVALA.",
      };
    }

    const limited = checkRateLimit(`reset:${normalized}`, {
      action: "meminta atur ulang kata sandi",
      rule: { limit: 3, windowMs: 15 * 60 * 1000 },
    });
    if (limited) return { ok: false, error: limited };

    try {
      await sendPasswordResetEmail(client.auth, normalized);
      return {
        ok: true,
        message: `Tautan atur ulang dikirim ke ${normalized}. Periksa kotak masuk dan folder spam.`,
      };
    } catch (error) {
      const code = (error as { code?: string }).code;
      // Jangan bocorkan apakah email terdaftar. Untuk email yang tidak ada,
      // Firebase mengembalikan user-not-found; tampilkan pesan yang sama.
      if (code === "auth/user-not-found") {
        return {
          ok: true,
          message: `Jika ${normalized} terdaftar, tautan atur ulang sudah dikirim. Periksa kotak masuk dan folder spam.`,
        };
      }
      return { ok: false, error: mapAuthError(error as { code?: string }) };
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const client = createFirebaseClient();
    if (client) {
      try {
        await signOut(client.auth);
      } catch {
        // Sesi di memori tetap dibersihkan meski server tidak terjangkau.
      }
    }
    setUser(null);
    NOTIFICATIONS.logout();
  }, []);

  const deleteAccount = useCallback(async (): Promise<AuthResult> => {
    const client = createFirebaseClient();
    const current = client?.auth.currentUser;

    if (!client || !current) {
      return { ok: false, error: "Tidak ada akun yang sedang aktif." };
    }

    try {
      try {
        await deleteDoc(doc(client.db, "profiles", current.uid));
      } catch {
        // Profil mungkin sudah tidak ada; lanjutkan penghapusan akun.
      }

      await deleteUser(current);
      setUser(null);
      return { ok: true, message: "Akun berhasil dihapus." };
    } catch (error) {
      return { ok: false, error: mapAuthError(error as { code?: string }) };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, nextPassword: string): Promise<AuthResult> => {
      const client = createFirebaseClient();
      const current = client?.auth.currentUser;

      if (!client || !current || !current.email) {
        return { ok: false, error: "Masuk ke akun Anda terlebih dahulu." };
      }
      if (nextPassword.length < 8) {
        return { ok: false, error: "Kata sandi baru minimal 8 karakter." };
      }
      if (!/[A-Za-z]/.test(nextPassword) || !/\d/.test(nextPassword)) {
        return { ok: false, error: "Kata sandi baru perlu mengandung huruf dan angka." };
      }
      if (currentPassword === nextPassword) {
        return { ok: false, error: "Kata sandi baru harus berbeda dari yang sekarang." };
      }

      const limited = checkRateLimit(`password:${current.uid}`, {
        action: "mengubah kata sandi",
        rule: { limit: 5, windowMs: 15 * 60 * 1000 },
      });
      if (limited) return { ok: false, error: limited };

      try {
        const credential = EmailAuthProvider.credential(current.email, currentPassword);
        await reauthenticateWithCredential(current, credential);
        await updatePassword(current, nextPassword);
        return { ok: true, message: "Kata sandi berhasil diperbarui." };
      } catch (error) {
        return { ok: false, error: mapAuthError(error as { code?: string }) };
      }
    },
    [],
  );

  const value = useMemo(
    () => ({
      user,
      isHydrated,
      isFirebaseMode: isFirebaseConfigured,
      isAdmin: user?.role === "admin",
      isPjDaerah: user?.role === "pj_daerah",
      isModerator: user?.role === "admin" || user?.role === "pj_daerah",
      login,
      register,
      resetPassword,
      logout,
      deleteAccount,
      changePassword,
    }),
    [
      user,
      isHydrated,
      login,
      register,
      resetPassword,
      logout,
      deleteAccount,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return context;
}
