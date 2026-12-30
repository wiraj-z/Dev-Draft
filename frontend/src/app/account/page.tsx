import { AuthGuard } from "@/components/auth/AuthGuard";
import { Settings } from "@/components/forms/Settings";
import { PageContainer } from "@/components/layout/PageContainer";
import { createPageMetadata } from "@/config/seo";

export const metadata = createPageMetadata({
  title: "Account",
  path: "/account",
});

export default function AccountPage() {
  return (
    <AuthGuard>
      <PageContainer className="py-12">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Account settings</h1>
        <Settings />
      </PageContainer>
    </AuthGuard>
  );
}
