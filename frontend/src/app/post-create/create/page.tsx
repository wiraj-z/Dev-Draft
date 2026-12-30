import { AuthGuard } from "@/components/auth/AuthGuard";
import { EditorWorkspace } from "@/components/blog/EditorWorkspace";
import { createPageMetadata } from "@/config/seo";

export const metadata = createPageMetadata({
  title: "Create Post",
  path: "/create",
});

export default async function CreatePostPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const { draft } = await searchParams;
  return (
    <AuthGuard>
      <main className="flex h-dvh w-full flex-col bg-background">
        <EditorWorkspace draftId={draft} />
      </main>
    </AuthGuard>
  );
}
