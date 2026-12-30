import { memo, useEffect, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { getUserPosts } from "@/lib/api/posts";
import { formatDate } from "@/lib/utils/dates";
import type { Post } from "@/types/blog";

export const PostSidebar = memo(function PostSidebar({
  userId,
  postId,
  close,
}: {
  userId: number;
  postId?: number;
  close: () => void;
}) {
  const [posts, setPosts] = useState<Post[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    getUserPosts(userId)
      .then((list) => {
        if (!cancelled) setPosts(list);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const search = query.trim().toLowerCase();
  const visible = posts?.filter(
    (post) =>
      post.title.toLowerCase().includes(search) ||
      (filter === "all" && post.content.toLowerCase().includes(search)),
  );

  return (
    <aside
      aria-label="My posts"
      className="flex h-full w-60 flex-col border-r border-border bg-surface/40"
    >
      <div className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">My posts</h2>
          <button
            aria-label="Close posts"
            className="p-1 text-muted hover:text-foreground"
            onClick={close}
          >
            <X size={16} />
          </button>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2 text-muted focus-within:border-brand-500">
          <Search size={15} />
          <input
            type="search"
            aria-label="Search posts"
            placeholder="Search posts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 text-sm text-foreground outline-none placeholder:text-muted"
          />
        </label>
        <select
          aria-label="Search in"
          className="mt-3 max-w-full bg-surface text-xs text-muted"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">Title and content</option>
          <option value="title">Title only</option>
        </select>
      </div>
      <div className="flex-1 overflow-y-auto px-2 text-sm">
        {visible?.length ? (
          <ul className="space-y-1">
            {visible.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/blog/${post.id}`}
                  target="_blank"
                  rel="noopener"
                  aria-current={post.id === postId || undefined}
                  className="block rounded-lg p-3 transition-colors hover:bg-surface-hover aria-[current]:bg-surface-hover"
                >
                  <div className="truncate font-medium">{post.title}</div>
                  <div className="mt-1 text-xs text-muted">{formatDate(post.date_posted)}</div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="p-3 text-muted">
            {failed
              ? "Couldn’t load posts."
              : !posts
                ? "Loading posts…"
                : posts.length
                  ? "No matching posts."
                  : "Your published posts will appear here."}
          </p>
        )}
      </div>
      <Link href="/dashboard" target="_blank" rel="noopener" className="border-t border-border p-4 text-sm text-muted hover:text-foreground">
        Dashboard &amp; local drafts ↗
      </Link>
    </aside>
  );
});
