"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Maximize2, Minimize2, Share2, Printer } from "lucide-react";
import { useFeedback } from "@/providers/FeedbackProvider";

export function ReaderTools({ title }: { title: string }) {
  const [focus, setFocus] = useState(false);
  const notify = useFeedback();
  useEffect(() => {
    if (!focus) return;
    function exit(e: KeyboardEvent) {
      if (e.key === "Escape") setFocus(false);
    }
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [focus]);
  async function share() {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        notify({ message: "Article link copied." });
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        window.prompt("Copy this article link", url);
    }
  }
  const button = "rounded-md p-2 text-muted hover:bg-surface-hover hover:text-foreground";
  return (
    <div data-reader-tools data-focus={focus} className="mb-4 flex items-center gap-1">
      <Link href="/blog" className="mr-auto text-sm font-medium text-brand-200">
        ← Blog
      </Link>
      <button className={button} aria-label="Share article" title="Share article" onClick={share}>
        <Share2 size={16} />
      </button>
      <button
        className={button}
        aria-label="Print article"
        title="Print article"
        onClick={() => window.print()}
      >
        <Printer size={16} />
      </button>
      <button
        className={button}
        aria-pressed={focus}
        aria-label="Reading focus"
        title={focus ? "Exit focus (Esc)" : "Reading focus"}
        onClick={() => setFocus(!focus)}
      >
        {focus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    </div>
  );
}
