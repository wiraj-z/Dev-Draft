"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

export function HomeActions() {
  const { isAuthenticated, isLoading } = useAuth();
  return (
    <div className="mt-7 flex flex-wrap items-center gap-4 text-sm font-medium">
      <Link
        className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-background hover:opacity-90"
        href="/blog"
      >
        Explore articles <ArrowRight size={16} />
      </Link>
      {!isLoading && (
        <Link
          href={isAuthenticated ? "/post-create/create" : "/register"}
          className="py-2 text-muted hover:text-foreground"
        >
          {isAuthenticated ? "Write an article" : "Join community"}
        </Link>
      )}
    </div>
  );
}
