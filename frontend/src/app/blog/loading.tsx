import { PageContainer } from "@/components/layout/PageContainer";

export default function ArticleListLoading() {
  return (
    <PageContainer>
      <div role="status" className="motion-safe:animate-pulse">
        <span className="sr-only">Loading articles…</span>
        <div className="mb-8 h-10 w-52 rounded-lg bg-surface-hover" />
        <div className="mb-8 h-12 rounded-lg bg-surface" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-5 rounded-2xl border border-border bg-surface p-6">
              <div className="h-3 w-24 rounded bg-surface-hover" />
              <div className="h-6 w-4/5 rounded bg-surface-hover" />
              <div className="h-20 rounded bg-surface-hover" />
              <div className="h-8 w-36 rounded bg-surface-hover" />
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
