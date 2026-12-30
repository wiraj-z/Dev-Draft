import { readingStats } from "@/lib/utils/reading";
import Link from "next/link";
import { Markdown } from "./markdown/Markdown";
import { Avatar } from "@/components/ui/Avatar";
import { formatDateTime } from "@/lib/utils/dates";
import type { Post } from "@/types/blog";

type PostContentProps = {
  post: Post;
};

export function PostContent({ post }: PostContentProps) {
  return (
    <article className="contents wrap-anywhere lg:block">
      <header className="mx-auto w-full max-w-3xl border-b border-border pb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-200 mb-4">
          Article
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl leading-tight">
          {post.title}
        </h1>

        <div className="mt-8 flex items-center gap-4">
          <Avatar imagePath={post.author.image_path} username={post.author.username} size="md" />
          <div>
            <Link
              href={`/users/${post.author.id}/posts`}
              className="font-medium text-foreground transition-colors hover:text-brand-200"
            >
              {post.author.username}
            </Link>
            <p className="text-sm text-muted mt-0.5">
              <time dateTime={post.date_posted}>{formatDateTime(post.date_posted)}</time> ·{" "}
              <span className="whitespace-nowrap">
                {readingStats(post.content).minutes} min read
              </span>
            </p>
          </div>
        </div>
      </header>

      <div className="order-2 mx-auto w-full max-w-3xl lg:mt-10" id="article-body">
        <Markdown content={post.content} />
      </div>
    </article>
  );
}
