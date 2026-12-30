import { useDeferredValue, useEffect, useRef, useState, memo } from "react";
import { EditorView, keymap, placeholder, lineNumbers } from "@codemirror/view";
import { EditorState, Annotation, Compartment } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap, isolateHistory } from "@codemirror/commands";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { markdown } from "@codemirror/lang-markdown";
import { GFM } from "@lezer/markdown";
import { tags } from "@lezer/highlight";
import { GripVertical } from "lucide-react";
import { usePreferences } from "@/providers/PreferencesProvider";
import dynamic from "next/dynamic";
import { commands } from "./commands";
import { WritingTools } from "./WritingTools";
import { shortcuts, Toolbar } from "./Toolbar";

const Preview = memo(
  dynamic(() => import("../markdown/Markdown").then((module) => module.Markdown), {
    loading: () => (
      <p role="status" className="text-muted">
        Loading preview…
      </p>
    ),
  }),
);
const external = Annotation.define<boolean>();
const settings = new Compartment();
const extensions = [
  history(),
  commands,
  markdown({ extensions: GFM, completeHTMLTags: false }),
  keymap.of([...shortcuts, ...historyKeymap, ...defaultKeymap]),
  settings.of([]),
  EditorView.contentAttributes.of({ "aria-label": "Markdown body", "aria-multiline": "true" }),
  placeholder("Start writing in Markdown or type / for commands…"),
  syntaxHighlighting(
    HighlightStyle.define([
      { tag: tags.heading, fontWeight: "700", color: "var(--foreground)" },
      { tag: tags.strong, fontWeight: "700" },
      { tag: tags.emphasis, fontStyle: "italic" },
      { tag: tags.strikethrough, textDecoration: "line-through" },
      { tag: [tags.url, tags.link], color: "var(--brand-200)", textDecoration: "underline" },
      { tag: tags.monospace, color: "var(--brand-100)" },
      { tag: [tags.processingInstruction, tags.quote], color: "var(--muted)" },
    ]),
  ),
  EditorView.theme(
    {
      "&": { height: "100%", color: "var(--foreground)" },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": {
        overflow: "auto",
        fontFamily: "var(--font-geist-mono), monospace",
      },
      ".cm-gutters": {
        backgroundColor: "var(--background)",
        color: "var(--muted)",
        borderColor: "var(--border)",
      },
      ".cm-content": {
        margin: "0 auto",

        padding: "1.75rem 1.2rem 35vh",
        caretColor: "var(--foreground)",
      },
      "& .cm-tooltip": {
        background: "var(--surface)",
        color: "var(--foreground)",
        border: "1px solid var(--border)",
        borderRadius: "8px",
        padding: "4px",
      },
      "& .cm-tooltip-autocomplete > ul > li[aria-selected]": {
        background: "var(--surface-hover)",
        color: "var(--brand-200)",
      },
      ".cm-placeholder": { color: "var(--muted)" },
      ".cm-line": { overflowWrap: "anywhere" },
    },
    { dark: true },
  ),
];

type Mode = "Write" | "Split" | "Preview";

type EditorProps = {
  content: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ content, onChange }: EditorProps) {
  const view = useRef<EditorView | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLElement>(null);
  const previewScroll = useRef(0);
  const panels = useRef<HTMLDivElement>(null);
  const { values } = usePreferences();
  const [mode, setMode] = useState<Mode>(() =>
    values.startMode === "Split" && !window.matchMedia("(min-width: 48rem)").matches
      ? "Write"
      : values.startMode,
  );
  const [ratio, setRatio] = useState(50);
  const ending = useRef("\n");
  const source = useRef(content);
  const deferred = useDeferredValue(content);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 48rem)");
    function resize() {
      if (!media.matches) setMode((current) => (current === "Split" ? "Write" : current));
    }
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: source.current,
        extensions: [
          extensions,
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !update.transactions.some((t) => t.annotation(external))) {
              source.current = update.state.doc.sliceString(0, undefined, ending.current);
              onChange(source.current);
            }
          }),
        ],
      }),
    });
    editor.scrollDOM.tabIndex = 0;
    editor.scrollDOM.setAttribute("role", "region");
    editor.scrollDOM.setAttribute("aria-label", "Markdown editor");
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [onChange]);

  useEffect(() => {
    const editor = view.current!;
    editor.dispatch({
      effects: settings.reconfigure([
        values.wrap === "On" ? EditorView.lineWrapping : [],
        values.lineNumbers === "On" ? lineNumbers() : [],
        EditorView.theme({
          ".cm-scroller": { fontSize: values.editorSize + "px", lineHeight: values.lineHeight },
          ".cm-content": { maxWidth: values.wrap === "On" ? "51rem" : "none" },
        }),
      ]),
    });
  }, [values, onChange]);

  useEffect(() => {
    if (mode !== "Split" || values.sync !== "On") return;
    const source = view.current!.scrollDOM;
    const target = preview.current!;
    function sync() {
      const fraction = source.scrollTop / Math.max(1, source.scrollHeight - source.clientHeight);
      target.scrollTo({
        top: fraction * (target.scrollHeight - target.clientHeight),
        behavior: "instant",
      });
    }
    source.addEventListener("scroll", sync);
    sync();
    return () => source.removeEventListener("scroll", sync);
  }, [mode, values.sync, onChange]);

  useEffect(() => {
    const editor = view.current!;
    ending.current = content.match(/\r\n?|\n/)?.[0] ?? "\n";
    if (source.current !== content) {
      source.current = content;
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: content },
        selection: { anchor: 0 },
        annotations: [external.of(true), isolateHistory.of("full")],
        scrollIntoView: true,
      });
    }
  }, [content]);

  function switchMode(next: Mode) {
    if (mode !== "Write") previewScroll.current = preview.current!.scrollTop;
    if (mode === "Write" && next !== "Write") {
      requestAnimationFrame(() =>
        preview.current?.scrollTo({ top: previewScroll.current, behavior: "instant" }),
      );
    }
    setMode(next);
  }

  function resize(value: number) {
    setRatio(Math.min(70, Math.max(30, Math.round(value))));
  }

  return (
    <>
      <div className="flex shrink-0 flex-col-reverse border-y border-border lg:flex-row lg:items-center lg:justify-between">
        {mode !== "Preview" && <Toolbar view={view} />}
        <div className="ml-auto flex shrink-0 items-center">
          {mode !== "Preview" && <WritingTools view={view} />}
          <div
            role="group"
            aria-label="Editor mode"
            className="m-2 ml-auto flex shrink-0 rounded-lg border border-border bg-surface p-0.5 text-xs font-medium sm:mr-6"
          >
            {(["Write", "Split", "Preview"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={value === mode}
                onClick={() => switchMode(value)}
                className={`${value === "Split" ? "hidden md:block" : ""} rounded-md px-3 py-1.5 text-muted transition-colors hover:text-foreground aria-pressed:bg-surface-hover aria-pressed:text-foreground`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1" ref={panels}>
        <div
          ref={host}
          hidden={mode === "Preview"}
          className="min-w-0"
          style={{ width: mode === "Split" ? `${ratio}%` : "100%" }}
        />
        {mode === "Split" && (
          <div
            role="separator"
            aria-label="Resize editor"
            aria-orientation="vertical"
            aria-valuemin={30}
            aria-valuemax={70}
            aria-valuenow={ratio}
            tabIndex={0}
            className="relative flex w-3 shrink-0 touch-none cursor-col-resize items-center justify-center text-muted before:absolute before:inset-y-0 before:w-px before:bg-border hover:text-foreground hover:before:bg-brand-500"
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = panels.current!.getBoundingClientRect();
              resize((100 * (e.clientX - rect.left)) / rect.width);
            }}
            onDoubleClick={() => setRatio(50)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                resize(ratio + (e.key === "ArrowLeft" ? -5 : 5));
              }
            }}
          >
            <GripVertical size={16} className="relative shrink-0 bg-background" />
          </div>
        )}
        <section
          ref={preview}
          aria-label="Article preview"
          tabIndex={0}
          hidden={mode === "Write"}
          className="article-preview min-w-0 flex-1 overflow-auto px-6 py-7"
        >
          <div className="mx-auto max-w-3xl">
            {mode !== "Write" &&
              (deferred.trim() ? (
                <Preview content={deferred} />
              ) : (
                <p className="py-14 text-center text-muted">
                  Start writing or import a Markdown file to see your preview.
                </p>
              ))}
          </div>
        </section>
      </div>
    </>
  );
}
