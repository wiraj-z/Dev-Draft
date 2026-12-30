"use client";

import { PageContainer } from "@/components/layout/PageContainer";
import { ErrorState } from "@/components/ui/ErrorState";

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <PageContainer>
      <ErrorState
        title="This page couldn’t load"
        message="Check your connection and try again."
        onRetry={reset}
      />
    </PageContainer>
  );
}
