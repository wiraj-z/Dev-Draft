"use client";

import { useFeedback } from "@/providers/FeedbackProvider";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { deletePost } from "@/lib/api/posts";
import type { Post } from "@/types/blog";
import { ArticleNavigation } from "./ArticleNavigation";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type BlogSidebarProps = {
  currentPost?: Pick<Post, "id" | "author" | "title">;
};

export function BlogSidebar({ currentPost }: BlogSidebarProps) {
  const { user, token, isAuthenticated } = useAuth();
  const router = useRouter();
  const notify = useFeedback();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const isOwner = isAuthenticated && user && currentPost && currentPost.author.id === user.id;

  const handleDelete = async () => {
    if (!token || !isOwner) return;

    try {
      setIsDeleting(true);
      await deletePost(currentPost.id, token);
      setIsConfirmOpen(false);
      notify({ message: "Post deleted." });
      router.push("/blog");
      router.refresh();
    } catch {
      setIsConfirmOpen(false);
      notify({ message: "Couldn’t delete this post. Try again.", error: true });
      setIsDeleting(false);
    }
  };

  const sidebarClass = currentPost
    ? "contents lg:sticky lg:top-10 lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:gap-6"
    : "w-full lg:sticky lg:top-24 lg:w-64 lg:shrink-0";

  if (!isAuthenticated || !user) {
    return (
      <aside className={sidebarClass}>
        {currentPost && (
          <ArticleNavigation key={currentPost.id} id={currentPost.id} title={currentPost.title} />
        )}
        <div className="order-3 w-full rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4">Welcome</h3>
          <p className="text-sm text-muted mb-4">Log in to create and manage your own posts.</p>
          <Link
            href="/login"
            className="block w-full rounded-md bg-brand-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-brand-500 transition-colors"
          >
            Log in
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <>
      <aside className={sidebarClass}>
        {currentPost && (
          <ArticleNavigation key={currentPost.id} id={currentPost.id} title={currentPost.title} />
        )}
        <div className="order-3 flex w-full flex-col gap-6">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Your workspace</h3>
            <nav className="flex flex-col gap-3">
              <Link
                href="/dashboard"
                className="text-sm font-medium text-muted hover:text-brand-200"
              >
                Dashboard &amp; drafts
              </Link>
              <Link
                href={`/users/${user.id}/posts`}
                className="text-sm font-medium text-muted hover:text-brand-200 transition-colors"
              >
                View all my posts
              </Link>
              <Link
                href="/post-create/create"
                className="text-sm font-medium text-muted hover:text-brand-200 transition-colors"
              >
                Create new post
              </Link>
            </nav>
          </div>

          {isOwner && (
            <div className="flex items-center gap-2">
              <Link
                href={`/post-create/edit/${currentPost.id}`}
                className="flex-1 rounded-lg border border-border bg-surface px-4 py-2 text-center text-sm font-medium transition-colors hover:bg-surface-hover"
              >
                Edit post
              </Link>
              <details className="relative">
                <summary
                  aria-label="Manage post"
                  title="Manage post"
                  className="cursor-pointer list-none rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover"
                >
                  •••
                </summary>
                <button
                  onClick={() => setIsConfirmOpen(true)}
                  disabled={isDeleting}
                  className="absolute right-0 z-10 mt-1 w-36 rounded-lg border border-border bg-surface px-4 py-2 text-sm text-red-400 hover:bg-surface-hover"
                >
                  Delete post
                </button>
              </details>
            </div>
          )}
        </div>
      </aside>

      {isOwner && (
        <ConfirmDialog
          isOpen={isConfirmOpen}
          title="Delete Post"
          message="Are you sure you want to delete this post? This action cannot be undone."
          confirmLabel="Delete"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setIsConfirmOpen(false)}
        />
      )}
    </>
  );
}
