import { cache } from "react";
import { excerpt } from "@/lib/utils/excerpt";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { PostContent } from "@/components/blog/PostContent";
import { PageContainer } from "@/components/layout/PageContainer";
import { ErrorState } from "@/components/ui/ErrorState";
import { siteConfig } from "@/config/site";
import { getPost } from "@/lib/api/posts";
import { ApiError } from "@/lib/utils/errors";
import type { Post } from "@/types/blog";

type BlogPostPageProps = {
  params: Promise<{ id: string }>;
};

const loadPost = cache(async function loadPost(
  postId: number,
): Promise<{ post: Post | null; error: string | null; notFound: boolean }> {
  try {
    const post = await getPost(postId);
    return { post, error: null, notFound: false };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { post: null, error: null, notFound: true };
    }

    const message = error instanceof ApiError ? error.message : "Unable to load this post.";
    return { post: null, error: message, notFound: false };
  }
});

function articleInfo(post: Post) {
  return {
    url: new URL("/blog/" + post.id, siteConfig.url).href,
    description: excerpt(post.content, 160) || post.title,
    author: new URL("/users/" + post.author.id + "/posts", siteConfig.url).href,
  };
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { id } = await params;
  const postId = Number(id);

  if (Number.isNaN(postId)) {
    return { title: "Post not found" };
  }

  const { post } = await loadPost(postId);

  if (!post) {
    return { title: "Post not found" };
  }

  const { url, description, author } = articleInfo(post);
  return {
    alternates: { canonical: url },
    authors: [{ name: post.author.username, url: author }],
    twitter: { card: "summary_large_image", title: post.title, description },
    title: `${post.title} | ${siteConfig.name}`,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.date_posted,
      siteName: siteConfig.name,
      authors: [author],
      url,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { id } = await params;
  const postId = Number(id);

  if (Number.isNaN(postId)) {
    notFound();
  }

  const { post, error, notFound: isNotFound } = await loadPost(postId);

  if (isNotFound) {
    notFound();
  }

  if (error || !post) {
    return (
      <PageContainer>
        <ErrorState retry message={error ?? "Unable to load this post."} />
      </PageContainer>
    );
  }

  const { url, description, author } = articleInfo(post);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    url,
    datePublished: post.date_posted,
    author: { "@type": "Person", name: post.author.username, url: author },
  };
  return (
    <PageContainer className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start justify-between max-w-7xl">
      <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
      <div className="contents lg:block lg:flex-1 lg:w-full lg:min-w-0 lg:max-w-4xl">
        <PostContent post={post} />
      </div>
      <BlogSidebar currentPost={{ id: post.id, author: post.author, title: post.title }} />
    </PageContainer>
  );
}
