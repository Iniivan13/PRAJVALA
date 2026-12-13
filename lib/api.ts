import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import type {
  CitizenReport,
  ModerationStatus,
  NewReportInput,
  Suitability,
  UserProfile,
} from "@/types";
import { clamp, initialsFor, maskName } from "@/lib/utils";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import { getProject } from "@/lib/data";
import { createFirebaseClient } from "@/utils/firebase/client";

export const SCORE_EFFECT: Record<Suitability, number> = {
  "Sesuai Target": 3,
  Terlambat: -4,
  "Indikasi Kejanggalan": -9,
};

/**
 * Satu definisi "laporan boleh tampil publik" untuk semua permukaan.
 *
 * Papan laporan dan detail proyek memakai fungsi yang sama supaya laporan yang
 * terlihat di satu tempat tidak menghilang di tempat lain. Dokumen lama bisa
 * hanya punya `verified` tanpa `moderationStatus`, jadi keduanya diperiksa.
 */
export function isPublicReport(
  report: Pick<CitizenReport, "verified" | "moderationStatus">,
): boolean {
  return report.moderationStatus === "verified" || report.verified === true;
}

/**
 * Laporan yang boleh dilihat penonton.
 *
 * Semua laporan ditampilkan (termasuk yang belum diverifikasi); statusnya
 * ditandai lewat chip "Menunggu tinjauan" / "Ditandai" / "Lolos moderasi" di
 * kartu. Ini menjaga satu papan laporan terpusat untuk seluruh wilayah.
 */
export function isReportVisibleToViewer(
  _report: Pick<CitizenReport, "verified" | "moderationStatus" | "isUserSubmitted">,
  _isAdmin = false,
): boolean {
  // Parameter dipertahankan agar pemanggil dapat menambahkan kebijakan
  // penyaringan di masa depan tanpa mengubah tanda tangan fungsi.
  void _report;
  void _isAdmin;
  return true;
}

export function computeValidationScore(
  baseScore: number,
  reports: {
    suitability: Suitability;
    isUserSubmitted?: boolean;
    verified?: boolean;
  }[],
): number {
  const adjustment = reports
    .filter((report) => report.isUserSubmitted && report.verified !== false)
    .reduce((sum, report) => sum + SCORE_EFFECT[report.suitability], 0);
  return clamp(Math.round(baseScore + adjustment), 12, 99);
}

type StoredReport = NewReportInput & {
  id: string;
  createdAt: string;
  upvotes: number;
  regionId: string;
  verified: boolean;
  official: boolean;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  moderatedAt?: string;
  /** Hanya diisi dari dokumen privat milik penonton; tidak pernah publik. */
  isOwn?: boolean;
};

const NOT_CONFIGURED =
  "Firebase belum dikonfigurasi. Hubungi pengelola PRAJVALA.";

function requireClient() {
  const client = createFirebaseClient();
  if (!client) {
    throw new Error(NOT_CONFIGURED);
  }
  return client;
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapReport(id: string, data: DocumentData): StoredReport {
  // Status verifikasi yang tidak tercatat tidak boleh dianggap sudah lolos
  // moderasi. Default ke false agar badge tidak pernah menyesatkan.
  const verified = typeof data.verified === "boolean" ? data.verified : false;
  const moderationStatus: ModerationStatus =
    data.moderationStatus === "pending" ||
    data.moderationStatus === "verified" ||
    data.moderationStatus === "flagged"
      ? data.moderationStatus
      : verified
        ? "verified"
        : "pending";

  const official = data.official === true;
  const rawAuthor =
    typeof data.authorName === "string" ? data.authorName : "Warga Anonim";
  const safeAuthor =
    official || rawAuthor === "Warga Anonim"
      ? rawAuthor
      : maskName(rawAuthor);

  return {
    id,
    projectId: typeof data.projectId === "string" ? data.projectId : "",
    author: safeAuthor,
    suitability: data.suitability as Suitability,
    rating: typeof data.rating === "number" ? data.rating : 0,
    comment: typeof data.comment === "string" ? data.comment : "",
    photoUrl: typeof data.photoUrl === "string" ? data.photoUrl : undefined,
    regionId:
      typeof data.regionId === "string"
        ? data.regionId
        : (getProject(typeof data.projectId === "string" ? data.projectId : "")
            ?.regionId ?? ""),
    createdAt: toIso(data.createdAt),
    upvotes: typeof data.upvoteCount === "number" ? data.upvoteCount : 0,
    verified,
    official,
    moderationStatus,
    moderationNote:
      typeof data.moderationNote === "string" ? data.moderationNote : undefined,
    moderatedAt: data.moderatedAt ? toIso(data.moderatedAt) : undefined,
  };
}

/**
 * Pemilik laporan disimpan di koleksi privat. Fungsi ini hanya mengembalikan
 * ID laporan milik penonton, bukan UID siapa pun.
 */
async function loadOwnedReportIds(
  client: NonNullable<ReturnType<typeof createFirebaseClient>>,
  viewerId: string | undefined,
): Promise<Set<string>> {
  if (!viewerId) return new Set();
  try {
    const owned = await getDocs(
      query(
        collection(client.db, "reportPrivate"),
        where("authorId", "==", viewerId),
      ),
    );
    return new Set(owned.docs.map((item) => item.id));
  } catch {
    return new Set();
  }
}

function sortNewestFirst(reports: StoredReport[]): StoredReport[] {
  return reports
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export const prajvalaApi = {
  async getReports(
    projectId: string,
    viewerId?: string,
  ): Promise<StoredReport[]> {
    const client = createFirebaseClient();
    if (!client) return [];

    const [snapshot, ownedIds] = await Promise.all([
      getDocs(
        query(collection(client.db, "reports"), where("projectId", "==", projectId)),
      ),
      loadOwnedReportIds(client, viewerId),
    ]);

    return sortNewestFirst(
      snapshot.docs.map((item) => ({
        ...mapReport(item.id, item.data()),
        isOwn: ownedIds.has(item.id),
      })),
    );
  },

  async getAllReports(viewerId?: string): Promise<StoredReport[]> {
    const client = createFirebaseClient();
    if (!client) return [];

    const [snapshot, ownedIds] = await Promise.all([
      getDocs(collection(client.db, "reports")),
      loadOwnedReportIds(client, viewerId),
    ]);
    return sortNewestFirst(
      snapshot.docs.map((item) => ({
        ...mapReport(item.id, item.data()),
        isOwn: ownedIds.has(item.id),
      })),
    );
  },

  async submitReport(input: NewReportInput): Promise<StoredReport> {
    const client = requireClient();
    const rawAuthor = input.author?.trim() || "Warga Anonim";
    // Jangan pernah menyimpan nama lengkap. Sentinel "Warga Anonim" dipertahankan
    // apa adanya dan nama pendek jatuh ke label anonim.
    const maskedAuthor =
      rawAuthor === "Warga Anonim" ? rawAuthor : maskName(rawAuthor);
    const safeAuthorName =
      maskedAuthor.length >= 3 ? maskedAuthor : "Warga Anonim";

    const uid = client.auth.currentUser?.uid;
    if (!uid) {
      throw new Error("Masuk ke akun Anda terlebih dahulu untuk mengirim laporan.");
    }

    enforceRateLimit(`report:${uid}`, RATE_LIMIT_POLICIES.reportSubmit);

    const payload = {
      projectId: input.projectId,
      authorName: safeAuthorName,
      suitability: input.suitability,
      rating: input.rating,
      comment: input.comment.trim(),
      photoUrl: input.photoUrl ?? null,
      regionId: getProject(input.projectId)?.regionId ?? null,
      upvoteCount: 0,
      verified: false,
      moderationStatus: "pending" as ModerationStatus,
      createdAt: Timestamp.now(),
    };

    try {
      const reportRef = doc(collection(client.db, "reports"));
      const batch = writeBatch(client.db);
      batch.set(reportRef, payload);
      batch.set(doc(client.db, "reportPrivate", reportRef.id), {
        authorId: uid,
        createdAt: Timestamp.now(),
      });
      await batch.commit();
      return { ...mapReport(reportRef.id, payload), isOwn: true };
    } catch (error) {
      throw new Error(
        error instanceof Error && error.message.includes("permission")
          ? "Laporan gagal disimpan karena akses ditolak. Masuk ulang lalu coba lagi."
          : "Laporan gagal disimpan. Periksa koneksi Anda lalu coba lagi.",
      );
    }
  },

  /**
   * Warga memperbarui laporan miliknya sendiri.
   *
   * Kepemilikan diperiksa lewat `reportPrivate` (bukan field publik), dan
   * setiap perubahan isi mengembalikan laporan ke antrean tinjauan. Dengan
   * begitu, laporan yang sudah diverifikasi tidak dapat diubah diam-diam
   * setelah moderator memberinya badge.
   */
  async updateReport(
    reportId: string,
    input: {
      suitability: Suitability;
      rating: number;
      comment: string;
      photoUrl?: string;
    },
  ): Promise<StoredReport> {
    const client = requireClient();
    const uid = client.auth.currentUser?.uid;
    if (!uid) {
      throw new Error("Masuk ke akun Anda terlebih dahulu untuk mengubah laporan.");
    }

    enforceRateLimit(`report:edit:${uid}`, RATE_LIMIT_POLICIES.reportEdit);

    const privateSnapshot = await getDoc(
      doc(client.db, "reportPrivate", reportId),
    );
    if (
      !privateSnapshot.exists() ||
      privateSnapshot.data().authorId !== uid
    ) {
      throw new Error("Anda hanya dapat mengubah laporan yang Anda kirim.");
    }

    try {
      await updateDoc(doc(client.db, "reports", reportId), {
        suitability: input.suitability,
        rating: input.rating,
        comment: input.comment.trim(),
        photoUrl: input.photoUrl ?? null,
        verified: false,
        moderationStatus: "pending" as ModerationStatus,
        // Catatan lama dibersihkan agar tidak menempel pada isi yang baru.
        moderationNote: null,
        moderatedAt: null,
      });

      const updated = await getDoc(doc(client.db, "reports", reportId));
      if (!updated.exists()) {
        throw new Error("Laporan tidak ditemukan.");
      }
      return { ...mapReport(reportId, updated.data()), isOwn: true };
    } catch (error) {
      if (error instanceof Error && error.message.includes("permission")) {
        throw new Error(
          "Laporan belum dapat diubah. Pastikan Anda pemilik laporan lalu coba lagi.",
        );
      }
      throw error;
    }
  },

  /**
   * Menerbitkan bukti resmi pengelola. Hanya akun dengan custom claim `admin`
   * yang lolos Firestore Rules; pemeriksaan di klien hanya untuk UX.
   */
  async publishOfficialEvidence(input: {
    projectId: string;
    suitability: Suitability;
    rating: number;
    comment: string;
    photoUrl: string;
  }): Promise<StoredReport> {
    const client = requireClient();
    const uid = client.auth.currentUser?.uid;
    if (!uid) {
      throw new Error("Masuk sebagai administrator untuk menerbitkan bukti resmi.");
    }

    enforceRateLimit(
      `admin:publish:${uid}`,
      RATE_LIMIT_POLICIES.officialPublish,
    );

    const payload = {
      projectId: input.projectId,
      authorName: "Tim PRAJVALA",
      suitability: input.suitability,
      rating: input.rating,
      comment: input.comment.trim(),
      photoUrl: input.photoUrl,
      regionId: getProject(input.projectId)?.regionId ?? null,
      upvoteCount: 0,
      verified: true,
      official: true,
      moderationStatus: "verified" as ModerationStatus,
      moderatedAt: Timestamp.now(),
      createdAt: Timestamp.now(),
    };

    try {
      const reportRef = doc(collection(client.db, "reports"));
      const batch = writeBatch(client.db);
      batch.set(reportRef, payload);
      batch.set(doc(client.db, "reportPrivate", reportRef.id), {
        authorId: uid,
        moderatedBy: uid,
        createdAt: Timestamp.now(),
      });
      await batch.commit();
      return mapReport(reportRef.id, payload);
    } catch (error) {
      throw new Error(
        error instanceof Error && error.message.includes("permission")
          ? "Bukti resmi gagal diterbitkan. Pastikan akun Anda masih memiliki peran administrator."
          : "Bukti resmi gagal diterbitkan. Periksa koneksi lalu coba lagi.",
      );
    }
  },

  async moderateReport(
    reportId: string,
    status: ModerationStatus,
    note?: string,
  ): Promise<void> {
    const client = requireClient();
    const uid = client.auth.currentUser?.uid;
    if (!uid) {
      throw new Error("Masuk sebagai administrator untuk meninjau laporan.");
    }

    enforceRateLimit(
      `admin:moderate:${uid}`,
      RATE_LIMIT_POLICIES.reportModerate,
    );

    try {
      const batch = writeBatch(client.db);
      batch.update(doc(client.db, "reports", reportId), {
        verified: status === "verified",
        moderationStatus: status,
        moderationNote: note?.trim() ? note.trim() : null,
        moderatedAt: Timestamp.now(),
      });
      await batch.commit();
    } catch (error) {
      throw new Error(
        error instanceof Error && error.message.includes("permission")
          ? "Tinjauan gagal disimpan. Pastikan akun Anda masih memiliki peran administrator."
          : "Tinjauan gagal disimpan. Coba lagi.",
      );
    }
  },

  async toggleUpvote(reportId: string): Promise<boolean> {
    const client = requireClient();
    const userId = client.auth.currentUser?.uid;

    if (!userId) {
      throw new Error("Masuk ke akun Anda terlebih dahulu untuk mendukung laporan.");
    }

    enforceRateLimit(`vote:${userId}`, RATE_LIMIT_POLICIES.reportUpvote);

    const reportRef = doc(client.db, "reports", reportId);
    const voteRef = doc(client.db, "reports", reportId, "votes", userId);
    const userVoteRef = doc(client.db, "userVotes", userId, "reports", reportId);

    try {
      return await runTransaction(client.db, async (transaction) => {
        const voteSnapshot = await transaction.get(voteRef);
        const alreadyVoted = voteSnapshot.exists();

        if (alreadyVoted) {
          transaction.delete(voteRef);
          transaction.delete(userVoteRef);
          transaction.update(reportRef, { upvoteCount: increment(-1) });
          return false;
        }

        transaction.set(voteRef, { uid: userId, createdAt: Timestamp.now() });
        transaction.set(userVoteRef, { reportId, createdAt: Timestamp.now() });
        transaction.update(reportRef, { upvoteCount: increment(1) });
        return true;
      });
    } catch (error) {
      throw new Error(
        error instanceof Error && error.message.includes("permission")
          ? "Dukungan belum dapat disimpan karena akses ditolak. Masuk ulang lalu coba lagi."
          : "Dukungan belum dapat disimpan. Coba lagi.",
      );
    }
  },

  async getVoteSummary(reportIds: string[]): Promise<{
    counts: Record<string, number>;
    voted: string[];
  }> {
    const counts: Record<string, number> = {};
    const voted: string[] = [];
    if (reportIds.length === 0) return { counts, voted };

    const client = createFirebaseClient();
    if (!client) return { counts, voted };

    const userId = client.auth.currentUser?.uid;

    await Promise.all(
      reportIds.map(async (reportId) => {
        const reportSnapshot = await getDoc(doc(client.db, "reports", reportId));
        if (reportSnapshot.exists()) {
          const value = reportSnapshot.data().upvoteCount;
          counts[reportId] = typeof value === "number" ? value : 0;
        }

        if (userId) {
          const voteSnapshot = await getDoc(
            doc(client.db, "userVotes", userId, "reports", reportId),
          );
          if (voteSnapshot.exists()) voted.push(reportId);
        }
      }),
    );

    return { counts, voted };
  },

  async deleteReport(reportId: string): Promise<boolean> {
    const client = requireClient();
    const uid = client.auth.currentUser?.uid;
    if (!uid) {
      throw new Error("Masuk ke akun Anda terlebih dahulu untuk menghapus laporan.");
    }

    enforceRateLimit(`admin:delete:${uid}`, RATE_LIMIT_POLICIES.reportDelete);

    try {
      const batch = writeBatch(client.db);
      batch.delete(doc(client.db, "reports", reportId));
      batch.delete(doc(client.db, "reportPrivate", reportId));
      await batch.commit();
      return true;
    } catch (error) {
      throw new Error(
        error instanceof Error && error.message.includes("permission")
          ? "Laporan belum dapat dihapus. Pastikan Anda pemilik laporan atau administrator."
          : "Laporan belum dapat dihapus. Coba lagi.",
      );
    }
  },

  toFeedItem(stored: StoredReport, currentUserId?: string): CitizenReport {
    const isOwn = Boolean(currentUserId && stored.isOwn);
    const rawAuthor = stored.author?.trim() || "Warga Anonim";
    const displayAuthor = stored.official
      ? stored.author || "Tim PRAJVALA"
      : rawAuthor === "Warga Anonim"
        ? rawAuthor
        : maskName(rawAuthor);

    return {
      id: stored.id,
      projectId: stored.projectId,
      author: displayAuthor,
      initials: initialsFor(displayAuthor),
      verified: stored.verified,
      suitability: stored.suitability,
      rating: stored.rating,
      comment: stored.comment,
      createdAt: stored.createdAt,
      upvotes: stored.upvotes,
      photoUrl: stored.photoUrl,
      regionId: stored.regionId,
      isUserSubmitted: isOwn && !stored.official,
      source: "firebase",
      official: stored.official,
      moderationStatus: stored.moderationStatus,
      moderationNote: stored.moderationNote,
      moderatedAt: stored.moderatedAt,
    };
  },
};

export interface DeviceActivity {
  reportCount: number;
  upvoteCount: number;
  reportsBySuitability: Record<Suitability, number>;
  latestReportAt: string | null;
  projectIds: string[];
}

function buildActivity(reports: StoredReport[], upvoteCount: number): DeviceActivity {
  const reportsBySuitability: Record<Suitability, number> = {
    "Sesuai Target": 0,
    Terlambat: 0,
    "Indikasi Kejanggalan": 0,
  };

  reports.forEach((report) => {
    if (report.suitability in reportsBySuitability) {
      reportsBySuitability[report.suitability] += 1;
    }
  });

  const latestReportAt = reports.reduce<string | null>((latest, report) => {
    if (!latest) return report.createdAt;
    return new Date(report.createdAt).getTime() > new Date(latest).getTime()
      ? report.createdAt
      : latest;
  }, null);

  return {
    reportCount: reports.length,
    upvoteCount,
    reportsBySuitability,
    latestReportAt,
    projectIds: Array.from(new Set(reports.map((report) => report.projectId))),
  };
}

export interface AccountSnapshot {
  reports: CitizenReport[];
  activity: DeviceActivity;
}

/**
 * Riwayat kontribusi akun, dibaca langsung dari Firestore.
 */
export async function getAccountData(
  user: Pick<UserProfile, "id" | "source">,
): Promise<AccountSnapshot> {
  const client = createFirebaseClient();
  let remoteReports: StoredReport[] = [];
  let remoteVotes = 0;

  if (client && user.source === "firebase") {
    const owned = await getDocs(
      query(
        collection(client.db, "reportPrivate"),
        where("authorId", "==", user.id),
      ),
    );

    const reportDocs = await Promise.all(
      owned.docs.map((item) => getDoc(doc(client.db, "reports", item.id))),
    );

    remoteReports = sortNewestFirst(
      reportDocs
        .filter((item) => item.exists())
        .map((item) => ({ ...mapReport(item.id, item.data()), isOwn: true })),
    );

    const votesSnapshot = await getDocs(
      collection(client.db, "userVotes", user.id, "reports"),
    );
    remoteVotes = votesSnapshot.size;
  }

  return {
    reports: remoteReports.map((stored) => prajvalaApi.toFeedItem(stored, user.id)),
    activity: buildActivity(remoteReports, remoteVotes),
  };
}
