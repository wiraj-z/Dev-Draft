"use client";

import Link from "next/link";
import { Link2 } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useFeedback } from "@/providers/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function ProfileActions({ id }: { id: number }) {
  const { user } = useAuth();
  const notify = useFeedback();
  async function copy() {
    const url = location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      notify({ message: "Profile link copied." });
    } catch {
      window.prompt("Copy this profile link", url);
    }
  }
  return (
    <div className="flex items-center gap-4 sm:ml-auto">
      {user?.id === id && (
        <Link className="text-sm text-brand-200" href="/account">
          Edit profile
        </Link>
      )}
      <Button variant="secondary" onClick={copy}>
        <Link2 size={15} />
        Copy profile link
      </Button>
    </div>
  );
}
