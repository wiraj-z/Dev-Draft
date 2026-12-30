"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFeedback } from "@/providers/FeedbackProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, Maximize2, Minimize2, PanelLeft, Upload } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { createPost, getPost, updatePost } from "@/lib/api/posts";
import type { PostCreateData } from "@/types/blog";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { ErrorState } from "@/components/ui/ErrorState";
import { getErrorMessage, ApiError } from "@/lib/utils/errors";
import { readingStats } from "@/lib/utils/reading";
import dynamic from "next/dynamic";
import { PostSidebar } from "./editor/PostSidebar";
import { draftKey, saveCopy, storageError } from "./editor/drafts";
import { useDraft } from "./editor/useDraft";
import { exportMarkdown, readMarkdown, frontMatter } from "./editor/files";

const MarkdownEditor = dynamic(
  () => import("./editor/MarkdownEditor").then((module) => module.MarkdownEditor),
  {
    loading: () => (
      <p role="status" className="flex-1 p-6 text-center text-muted">
        Loading editor…
      </p>
    ),
  },
);

type Session = { storageKey: string; userId: number; token: string; postId?: number };

export function EditorWorkspace({ postId, draftId }: { postId?: number; draftId?: string }) {
  const { user, token } = useAuth();
  if (!user || !token) return null;
  const storageKey = draftKey(user.id, postId, draftId);
  return (
    <LoadEditor
      key={storageKey}
      storageKey={storageKey}
      userId={user.id}
      token={token}
      postId={postId}
    />
  );
}

function LoadEditor(session: Session) {
  const { postId, userId } = session;
  const [baseline, setBaseline] = useState<PostCreateData | null>(
    postId === undefined ? { title: "", content: "" } : null,
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (postId === undefined) return;
    let cancelled = false;
    getPost(postId)
      .then((post) => {
        if (cancelled) return;
        if (post.author.id !== userId) setError("Only the author can edit this post.");
        else setBaseline({ title: post.title, content: post.content });
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Unable to load post."));
      });
    return () => {
      cancelled = true;
    };
  }, [postId, userId]);

  if (baseline) return <Studio {...session} baseline={baseline} />;
  return (
    <div className="m-auto space-y-5 p-6 text-center text-muted">
      {error ? <ErrorState message={error} /> : <p role="status">Loading post…</p>}
      <Link href="/blog" className="inline-block hover:text-foreground">
        ← Back to blog
      </Link>
    </div>
  );
}

function Studio({
  storageKey,
  userId,
  token,
  postId,
  baseline,
}: Session & { baseline: PostCreateData }) {
  const router = useRouter();
  const notify = useFeedback();
  const editing = postId !== undefined;
  const draft = useDraft(storageKey, baseline, editing);
  const { title, content, setContent, setTitle } = draft;
  const { words, minutes } = useMemo(() => readingStats(content), [content]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [focus, setFocus] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 64rem)").matches);
  const [sidebar, setSidebar] = useState(desktop);
  const closeSidebar = useCallback(() => setSidebar(false), []);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 64rem)");
    function onResize() {
      setDesktop(media.matches);
      if (!media.matches) setSidebar(false);
    }
    media.addEventListener("change", onResize);
    return () => media.removeEventListener("change", onResize);
  }, []);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const busy = saving || importing;
  const drawer = sidebar && !desktop && !focus;

  async function publish() {
    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }
    if (Array.from(title.trim()).length > 100) {
      setError("The title must be 100 characters or fewer.");
      return;
    }
    if (!draft.preparePublish()) return;
    setSaving(true);
    setError("");
    const data = { title: title.trim(), content };
    try {
      const post = editing ? await updatePost(postId, data, token) : await createPost(data, token);
      notify({ message: editing ? "Article updated." : "Article published." });
      draft.complete();
      router.replace(`/blog/${post.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Your session expired. Export your work or check the local save status before signing in again."
          : getErrorMessage(err, "Unable to publish post."),
      );
      setSaving(false);
    }
  }

  async function importFile(file?: File) {
    if (!file || busy || draft.pending) return;
    setError("");
    setImporting(true);
    try {
      const markdown = await readMarkdown(file);
      if (content && !window.confirm("Replace the current article body with this file?")) return;
      const metadata = frontMatter(markdown);
      if (
        metadata &&
        window.confirm(
          "Use “" +
            metadata.title +
            "” as the title and remove the front matter? Cancel to keep the complete file as Markdown.",
        )
      ) {
        setTitle(metadata.title);
        setContent(metadata.body);
      } else setContent(markdown);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to read that Markdown file."));
    } finally {
      setImporting(false);
    }
  }

  if (draft.pending && !draft.conflict) {
    return (
      <section className="m-auto max-w-md space-y-4 rounded-xl border border-border bg-surface p-6">
        <h1 className="text-xl font-semibold">Resume your local draft?</h1>
        <p className="wrap-anywhere text-muted">
          This browser has unpublished changes for “{baseline.title}”. Restoring them only changes
          the editor. The live article stays as it is until you update it.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => draft.recover(true)}>Restore draft</Button>
          <Button variant="secondary" onClick={() => draft.recover(false)}>
            Discard local draft
          </Button>
        </div>
        <Link className="block text-sm text-muted" href={`/blog/${postId}`}>
          Back to article
        </Link>
      </section>
    );
  }

  const focusLabel = focus ? "Exit focus mode" : "Focus mode";
  return (
    <div
      className="relative flex h-dvh min-h-0 flex-col bg-background"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDropCapture={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
        void importFile(e.dataTransfer.files[0]);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (focus) setFocus(false);
          else setSidebar(false);
        }
      }}
    >
      <h1 className="sr-only">{editing ? "Edit post" : "New post"}</h1>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-5">
        {!focus && (
          <>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Toggle posts"
              aria-expanded={sidebar}
              className="px-2"
              title="Toggle posts"
              onClick={() => setSidebar(!sidebar)}
            >
              <PanelLeft size={17} />
            </Button>
            <Link
              href="/"
              aria-label="DevDraft home"
              onNavigate={(e) => {
                if (!draft.allowLeave()) e.preventDefault();
              }}
              className="flex items-center gap-2 text-sm font-medium"
            >
              <span aria-hidden className="text-lg text-brand-500">
                ◈
              </span>
              <span className="hidden sm:inline">DevDraft</span>
            </Link>
            <span className="ml-2 hidden border-l border-border pl-4 text-sm text-muted sm:inline">
              {editing ? "Edit post" : "New post"}
            </span>
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          {!focus && (
            <>
              <input
                ref={picker}
                type="file"
                accept=".md"
                hidden
                onChange={(e) => {
                  void importFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                className="max-sm:px-2"
                title="Import Markdown"
                aria-label="Import Markdown"
                disabled={busy}
                onClick={() => picker.current?.click()}
              >
                <Upload size={16} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="max-sm:px-2"
                title="Export Markdown"
                aria-label="Export Markdown"
                onClick={() => exportMarkdown(title, content)}
              >
                <Download size={16} />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="max-sm:px-2"
            title={focusLabel}
            aria-label={focusLabel}
            onClick={() => setFocus(!focus)}
          >
            {focus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </Button>
          <Button
            size="sm"
            className="ml-1 max-sm:px-2 sm:ml-3"
            disabled={importing || draft.conflict}
            isLoading={saving}
            onClick={publish}
          >
            {editing ? "Update" : "Publish"}
          </Button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {drawer && (
          <button
            aria-label="Dismiss posts"
            tabIndex={-1}
            onClick={closeSidebar}
            className="absolute inset-0 z-10 bg-background/70"
          />
        )}
        <div
          hidden={focus || !sidebar}
          className="absolute inset-y-0 left-0 z-20 bg-background lg:static"
        >
          <PostSidebar userId={userId} postId={postId} close={closeSidebar} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col" inert={busy || drawer}>
          {draft.conflict && (
            <Alert className="m-3">
              This draft changed in another tab. Saving and publishing are paused.
              <div className="mt-2 flex flex-wrap gap-2">
                {!draft.pending && (
                  <Button
                    size="sm"
                    onClick={() => {
                      try {
                        const path = saveCopy(userId, { title, content });
                        draft.leaveCopy();
                        router.replace(path);
                      } catch (err) {
                        setError(storageError(err));
                      }
                    }}
                  >
                    Keep mine as a new draft
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => location.reload()}>
                  Reload latest
                </Button>
              </div>
            </Alert>
          )}
          {error && (
            <Alert variant="error" className="m-3">
              {error}
            </Alert>
          )}
          <div className="mx-auto w-full max-w-[51rem] px-6 py-4 sm:py-7">
            <textarea
              aria-label="Post title"
              rows={1}
              value={title}
              placeholder="Write your title…"
              onChange={(e) => setTitle(e.target.value)}
              className="block max-h-[18dvh] w-full resize-none bg-transparent text-3xl leading-tight font-bold tracking-tight wrap-anywhere outline-none placeholder:text-muted sm:text-4xl [field-sizing:content]"
            />
          </div>
          <MarkdownEditor content={content} onChange={setContent} />
          {(!focus || draft.status.includes("Export")) && (
            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/30 px-4 py-2 text-xs text-muted sm:px-6">
              <span role="status" className="flex items-center gap-1.5">
                {draft.dirty && <span className="text-brand-200">Unpublished ·</span>}
                {draft.status}
              </span>
              <span className="flex gap-3 tabular-nums">
                <span>{words} words</span>
                <span>{content.length} characters</span>
                <span>{minutes} min read</span>
              </span>
            </footer>
          )}
        </div>
      </div>
      {dragging && (
        <div className="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-xl border border-dashed border-brand-500 bg-background/95">
          Drop a .md file to import
        </div>
      )}
    </div>
  );
}
