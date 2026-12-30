import Link from "next/link";
import { BlogCard } from "@/components/blog/BlogCard";
import { BlogList } from "@/components/blog/BlogList";
import { HomeActions } from "@/components/blog/HomeActions";
import { PageContainer } from "@/components/layout/PageContainer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { paginationConfig } from "@/config/pagination";
import { createPageMetadata } from "@/config/seo";
import { siteConfig } from "@/config/site";
import { getPosts } from "@/lib/api/posts";

export const metadata = createPageMetadata({ title: "Home", path: "/" });

export default async function HomePage() {
  const data = await getPosts({ skip: 0, limit: paginationConfig.homeRecentPosts + 1 }).catch(
    () => null,
  );
  const [latest, ...recent] = data?.posts ?? [];
  return (
    <PageContainer>
      <section className="grid items-center gap-9 py-6 md:grid-cols-2 md:gap-12 md:py-14">
        <div>
          <p className="mb-5 font-mono text-sm text-brand-200">Developer blog</p>
          <h1 className="text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-[3.5rem]">
            Build. Learn.
            <br />
            Experiment. Share.
          </h1>
          <p className="mt-5 max-w-md leading-7 text-muted">{siteConfig.description}</p>
          <HomeActions />
        </div>
        {latest ? (
          <BlogCard post={latest} featured />
        ) : data ? (
          <EmptyState
            title="No articles yet"
            description="Share the first article on DevDraft."
            action={
              <Link href="/post-create/create" className="text-brand-200">
                Write an article →
              </Link>
            }
          />
        ) : (
          <ErrorState
            title="Couldn’t load recent articles"
            message="Check your connection or try again in a moment."
            retry
          />
        )}
      </section>
      {recent.length > 0 && (
        <section className="mt-5 border-t border-border pt-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">Recent articles</h2>
            <Link href="/blog" className="text-sm text-brand-200 hover:text-foreground">
              View all →
            </Link>
          </div>
          <BlogList posts={recent} />
        </section>
      )}
    </PageContainer>
  );
}
