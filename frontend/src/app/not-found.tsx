import Link from "next/link";
import { PageContainer } from "@/components/layout/PageContainer";

export default function NotFound() {
  return (
    <PageContainer className="my-16 text-center">
      <p className="font-mono text-brand-200">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">This page may have moved or been removed.</p>
      <Link
        className="mt-6 inline-block rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
        href="/blog"
      >
        Browse articles
      </Link>
    </PageContainer>
  );
}
