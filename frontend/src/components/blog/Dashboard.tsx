"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useFeedback } from "@/providers/FeedbackProvider";
import { getUserPosts, deletePost } from "@/lib/api/posts";
import { readingStats } from "@/lib/utils/reading";
import { formatDate } from "@/lib/utils/dates";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { exportMarkdown } from "./editor/files";
import { DraftBackup } from "./editor/DraftBackup";
import { listDrafts, newDraftPath, readDraft, writeDraft } from "./editor/drafts";
import type { Post } from "@/types/blog";

export function Dashboard({ draftsOnly }: { draftsOnly: boolean }) {
  const { user, token } = useAuth();
  if (!user || !token) return null;
  return (
    <Workspace
      key={user.id + String(draftsOnly)}
      userId={user.id}
      token={token}
      draftsOnly={draftsOnly}
    />
  );
}

type Entry = {
  key: string;
  title: string;
  content: string;
  date?: string;
  href: string;
  published?: Post;
  editing?: number;
};

function Workspace({
  userId,
  token,
  draftsOnly,
}: {
  userId: number;
  token: string;
  draftsOnly: boolean;
}) {
  const router = useRouter();
  const notify = useFeedback();
  const [posts, setPosts] = useState<Post[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [local, setLocal] = useState(() => listDrafts(userId));
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("Newest");
  const [view, setView] = useState(draftsOnly ? "Local drafts" : "All");
  const [removing, setRemoving] = useState<Entry>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    getUserPosts(userId)
      .then((result) => {
        if (!cancelled) setPosts(result.filter((post) => post.author.id === userId));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  useEffect(() => {
    function refresh() {
      setLocal(listDrafts(userId));
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [userId]);

  const entries = useMemo(() => {
    const published = (posts ?? []).map((p) => ({
      key: "post-" + p.id,
      title: p.title,
      content: p.content,
      date: p.date_posted,
      href: "/blog/" + p.id,
      published: p,
    }));
    const drafts = local.drafts.map((d) => ({ ...d, date: d.savedAt, editing: d.postId }));
    const items: Entry[] = [...published, ...drafts];
    return items.map((item) => ({ ...item, ...readingStats(item.content) }));
  }, [posts, local]);

  const publishedWords =
    posts && entries.reduce((sum, item) => sum + (item.published ? item.words : 0), 0);
  const search = query.toLowerCase().trim();
  const visible = entries
    .filter(
      (item) =>
        (view === "All" || (view === "Published") === Boolean(item.published)) &&
        (!search ||
          item.title.toLowerCase().includes(search) ||
          item.content.toLowerCase().includes(search)),
    )
    .sort((a, b) => {
      if (order === "Title") return a.title.localeCompare(b.title);
      const difference = Date.parse(a.date ?? "1970-01-01") - Date.parse(b.date ?? "1970-01-01");
      return order === "Newest" ? -difference : difference;
    });

  async function remove() {
    if (!removing || busy) return;
    setBusy(true);
    try {
      const post = removing.published;
      if (post) {
        if (post.author.id !== userId) return;
        await deletePost(post.id, token);
        setPosts((list) => list?.filter((p) => p.id !== post.id));
      } else {
        const { draft, snapshot } = readDraft(removing.key);
        if (
          !draft ||
          !snapshot ||
          draft.savedAt !== removing.date ||
          draft.title !== removing.title ||
          draft.content !== removing.content ||
          writeDraft(removing.key, snapshot, null).conflict
        ) {
          setLocal(listDrafts(userId));
          notify({
            message: "This draft changed. Check the latest copy before deleting it.",
            error: true,
          });
          return;
        }
        setLocal(listDrafts(userId));
      }
      notify({ message: post ? "Article deleted." : "Local draft deleted." });
    } catch {
      notify({ message: "Couldn’t delete this item. Try again.", error: true });
    } finally {
      setBusy(false);
      setRemoving(undefined);
    }
  }

  const loading = !posts && !failed && view !== "Local drafts";
  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My workspace</h1>
        <Button onClick={() => router.push(newDraftPath())}>
          <Plus size={16} />
          New article
        </Button>
      </header>
      <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-surface/50 py-5">
        {[
          ["Published", posts?.length],
          ["Local drafts", local.drafts.length],
          ["Published words", publishedWords?.toLocaleString()],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 px-2.5 sm:px-6">
            <dt className="min-h-8 text-xs text-muted sm:min-h-0 sm:text-sm">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums wrap-anywhere sm:text-2xl">
              {value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>
      <div>
        <div className="flex gap-5 border-b border-border text-sm font-medium">
          {["All", "Published", "Local drafts"].map((option) => (
            <button
              key={option}
              aria-pressed={view === option}
              className="border-b-2 border-transparent pb-3 text-muted hover:text-foreground aria-pressed:border-brand-500 aria-pressed:text-foreground"
              onClick={() => setView(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">Drafts are saved only in this browser.</p>
        {view === "Local drafts" && (
          <DraftBackup
            userId={userId}
            count={local.drafts.length}
            refresh={() => setLocal(listDrafts(userId))}
          />
        )}
        <div className="my-5 flex gap-3 text-sm">
          <input
            aria-label="Search your articles"
            type="search"
            placeholder="Search title or content"
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2.5 placeholder:text-muted"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="rounded-lg border border-border bg-surface px-3"
            aria-label="Sort articles"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          >
            {["Newest", "Oldest", "Title"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        {local.failed && (
          <Alert variant="error">
            Some local drafts couldn’t be read. Check your browser storage settings.
          </Alert>
        )}
        {failed && (
          <Alert variant="error">
            Couldn’t load published articles.{" "}
            <button className="underline" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </Alert>
        )}
        {loading && (
          <div role="status" className="divide-y divide-border motion-safe:animate-pulse">
            <span className="sr-only">Loading published articles…</span>
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex h-[89px] items-center justify-between gap-6">
                <div className="w-3/5 space-y-3">
                  <div className="h-4 rounded bg-surface-hover" />
                  <div className="h-3 w-2/3 rounded bg-surface-hover" />
                </div>
                <div className="h-8 w-20 rounded bg-surface-hover" />
              </div>
            ))}
          </div>
        )}
        {visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((item) => {
              const title = item.title.trim() || "Untitled draft";
              const orphan = item.editing && posts && !posts.some((p) => p.id === item.editing);
              const href = item.published ? "/post-create/edit/" + item.published.id : item.href;
              return (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 py-5"
                >
                  <div className="min-w-0 flex-1 basis-56">
                    <h2 className="font-semibold wrap-anywhere">
                      {orphan ? (
                        title
                      ) : (
                        <Link className="hover:text-brand-200" href={item.href}>
                          {title}
                        </Link>
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      <span className={item.published ? "" : "text-brand-200"}>
                        {item.published ? "Published" : item.editing ? "Local edit" : "Local draft"}
                      </span>
                      {item.date && " · " + formatDate(item.date)} · {item.minutes} min read
                    </p>
                    {orphan && (
                      <p className="text-sm text-muted">
                        Original post unavailable. Export the draft to keep a copy.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-muted">
                    {!orphan && (
                      <Link
                        href={href}
                        className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface"
                      >
                        {item.published ? "Edit" : "Resume"}
                      </Link>
                    )}
                    <button
                      title="Export Markdown"
                      aria-label={"Export " + title}
                      className="rounded-lg p-2 hover:bg-surface-hover hover:text-foreground"
                      onClick={() => exportMarkdown(title, item.content)}
                    >
                      <Download size={16} />
                    </button>
                    <button
                      title="Delete"
                      aria-label={"Delete " + title}
                      className="rounded-lg p-2 hover:bg-surface-hover hover:text-red-400"
                      onClick={() => setRemoving(item)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          !loading &&
          !failed && (
            <EmptyState
              title={search ? "No matches" : "Nothing here yet"}
              description={
                search
                  ? "Try another word or clear the search."
                  : "Start an article to save your work here."
              }
              action={
                search ? (
                  <Button variant="secondary" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : undefined
              }
            />
          )
        )}
      </div>
      <ConfirmDialog
        isOpen={!!removing}
        title={removing?.published ? "Delete published article?" : "Delete local draft?"}
        message={`“${removing?.title.trim() || "Untitled draft"}” will be permanently removed ${removing?.published ? "from the blog" : "from this browser"}.`}
        confirmLabel="Delete"
        isLoading={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(undefined)}
      />
    </div>
  );
}
