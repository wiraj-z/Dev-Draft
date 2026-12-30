"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

export function CodeBlock({ language, children }: { language: string; children: ReactNode }) {
  const pre = useRef<HTMLPreElement>(null);
  const [label, setLabel] = useState("Copy");

  useEffect(() => {
    if (label === "Copy") return;
    const id = setTimeout(() => setLabel("Copy"), 2200);
    return () => clearTimeout(id);
  }, [label]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setLabel("Copied");
    } catch {
      // LAN addresses and browsers with clipboard permissions disabled can still select text.
      if (!pre.current) return;
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(pre.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setLabel(selection ? "Selected · copy manually" : "Copy failed");
    }
  }

  return (
    <div className="code-block">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2 text-xs text-muted">
        <span className="truncate font-mono">{language}</span>
        <button
          type="button"
          onClick={copy}
          aria-live="polite"
          className="flex shrink-0 items-center gap-1.5 py-1 transition-colors hover:text-foreground"
        >
          {label === "Copied" ? <Check size={14} /> : <Copy size={14} />}
          {label}
        </button>
      </div>
      <pre ref={pre} tabIndex={0} aria-label={`${language} code`}>
        {children}
      </pre>
    </div>
  );
}
