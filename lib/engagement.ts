import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type Unsubscribe,
} from "firebase/firestore";
import type { UserProfile } from "@/types";
import { maskName } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { createFirebaseClient } from "@/utils/firebase/client";

export type ReactionValue = "like" | "dislike";

function enforceRateLimit(
  key: string,
  action: string,
  limit: number,
  windowMs: number,
): void {
  const message = checkRateLimit(key, {
    action,
    rule: { limit, windowMs },
  });
  if (message) throw new Error(message);
}

export interface ReactionSummary {
  likes: number;
  dislikes: number;
  mine: ReactionValue | null;
}

export interface EngagementComment {
  id: string;
  authorName: string;
  text: string;
  createdAt: Date | null;
  /** Diisi hanya jika komentar milik penonton; tidak pernah memuat UID publik. */
  isOwn?: boolean;
}

export interface EngagementBaseline {
  likes: number;
  dislikes: number;
}

export function isReactionValue(value: unknown): value is ReactionValue {
  return value === "like" || value === "dislike";
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function mapComment(id: string, data: DocumentData, isOwn = false): EngagementComment {
  const rawAuthor = typeof data.authorName === "string" ? data.authorName : "Warga";
  return {
    id,
    // Nama disamarkan di batas baca agar dokumen lama yang masih memuat nama
    // lengkap tidak bocor lewat komponen mana pun.
    authorName: maskName(rawAuthor),
    text: typeof data.text === "string" ? data.text : "",
    createdAt: toDate(data.createdAt),
    isOwn,
  };
}

function subscribeReactionTarget(
  statsRef: DocumentReference,
  ownReactionRef: DocumentReference | null,
  onChange: (summary: ReactionSummary) => void,
): Unsubscribe {
  let likes = 0;
  let dislikes = 0;
  let mine: ReactionValue | null = null;

  const emit = () => onChange({ likes, dislikes, mine });

  const unsubscribeStats = onSnapshot(
    statsRef,
    (snapshot) => {
      const data = snapshot.data();
      likes = typeof data?.likes === "number" ? data.likes : 0;
      dislikes = typeof data?.dislikes === "number" ? data.dislikes : 0;
      emit();
    },
    () => {
      likes = 0;
      dislikes = 0;
      emit();
    },
  );

  const unsubscribeOwn = ownReactionRef
    ? onSnapshot(
        ownReactionRef,
        (snapshot) => {
          const value = snapshot.data()?.value;
          mine = isReactionValue(value) ? value : null;
          emit();
        },
        () => {
          mine = null;
          emit();
        },
      )
    : () => undefined;

  return () => {
    unsubscribeStats();
    unsubscribeOwn();
  };
}

/**
 * Statistik dasar laporan statis. Angka dukungan lama tetap dipertahankan
 * sebagai baseline, sementara reaksi baru dihitung dari dokumen agregat
 * publik agar reaksi per warga tidak membocorkan UID.
 */
export function subscribeBaseline(
  reportId: string,
  fallback: EngagementBaseline,
  onChange: (baseline: EngagementBaseline) => void,
): Unsubscribe {
  const client = createFirebaseClient();
  if (!client) {
    onChange(fallback);
    return () => undefined;
  }

  return onSnapshot(
    doc(client.db, "reportStats", reportId),
    (snapshot) => {
      const data = snapshot.data();
      onChange({
        likes:
          typeof data?.baseline_likes === "number"
            ? data.baseline_likes
            : fallback.likes,
        dislikes:
          typeof data?.baseline_dislikes === "number"
            ? data.baseline_dislikes
            : fallback.dislikes,
      });
    },
    () => onChange(fallback),
  );
}

export function subscribeReportReactions(
  reportId: string,
  uid: string | null,
  onChange: (summary: ReactionSummary) => void,
): Unsubscribe {
  const client = createFirebaseClient();
  if (!client) {
    onChange({ likes: 0, dislikes: 0, mine: null });
    return () => undefined;
  }

  const statsRef = doc(
    client.db,
    "reports",
    reportId,
    "reactionStats",
    "summary",
  );
  const ownReactionRef = uid
    ? doc(client.db, "reports", reportId, "reactions", uid)
    : null;

  return subscribeReactionTarget(statsRef, ownReactionRef, onChange);
}

export function subscribeCommentReactions(
  reportId: string,
  commentId: string,
  uid: string | null,
  onChange: (summary: ReactionSummary) => void,
): Unsubscribe {
  const client = createFirebaseClient();
  if (!client) {
    onChange({ likes: 0, dislikes: 0, mine: null });
    return () => undefined;
  }

  const statsRef = doc(
    client.db,
    "reports",
    reportId,
    "comments",
    commentId,
    "reactionStats",
    "summary",
  );
  const ownReactionRef = uid
    ? doc(
        client.db,
        "reports",
        reportId,
        "comments",
        commentId,
        "reactions",
        uid,
      )
    : null;

  return subscribeReactionTarget(statsRef, ownReactionRef, onChange);
}

export function subscribeComments(
  reportId: string,
  viewerId: string | null,
  onChange: (comments: EngagementComment[]) => void,
): Unsubscribe {
  const client = createFirebaseClient();
  if (!client) {
    onChange([]);
    return () => undefined;
  }

  const commentsQuery = query(
    collection(client.db, "reports", reportId, "comments"),
    orderBy("createdAt", "asc"),
  );

  return onSnapshot(
    commentsQuery,
    async (snapshot) => {
      let owned = new Set<string>();
      if (viewerId) {
        try {
          const privateComments = await getDocs(
            query(
              collection(client.db, "commentPrivate"),
              where("authorId", "==", viewerId),
              where("reportId", "==", reportId),
            ),
          );
          owned = new Set(privateComments.docs.map((item) => item.id));
        } catch {
          owned = new Set();
        }
      }
      onChange(
        snapshot.docs.map((item) =>
          mapComment(item.id, item.data(), owned.has(item.id)),
        ),
      );
    },
    () => onChange([]),
  );
}

function reactionRefs(
  target: "report" | "comment",
  reportId: string,
  uid: string,
  commentId?: string,
): { ownReactionRef: DocumentReference; statsRef: DocumentReference } {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  if (target === "comment") {
    if (!commentId) throw new Error("Komentar tidak ditemukan.");
    return {
      ownReactionRef: doc(
        client.db,
        "reports",
        reportId,
        "comments",
        commentId,
        "reactions",
        uid,
      ),
      statsRef: doc(
        client.db,
        "reports",
        reportId,
        "comments",
        commentId,
        "reactionStats",
        "summary",
      ),
    };
  }

  return {
    ownReactionRef: doc(client.db, "reports", reportId, "reactions", uid),
    statsRef: doc(client.db, "reports", reportId, "reactionStats", "summary"),
  };
}

/**
 * Satu reaksi per warga disimpan di dokumen privat miliknya. Penghitung
 * publik hanya berisi angka agregat, sehingga UID tidak pernah terekspos.
 */
async function toggleReaction(
  ownReactionRef: DocumentReference,
  statsRef: DocumentReference,
  next: ReactionValue,
): Promise<void> {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  await runTransaction(client.db, async (transaction) => {
    const [reactionSnapshot, statsSnapshot] = await Promise.all([
      transaction.get(ownReactionRef),
      transaction.get(statsRef),
    ]);

    const previous = isReactionValue(reactionSnapshot.data()?.value)
      ? (reactionSnapshot.data()?.value as ReactionValue)
      : null;
    const stats = statsSnapshot.data();
    let likes = typeof stats?.likes === "number" ? stats.likes : 0;
    let dislikes = typeof stats?.dislikes === "number" ? stats.dislikes : 0;

    if (previous === "like") likes = Math.max(0, likes - 1);
    if (previous === "dislike") dislikes = Math.max(0, dislikes - 1);

    if (previous === next) {
      transaction.delete(ownReactionRef);
    } else {
      if (next === "like") likes += 1;
      else dislikes += 1;
      transaction.set(ownReactionRef, {
        value: next,
        updatedAt: serverTimestamp(),
      });
    }

    transaction.set(statsRef, {
      likes,
      dislikes,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function setReportReaction(
  reportId: string,
  user: UserProfile,
  _current: ReactionValue | null,
  next: ReactionValue,
): Promise<void> {
  enforceRateLimit(`reaction:${user.id}`, "memberi reaksi", 20, 60 * 1000);
  const { ownReactionRef, statsRef } = reactionRefs(
    "report",
    reportId,
    user.id,
  );
  await toggleReaction(ownReactionRef, statsRef, next);
}

export async function setCommentReaction(
  reportId: string,
  commentId: string,
  user: UserProfile,
  _current: ReactionValue | null,
  next: ReactionValue,
): Promise<void> {
  enforceRateLimit(`reaction:${user.id}`, "memberi reaksi", 20, 60 * 1000);
  const { ownReactionRef, statsRef } = reactionRefs(
    "comment",
    reportId,
    user.id,
    commentId,
  );
  await toggleReaction(ownReactionRef, statsRef, next);
}

export async function addComment(
  reportId: string,
  user: UserProfile,
  text: string,
): Promise<void> {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  enforceRateLimit(`comment:${user.id}`, "mengirim komentar", 3, 2 * 60 * 1000);

  const commentRef = doc(
    collection(client.db, "reports", reportId, "comments"),
  );
  const batch = writeBatch(client.db);
  batch.set(commentRef, {
    authorName: maskName(user.name),
    text: text.trim(),
    createdAt: serverTimestamp(),
  });
  batch.set(doc(client.db, "commentPrivate", commentRef.id), {
    authorId: user.id,
    reportId,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function removeComment(
  reportId: string,
  commentId: string,
): Promise<void> {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  const batch = writeBatch(client.db);
  batch.delete(doc(client.db, "reports", reportId, "comments", commentId));
  batch.delete(doc(client.db, "commentPrivate", commentId));
  await batch.commit();
}
