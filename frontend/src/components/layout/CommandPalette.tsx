"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { usePreferences } from "@/providers/PreferencesProvider";
import { recentArticles, type RecentArticle } from "@/lib/utils/recent";
import { newDraftPath } from "@/components/blog/editor/drafts";
import type { NavItem } from "@/config/navigation";

export function CommandPalette({ items, userId }: { items: NavItem[]; userId?: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<RecentArticle[]>([]);
  const [newPath, setNewPath] = useState("");
  const { update } = usePreferences();
  const open = useCallback(() => {
    setQuery("");
    setRecent(recentArticles(userId));
    if (userId) setNewPath(newDraftPath());
    dialog.current?.showModal();
  }, [userId]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !e.altKey &&
        !e.defaultPrevented
      ) {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else if (!document.querySelector("dialog[open]")) open();
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  const matches = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  const links = [
    ...items.map((item) =>
      item.href === "/post-create/create" ? { href: newPath, label: "New article" } : item,
    ),
    ...recent.map((item) => ({
      label: "Recent · " + item.title,
      href: "/blog/" + item.id + (item.section ? "#" + encodeURIComponent(item.section) : ""),
    })),
  ].filter((item) => matches(item.label));
  const themes = ["Dark", "Light", "System"].filter((name) => matches(name + " theme"));
  const row =
    "block w-full truncate rounded-lg px-3 py-2.5 text-left hover:bg-surface-hover focus:bg-surface-hover";
  return (
    <>
      <button
        aria-label="Open command palette"
        aria-keyshortcuts="Control+k Meta+k"
        title="Commands (Ctrl/⌘+K)"
        className="rounded-md p-1.5 text-muted hover:bg-surface-hover hover:text-foreground max-[360px]:hidden"
        onClick={open}
      >
        <Search size={17} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Command palette"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-surface text-sm text-foreground shadow-xl backdrop:bg-background/70"
        onKeyDown={(e) => {
          const options = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>("[data-options] a,[data-options] button"),
          );
          if (!options.length) return;
          const current = options.indexOf(e.target as HTMLElement);
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            options[0].click();
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const index =
              e.key === "ArrowDown" ? current + 1 : current <= 0 ? options.length - 1 : current - 1;
            options[index % options.length].focus();
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-border p-4">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search commands and recent articles"
            placeholder="Find a command or recent article"
            className="min-w-0 flex-1 outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button aria-label="Close commands" onClick={() => dialog.current?.close()}>
            <X size={16} />
          </button>
        </div>
        <div data-options className="max-h-[55dvh] overflow-auto p-2">
          {links.map(({ href, label }) => (
            <Link
              className={row}
              prefetch={false}
              key={href}
              href={href}
              onClick={() => dialog.current?.close()}
            >
              {label}
            </Link>
          ))}
          {themes.map((name) => (
            <button
              key={name}
              className={row}
              onClick={() => {
                update("theme", name);
                dialog.current?.close();
              }}
            >
              {name} theme
            </button>
          ))}
          {!links.length && !themes.length && (
            <p role="status" className="p-4 text-muted">
              No matches. Try a different search.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
