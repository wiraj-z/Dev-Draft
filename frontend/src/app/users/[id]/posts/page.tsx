import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articleItem } from "@/components/blog/BlogCard";
import { Discovery } from "@/components/blog/Discovery";
import { ProfileActions } from "@/components/blog/ProfileActions";
import { readingStats } from "@/lib/utils/reading";
import { PageContainer } from "@/components/layout/PageContainer";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { createPageMetadata } from "@/config/seo";
import { getUserPosts } from "@/lib/api/posts";
import { getUser } from "@/lib/api/users";
import { ApiError } from "@/lib/utils/errors";
import type { Post } from "@/types/blog";
import type { UserPublic } from "@/types/user";

type UserPostsPageProps = {
  params: Promise<{ id: string }>;
};

const loadUserPosts = cache(async function loadUserPosts(userId: number): Promise<{
  user: UserPublic | null;
  posts: Post[] | null;
  error: string | null;
  notFound: boolean;
}> {
  try {
    const [user, posts] = await Promise.all([getUser(userId), getUserPosts(userId)]);
    return { user, posts, error: null, notFound: false };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { user: null, posts: null, error: null, notFound: true };
    }

    const message = error instanceof ApiError ? error.message : "Unable to load user posts.";
    return { user: null, posts: null, error: message, notFound: false };
  }
});

export async function generateMetadata({ params }: UserPostsPageProps) {
  const { id } = await params;
  const userId = Number(id);

  if (Number.isNaN(userId)) {
    return { title: "User not found" };
  }

  const { user } = await loadUserPosts(userId);

  if (!user) {
    return { title: "User not found" };
  }

  return createPageMetadata({
    title: `${user.username}'s posts`,
    path: `/users/${userId}/posts`,
  });
}

export default async function UserPostsPage({ params }: UserPostsPageProps) {
  const { id } = await params;
  const userId = Number(id);

  if (Number.isNaN(userId)) {
    notFound();
  }

  const { user, posts, error, notFound: isNotFound } = await loadUserPosts(userId);

  if (isNotFound) {
    notFound();
  }

  if (error || !user || !posts) {
    return (
      <PageContainer>
        <ErrorState retry message={error ?? "Unable to load user posts."} />
      </PageContainer>
    );
  }

  const words = posts.reduce((sum, post) => sum + readingStats(post.content).words, 0);
  return (
    <PageContainer>
      <header className="mb-8 flex flex-wrap items-center gap-5 border-b border-border pb-8">
        <Avatar imagePath={user.image_path} username={user.username} size="lg" />
        <div>
          <h1 className="wrap-anywhere text-3xl font-bold tracking-tight text-foreground">
            {user.username}
          </h1>
          <p className="mt-1 text-muted">
            {posts.length} {posts.length === 1 ? "article" : "articles"} ·{" "}
            {words.toLocaleString("en-US")} words · {Math.ceil(words / 220)} min read
          </p>
        </div>
        <ProfileActions id={user.id} />
      </header>

      {posts.length > 0 ? (
        <Discovery timeline total={posts.length} items={posts.map(articleItem)} />
      ) : (
        <EmptyState
          title="No posts yet"
          description={`${user.username} hasn't published any posts.`}
          action={
            <Link
              href="/blog"
              className="text-sm font-medium text-brand-500 transition-colors hover:text-brand-400"
            >
              Browse the blog
            </Link>
          }
        />
      )}
    </PageContainer>
  );
}
