"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogIn,
  MessageSquare,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  addComment,
  removeComment,
  setCommentReaction,
  setReportReaction,
  subscribeBaseline,
  subscribeCommentReactions,
  subscribeComments,
  subscribeReportReactions,
  type EngagementComment,
  type ReactionSummary,
  type ReactionValue,
} from "@/lib/engagement";
import {
  cn,
  formatDateShort,
  formatNumber,
  initialsFor,
  maskName,
} from "@/lib/utils";
import type { UserProfile } from "@/types";

interface ReportEngagementProps {
  reportId: string;
  baselineLikes: number;
  baselineDislikes?: number;
  variant?: "compact" | "board";
  className?: string;
}

const EMPTY_SUMMARY: ReactionSummary = {
  likes: 0,
  dislikes: 0,
  mine: null,
};

function ActionButton({
  active,
  tone,
  disabled,
  onClick,
  label,
  count,
  icon,
}: {
  active: boolean;
  tone: "like" | "dislike";
  disabled?: boolean;
  onClick: () => void;
  label: string;
  count: number;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={`${label} (${formatNumber(count)})`}
      className={cn(
        "inline-flex min-h-8 items-center gap-1 border-2 border-pixel-line px-2 py-1 text-[10px] font-semibold shadow-chip transition-colors disabled:cursor-wait disabled:opacity-70",
        active
          ? tone === "like"
            ? "bg-emerald-100 text-emerald-950"
            : "bg-rose-100 text-rose-950"
          : "bg-white text-pixel-line hover:bg-pixel-sun/70",
      )}
    >
      {icon}
      <span className="tabular font-mono">{formatNumber(count)}</span>
    </button>
  );
}

function CommentRow({
  reportId,
  comment,
  currentUser,
  onRequireAuth,
}: {
  reportId: string;
  comment: EngagementComment;
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
}) {
  const [summary, setSummary] = useState<ReactionSummary>(EMPTY_SUMMARY);
  const [pending, setPending] = useState<ReactionValue | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeCommentReactions(
      reportId,
      comment.id,
      currentUser?.id ?? null,
      setSummary,
    );
  }, [reportId, comment.id, currentUser?.id]);

  async function react(next: ReactionValue) {
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    setPending(next);
    setError(null);
    try {
      await setCommentReaction(
        reportId,
        comment.id,
        currentUser,
        summary.mine,
        next,
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Reaksi komentar belum tersimpan.",
      );
    } finally {
      setPending(null);
    }
  }

  async function handleDelete() {
    if (!currentUser) return;
    if (!window.confirm("Hapus komentar ini? Tindakan ini tidak dapat dibatalkan.")) {
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      await removeComment(reportId, comment.id);
    } catch {
      setError("Komentar belum dapat dihapus.");
      setDeleting(false);
    }
  }

  const canDelete =
    Boolean(currentUser) &&
    (Boolean(comment.isOwn) || currentUser?.role === "admin");
  const maskedName = maskName(comment.authorName);

  return (
    <li className="border-b-2 border-pixel-line/10 pb-2.5 last:border-b-0 last:pb-0">
      <div className="flex items-start gap-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center border-2 border-pixel-line bg-pixel-wood-cta font-pixel text-[7px] text-pixel-cream">
          {initialsFor(comment.authorName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-[10.5px] font-bold text-pixel-line">
              {maskedName}
            </span>
            <span className="text-[9px] text-pixel-ink/75">
              {comment.createdAt
                ? formatDateShort(comment.createdAt.toISOString())
                : "Baru saja"}
            </span>
            {canDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="ml-auto inline-flex items-center gap-0.5 text-[9px] font-semibold text-rose-800 hover:underline disabled:opacity-60"
                aria-label="Hapus komentar"
              >
                <Trash2 size={9} aria-hidden="true" />
                {deleting ? "Menghapus" : "Hapus"}
              </button>
            ) : null}
          </div>
          <p className="mt-0.5 whitespace-pre-line text-[10.5px] leading-relaxed text-pixel-ink/90">
            {comment.text}
          </p>
          <div className="mt-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => react("like")}
              disabled={pending !== null}
              aria-pressed={summary.mine === "like"}
              aria-label={`Suka komentar (${formatNumber(summary.likes)})`}
              className={cn(
                "inline-flex items-center gap-0.5 border border-pixel-line/30 px-1 py-0.5 text-[9px] font-semibold transition-colors disabled:opacity-60",
                summary.mine === "like"
                  ? "bg-emerald-100 text-emerald-950"
                  : "bg-white text-pixel-ink/75 hover:bg-pixel-sun/60",
              )}
            >
              <ThumbsUp size={8} aria-hidden="true" />
              {formatNumber(summary.likes)}
            </button>
            <button
              type="button"
              onClick={() => react("dislike")}
              disabled={pending !== null}
              aria-pressed={summary.mine === "dislike"}
              aria-label={`Tidak suka komentar (${formatNumber(summary.dislikes)})`}
              className={cn(
                "inline-flex items-center gap-0.5 border border-pixel-line/30 px-1 py-0.5 text-[9px] font-semibold transition-colors disabled:opacity-60",
                summary.mine === "dislike"
                  ? "bg-rose-100 text-rose-950"
                  : "bg-white text-pixel-ink/75 hover:bg-pixel-sun/60",
              )}
            >
              <ThumbsDown size={8} aria-hidden="true" />
              {formatNumber(summary.dislikes)}
            </button>
            {error ? (
              <span className="text-[9px] font-semibold text-rose-800">{error}</span>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

export function ReportEngagement({
  reportId,
  baselineLikes,
  baselineDislikes = 0,
  variant = "compact",
  className,
}: ReportEngagementProps) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [baseline, setBaseline] = useState({
    likes: baselineLikes,
    dislikes: baselineDislikes,
  });
  const [summary, setSummary] = useState<ReactionSummary>(EMPTY_SUMMARY);
  const [comments, setComments] = useState<EngagementComment[]>([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<ReactionValue | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loginHref = useMemo(
    () => `/masuk?redirect=${encodeURIComponent(pathname || "/")}`,
    [pathname],
  );

  function requireAuth() {
    router.push(loginHref);
  }

  useEffect(() => {
    return subscribeBaseline(
      reportId,
      { likes: baselineLikes, dislikes: baselineDislikes },
      setBaseline,
    );
  }, [reportId, baselineLikes, baselineDislikes]);

  useEffect(() => {
    return subscribeReportReactions(reportId, user?.id ?? null, setSummary);
  }, [reportId, user?.id]);

  useEffect(() => {
    return subscribeComments(reportId, user?.id ?? null, setComments);
  }, [reportId, user?.id]);

  async function react(next: ReactionValue) {
    if (!user) {
      requireAuth();
      return;
    }

    setPending(next);
    setNotice(null);
    try {
      await setReportReaction(reportId, user, summary.mine, next);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Reaksi belum tersimpan. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setPending(null);
    }
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      requireAuth();
      return;
    }

    const text = draft.trim();
    if (text.length < 2) {
      setNotice("Tulis komentar minimal 2 karakter.");
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      await addComment(reportId, user, text);
      setDraft("");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Komentar belum terkirim. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const likeCount = baseline.likes + summary.likes;
  const dislikeCount = baseline.dislikes + summary.dislikes;
  const isBoard = variant === "board";

  return (
    <div
      className={cn(
        "border-t-[3px] border-pixel-line/15 pt-2.5",
        isBoard && "mt-2.5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <ActionButton
          active={summary.mine === "like"}
          tone="like"
          disabled={pending !== null}
          onClick={() => react("like")}
          label="Suka laporan"
          count={likeCount}
          icon={<ThumbsUp size={11} aria-hidden="true" />}
        />
        <ActionButton
          active={summary.mine === "dislike"}
          tone="dislike"
          disabled={pending !== null}
          onClick={() => react("dislike")}
          label="Tidak suka laporan"
          count={dislikeCount}
          icon={<ThumbsDown size={11} aria-hidden="true" />}
        />
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className={cn(
            "inline-flex min-h-8 items-center gap-1 border-2 border-pixel-line px-2 py-1 text-[10px] font-semibold shadow-chip transition-colors",
            open
              ? "bg-pixel-line text-pixel-sun"
              : "bg-white text-pixel-line hover:bg-pixel-sun/70",
          )}
        >
          <MessageSquare size={11} aria-hidden="true" />
          <span className="tabular font-mono">{formatNumber(comments.length)}</span>
          <span className="hidden sm:inline">Komentar</span>
        </button>
      </div>

      {notice ? (
        <p className="mt-1.5 text-[9.5px] font-semibold leading-snug text-rose-800">
          {notice}
        </p>
      ) : null}

      {open ? (
        <div className="mt-2.5 border-2 border-pixel-line bg-pixel-panel/70 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-pixel text-[7px] uppercase leading-[1.7] text-pixel-line">
              Diskusi warga
            </p>
            <span className="text-[9px] text-pixel-ink/75">
              {formatNumber(comments.length)} komentar
            </span>
          </div>

          {comments.length > 0 ? (
            <ul className="mt-2 max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {comments.map((comment) => (
                <CommentRow
                  key={comment.id}
                  reportId={reportId}
                  comment={comment}
                  currentUser={user}
                  onRequireAuth={requireAuth}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-2 border-2 border-dashed border-pixel-line/30 bg-white px-2.5 py-3 text-center text-[10px] leading-relaxed text-pixel-ink/75">
              Belum ada komentar. Mulai diskusi yang sopan dan berdasarkan bukti.
            </p>
          )}

          {user ? (
            <form onSubmit={handleSubmit} className="mt-2.5 border-t-2 border-pixel-line/15 pt-2.5">
              <label htmlFor={`comment-${reportId}`} className="sr-only">
                Tulis komentar
              </label>
              <textarea
                id={`comment-${reportId}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={600}
                rows={2}
                placeholder="Tulis tanggapan atau pertanyaan Anda…"
                className="w-full resize-y border-2 border-pixel-line bg-white px-2 py-1.5 text-[10.5px] leading-relaxed text-pixel-ink outline-none focus:border-pixel-wood-cta"
              />
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-[9px] text-pixel-ink/75">
                  {draft.length}/600 · nama disamarkan
                </span>
                <button
                  type="submit"
                  disabled={submitting || draft.trim().length < 2}
                  className="inline-flex min-h-8 items-center gap-1 border-2 border-pixel-line bg-pixel-sun px-2 py-1 font-pixel text-[7px] uppercase text-pixel-line shadow-chip transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send size={10} aria-hidden="true" />
                  {submitting ? "Mengirim" : "Kirim"}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-2.5 border-t-2 border-pixel-line/15 pt-2.5">
              <Link
                href={loginHref}
                className="inline-flex min-h-8 items-center gap-1.5 border-2 border-pixel-line bg-white px-2 py-1 font-pixel text-[7px] uppercase text-pixel-line shadow-chip hover:bg-pixel-sun"
              >
                <LogIn size={10} aria-hidden="true" />
                Masuk untuk berkomentar
              </Link>
              <p className="mt-1.5 text-[9px] leading-snug text-pixel-ink/75">
                Hanya akun warga terdaftar yang dapat menulis komentar dan reaksi.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
