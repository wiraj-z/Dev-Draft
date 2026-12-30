import {
  Bold,
  Braces,
  Code,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Undo2,
} from "lucide-react";
import { undo, redo, isolateHistory } from "@codemirror/commands";
import type { EditorView } from "@codemirror/view";
import { format, type Format } from "./format";

export const tools = [
  { action: "bold", label: "Bold", icon: Bold, key: "Mod-b" },
  { action: "italic", label: "Italic", icon: Italic, key: "Mod-i" },
  { action: "strike", label: "Strikethrough", icon: Strikethrough, key: "Mod-Shift-x" },
  { action: "link", label: "Link", icon: Link2, key: "Mod-k", divider: true },
  { action: "image", label: "Image", icon: ImageIcon },
  { action: "inline", label: "Inline code", icon: Code, key: "Mod-`" },
  { action: "fence", label: "Code block", icon: Braces, key: "Mod-Shift-c" },
  { action: "ordered", label: "Ordered list", icon: ListOrdered, divider: true },
  { action: "bullet", label: "Unordered list", icon: List },
  { action: "task", label: "Task list", icon: ListChecks },
  { action: "quote", label: "Blockquote", icon: Quote },
  { action: "table", label: "Table", icon: Table2 },
  { action: "undo", label: "Undo", icon: Undo2, key: "Mod-z", divider: true },
  { action: "redo", label: "Redo", icon: Redo2, key: "Mod-Shift-z" },
] as const;

function apply(view: EditorView, action: Format | "undo" | "redo", language?: string) {
  if (action === "undo") undo(view);
  else if (action === "redo") redo(view);
  else
    view.dispatch({
      ...format(view.state, action, language),
      annotations: isolateHistory.of("full"),
    });
  view.focus();
  return true;
}

export const shortcuts = tools.flatMap((tool) =>
  "key" in tool ? [{ key: tool.key, run: (view: EditorView) => apply(view, tool.action) }] : [],
);

export function Toolbar({ view }: { view: React.RefObject<EditorView | null> }) {
  return (
    <div
      role="group"
      aria-label="Markdown formatting"
      className="flex items-center gap-0.5 overflow-x-auto px-3 py-1.5 text-muted sm:px-5"
    >
      <select
        aria-label="Heading level"
        title="Heading level"
        value=""
        className="mr-1 h-8 cursor-pointer rounded-md bg-background px-1 text-sm font-medium hover:bg-surface-hover hover:text-foreground"
        onChange={(e) => {
          if (view.current) apply(view.current, Number(e.target.value));
        }}
      >
        <option value="" disabled>
          H
        </option>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <option key={n} value={n}>
            H{n}
          </option>
        ))}
      </select>
      {tools.map((tool) => {
        const hint =
          "key" in tool ? ` (${tool.key.replaceAll("-", "+").replace("Mod", "Ctrl/⌘")})` : "";
        return (
          <div
            key={tool.action}
            className={"divider" in tool ? "ml-1 border-l border-border pl-1" : "flex"}
          >
            {tool.action === "fence" && (
              <select
                className="h-8 w-12 rounded-md bg-background text-xs"
                aria-label="Insert code by language"
                value=""
                onChange={(e) => {
                  if (view.current) apply(view.current, "fence", e.target.value);
                }}
              >
                <option value="" disabled>
                  Lang
                </option>
                {[
                  "js",
                  "ts",
                  "python",
                  "bash",
                  "html",
                  "css",
                  "java",
                  "cpp",
                  "csharp",
                  "go",
                  "rust",
                  "sql",
                  "json",
                  "yaml",
                  "ruby",
                  "php",
                  "text",
                ].map((lang) => (
                  <option key={lang}>{lang}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              aria-label={tool.label}
              title={tool.label + hint}
              aria-keyshortcuts={
                "key" in tool
                  ? ["Control", "Meta"]
                      .map((mod) => tool.key.replace("Mod", mod).replaceAll("-", "+"))
                      .join(" ")
                  : undefined
              }
              className="flex size-8 items-center justify-center rounded-md transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:-outline-offset-2"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (view.current) apply(view.current, tool.action);
              }}
            >
              <tool.icon size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
