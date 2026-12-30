import { AuthGuard } from "@/components/auth/AuthGuard";
import { Dashboard } from "@/components/blog/Dashboard";
import { PageContainer } from "@/components/layout/PageContainer";

export const metadata = { title: "My workspace | DevDraft", robots: { index: false } };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <AuthGuard>
        <PageContainer>
          <Dashboard draftsOnly={view === "drafts"} />
        </PageContainer>
      </AuthGuard>
    </div>
  );
}
