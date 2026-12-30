"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, SquarePen, X } from "lucide-react";
import { authNavItems, mainNavItems } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar } from "@/components/ui/Avatar";
import { CommandPalette } from "./CommandPalette";
import { cn } from "@/lib/utils/cn";

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname, isAuthenticated]);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (pathname.startsWith("/post-create")) return null;
  const account = isAuthenticated && user;
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const links = mainNavItems.filter((item) => !item.requiresAuth || account);
  const write = { href: "/post-create/create", label: "Write an article" };
  const drafts = { href: "/dashboard?view=drafts", label: "Local drafts" };
  const menu = account
    ? [
        { href: "/dashboard", label: "Dashboard" },
        write,
        drafts,
        { href: `/users/${account.id}/posts`, label: "My articles" },
        { href: "/account", label: "Account settings" },
      ]
    : [];
  const dropdown = menu.filter((item) => item.href !== write.href);
  const row =
    "block w-full rounded-lg px-3 py-2.5 text-left text-sm text-muted hover:bg-surface-hover hover:text-foreground aria-[current]:text-brand-200";

  return (
    <header
      className={cn(
        "z-40 mx-auto w-full max-w-5xl px-3 sm:px-6",
        pathname.startsWith("/blog/") ? "mt-4" : "sticky top-4",
      )}
    >
      <div className="flex h-14 items-center gap-2 rounded-2xl border border-border bg-surface/95 px-3 shadow-sm backdrop-blur-md sm:gap-6 sm:px-5">
        <Link href="/" className="mr-auto flex items-center gap-1.5 font-medium tracking-tight">
          <span aria-hidden className="text-brand-500">
            ◈
          </span>
          {siteConfig.name}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={active(href) ? "page" : undefined}
              className="text-sm font-medium text-muted hover:text-foreground aria-[current]:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
        <CommandPalette
          key={pathname + user?.id}
          items={[...links, ...(account ? menu : authNavItems)]}
          userId={user?.id}
        />
        {isLoading ? (
          <span
            role="status"
            className="h-8 w-24 rounded-lg bg-surface-hover motion-safe:animate-pulse"
          >
            <span className="sr-only">Checking account…</span>
          </span>
        ) : account ? (
          <Link
            href={write.href}
            aria-label={write.label}
            className="flex items-center gap-2 p-2 text-sm font-medium text-muted hover:text-foreground"
          >
            <SquarePen size={17} />
            <span className="hidden sm:inline">Write</span>
          </Link>
        ) : (
          authNavItems.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "whitespace-nowrap text-sm font-medium",
                href === "/register"
                  ? "rounded-lg bg-foreground px-2.5 py-1.5 text-background hover:opacity-90"
                  : "text-muted hover:text-foreground",
              )}
            >
              {label}
            </Link>
          ))
        )}
        <div className={cn("relative", !account && "md:hidden")} ref={panel}>
          <button
            ref={trigger}
            aria-label={account ? "Account menu" : "Navigation menu"}
            aria-expanded={open}
            aria-controls={open ? "site-menu" : undefined}
            onClick={() => setOpen(!open)}
            className="grid size-9 place-items-center rounded-full hover:bg-surface-hover"
          >
            {account ? (
              <Avatar imagePath={account.image_path} username={account.username} size="sm" />
            ) : open ? (
              <X size={18} />
            ) : (
              <Menu size={18} />
            )}
          </button>
          {open && (
            <nav
              id="site-menu"
              aria-label="Quick links"
              className="absolute right-0 top-full mt-3 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl"
            >
              {account && (
                <p className="truncate border-b border-border px-3 py-2 text-sm font-semibold">
                  {account.username}
                </p>
              )}
              {[...links, ...dropdown].map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active(href) ? "page" : undefined}
                  className={cn(row, links.some((item) => item.href === href) && "md:hidden")}
                >
                  {href === drafts.href ? "Draft" : label}
                </Link>
              ))}
              {account && (
                <button className={row} onClick={logout}>
                  Log out
                </button>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
