import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { formatDate } from "@/lib/utils/dates";
import { excerpt } from "@/lib/utils/excerpt";
import { readingStats } from "@/lib/utils/reading";
import { cn } from "@/lib/utils/cn";
import type { Post } from "@/types/blog";

export function BlogCard({
  post,
  featured = false,
  minutes = readingStats(post.content).minutes,
}: {
  post: Post;
  featured?: boolean;
  minutes?: number;
}) {
  const summary = excerpt(post.content, featured ? 220 : 160);
  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface/40 p-5 transition-colors hover:border-brand-500/50 hover:bg-surface sm:p-6",
        featured && "bg-surface sm:p-8",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
        {featured ? (
          <span className="flex items-center gap-2 font-mono text-brand-200">
            <span className="size-1.5 rounded-full bg-brand-500" />
            Latest article
          </span>
        ) : (
          <time dateTime={post.date_posted}>{formatDate(post.date_posted)}</time>
        )}
        <span>{minutes} min read</span>
      </div>
      <h2
        className={cn(
          "mt-5 font-semibold leading-snug tracking-tight wrap-anywhere group-hover:text-brand-100",
          featured ? "text-2xl sm:text-3xl" : "text-xl",
        )}
      >
        <Link className="after:absolute after:inset-0 after:rounded-2xl" href={`/blog/${post.id}`}>
          {post.title}
        </Link>
      </h2>
      {summary && (
        <p
          className={cn(
            "mt-2 text-sm leading-6 wrap-anywhere text-muted",
            featured ? "line-clamp-4" : "line-clamp-3",
          )}
        >
          {summary}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <Link
          href={`/users/${post.author.id}/posts`}
          className="relative flex min-w-0 items-center gap-2.5 text-sm font-medium hover:text-brand-200"
        >
          <Avatar
            imagePath={post.author.image_path}
            username={post.author.username}
            size="sm"
            className="shrink-0"
          />
          <span className="truncate">{post.author.username}</span>
        </Link>
        <ArrowUpRight
          className="shrink-0 text-muted transition-transform group-hover:text-brand-200 motion-safe:group-hover:translate-x-0.5"
          size={18}
        />
      </div>
    </article>
  );
}

export function articleItem(post: Post) {
  const { minutes } = readingStats(post.content);
  return {
    id: post.id,
    title: post.title,
    content: post.content,
    author: post.author.username,
    date: post.date_posted,
    minutes,
    card: <BlogCard post={post} minutes={minutes} />,
  };
}
