"use client";

import { useRouter } from "next/navigation";
import { Button } from "./Button";

type ErrorStateProps = {
  title?: string;
  message: string;
  retry?: boolean;
  onRetry?: () => void;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retry,
}: ErrorStateProps) {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-red-400">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-red-400/80">{message}</p>
      {onRetry || retry ? (
        <Button className="mt-6" variant="secondary" onClick={onRetry ?? (() => router.refresh())}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
