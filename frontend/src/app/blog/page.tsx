import Link from "next/link";
import { Discovery } from "@/components/blog/Discovery";
import { BlogCard } from "@/components/blog/BlogCard";
import { readingStats } from "@/lib/utils/reading";
import { Pagination } from "@/components/blog/Pagination";
import { PageContainer } from "@/components/layout/PageContainer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { paginationConfig } from "@/config/pagination";
import { createPageMetadata } from "@/config/seo";
import { getPosts } from "@/lib/api/posts";
import { ApiError } from "@/lib/utils/errors";
import type { PaginatedPosts } from "@/types/blog";

export const metadata = createPageMetadata({
  title: "Blog",
  description: "Browse all blog posts.",
  path: "/blog",
});

type BlogPageProps = {
  searchParams: Promise<{
    skip?: string;
    limit?: string;
  }>;
};

async function loadBlogPosts(
  skip: number,
  limit: number,
): Promise<{ data: PaginatedPosts | null; error: string | null }> {
  try {
    const data = await getPosts({ skip, limit });
    return { data, error: null };
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Unable to load blog posts.";
    return { data: null, error: message };
  }
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams;
  const skip = Number(params.skip ?? 0);
  const limit = Number(params.limit ?? paginationConfig.defaultPageSize);

  if (
    !Number.isSafeInteger(skip) ||
    skip < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > paginationConfig.maxPageSize
  ) {
    return (
      <PageContainer>
        <ErrorState message="Invalid pagination parameters." />
      </PageContainer>
    );
  }

  const { data, error } = await loadBlogPosts(skip, limit);

  if (error || !data) {
    return (
      <PageContainer>
        <ErrorState retry message={error ?? "Unable to load blog posts."} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <header className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Blog</h1>
        <p className="mt-2 text-muted">Explore published articles from the DevDraft community.</p>
      </header>
      {data.posts.length ? (
        <>
          <Discovery
            key={data.skip + "-" + data.limit}
            total={data.total}
            items={data.posts.map((post) => {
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
            })}
          />
          <Pagination
            skip={data.skip}
            limit={data.limit}
            total={data.total}
            hasMore={data.has_more}
          />
        </>
      ) : (
        <EmptyState
          title="No articles here"
          description={skip ? "This page has no results." : "Be the first to publish on DevDraft."}
          action={
            <Link className="text-brand-200" href={skip ? "/blog" : "/post-create/create"}>
              {skip ? "Back to the first page" : "Write an article"}
            </Link>
          }
        />
      )}
    </PageContainer>
  );
}
