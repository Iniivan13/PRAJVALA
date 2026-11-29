import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type Unsubscribe,
} from "firebase/firestore";
import type { UserProfile } from "@/types";
import { maskName } from "@/lib/utils";
import { createFirebaseClient } from "@/utils/firebase/client";

export type ReactionValue = "like" | "dislike";

export interface ReactionSummary {
  likes: number;
  dislikes: number;
  mine: ReactionValue | null;
}

export interface EngagementComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Date | null;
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

function mapComment(id: string, data: DocumentData): EngagementComment {
  return {
    id,
    authorId: typeof data.authorId === "string" ? data.authorId : "",
    authorName: typeof data.authorName === "string" ? data.authorName : "Warga",
    text: typeof data.text === "string" ? data.text : "",
    createdAt: toDate(data.createdAt),
  };
}

function subscribeReactionCollection(
  target: CollectionReference,
  uid: string | null,
  onChange: (summary: ReactionSummary) => void,
): Unsubscribe {
  return onSnapshot(
    target,
    (snapshot) => {
      let likes = 0;
      let dislikes = 0;
      let mine: ReactionValue | null = null;

      snapshot.forEach((item) => {
        const value = item.data().value;
        if (!isReactionValue(value)) return;
        if (value === "like") likes += 1;
        else dislikes += 1;
        if (uid && item.id === uid) mine = value;
      });

      onChange({ likes, dislikes, mine });
    },
    () => onChange({ likes: 0, dislikes: 0, mine: null }),
  );
}

/**
 * Statistik dasar laporan statis. Angka dukungan lama tetap dipertahankan
 * sebagai baseline, sementara reaksi baru disimpan per pengguna agar tidak
 * ada penghitung yang bisa dimanipulasi dari klien.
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

  return subscribeReactionCollection(
    collection(client.db, "reports", reportId, "reactions"),
    uid,
    onChange,
  );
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

  return subscribeReactionCollection(
    collection(client.db, "reports", reportId, "comments", commentId, "reactions"),
    uid,
    onChange,
  );
}

export function subscribeComments(
  reportId: string,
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
    (snapshot) => {
      onChange(snapshot.docs.map((item) => mapComment(item.id, item.data())));
    },
    () => onChange([]),
  );
}

function reactionRef(
  target: "report" | "comment",
  reportId: string,
  uid: string,
  commentId?: string,
): DocumentReference {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  if (target === "comment") {
    if (!commentId) throw new Error("Komentar tidak ditemukan.");
    return doc(
      client.db,
      "reports",
      reportId,
      "comments",
      commentId,
      "reactions",
      uid,
    );
  }

  return doc(client.db, "reports", reportId, "reactions", uid);
}

async function toggleReaction(
  ref: DocumentReference,
  current: ReactionValue | null,
  next: ReactionValue,
): Promise<void> {
  if (current === next) {
    await deleteDoc(ref);
    return;
  }

  await setDoc(ref, {
    value: next,
    updatedAt: serverTimestamp(),
  });
}

export async function setReportReaction(
  reportId: string,
  user: UserProfile,
  current: ReactionValue | null,
  next: ReactionValue,
): Promise<void> {
  await toggleReaction(
    reactionRef("report", reportId, user.id),
    current,
    next,
  );
}

export async function setCommentReaction(
  reportId: string,
  commentId: string,
  user: UserProfile,
  current: ReactionValue | null,
  next: ReactionValue,
): Promise<void> {
  await toggleReaction(
    reactionRef("comment", reportId, user.id, commentId),
    current,
    next,
  );
}

export async function addComment(
  reportId: string,
  user: UserProfile,
  text: string,
): Promise<void> {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  await addDoc(collection(client.db, "reports", reportId, "comments"), {
    authorId: user.id,
    authorName: maskName(user.name),
    text: text.trim(),
    createdAt: serverTimestamp(),
  });
}

export async function removeComment(
  reportId: string,
  commentId: string,
): Promise<void> {
  const client = createFirebaseClient();
  if (!client) throw new Error("Firebase belum dikonfigurasi.");

  await deleteDoc(
    doc(client.db, "reports", reportId, "comments", commentId),
  );
}
