import { useRef, useState } from "react";
import { WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { safeUrl } from "../markdown/url";
import { templates } from "./commands";
import { tools } from "./Toolbar";
import type { EditorView } from "@codemirror/view";
import { isolateHistory } from "@codemirror/commands";

export function WritingTools({ view }: { view: React.RefObject<EditorView | null> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [report, setReport] = useState<string[]>();
  function insert(text: string) {
    const editor = view.current!;
    const { to } = editor.state.selection.main;
    const prefix = to ? "\n\n" : "";
    editor.dispatch({
      changes: { from: to, insert: prefix + text },
      annotations: isolateHistory.of("full"),
      scrollIntoView: true,
      selection: { anchor: to + prefix.length + text.length },
    });
    ref.current?.close();
    editor.focus();
  }
  async function review() {
    try {
      const { checkMarkdown } = await import("./checks");
      setReport(checkMarkdown(view.current!.state.doc.toString(), safeUrl));
    } catch {
      setReport(["Couldn’t check this document. Try again."]);
    }
  }
  return (
    <>
      <button
        aria-label="Writing tools"
        title="Templates, shortcuts and Markdown checks"
        className="p-2 text-muted hover:text-foreground"
        onClick={() => {
          setReport(undefined);
          ref.current?.showModal();
        }}
      >
        <WandSparkles size={16} />
      </button>
      <dialog
        ref={ref}
        aria-label="Writing tools"
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg space-y-5 overflow-auto rounded-xl border border-border bg-surface p-6 text-sm text-foreground backdrop:bg-background/70"
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Writing tools</h2>
          <Button variant="ghost" onClick={() => ref.current?.close()}>
            Close
          </Button>
        </div>
        <section className="space-y-2">
          <h3 className="font-medium">Insert a template at the cursor</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(templates).map(([name, text]) => (
              <Button key={name} variant="secondary" size="sm" onClick={() => insert(text)}>
                {name}
              </Button>
            ))}
          </div>
        </section>
        <section className="space-y-2 border-y border-border py-4">
          <Button size="sm" onClick={review}>
            Check Markdown
          </Button>
          <p className="text-muted">
            Checks headings, fences, image descriptions, URL formats and section links locally.
            External sites are never contacted.
          </p>
          <div role="status" className="wrap-anywhere">
            {report?.length === 0
              ? "No issues found."
              : report?.map((item, i) => <p key={i}>{item}</p>)}
          </div>
        </section>
        <section className="space-y-2">
          <h3 className="font-medium">Keyboard shortcuts</h3>
          <p className="text-muted">
            Type / on a new line and choose a command with the arrow keys and Enter.
          </p>
          {tools.map(
            (tool) =>
              "key" in tool && (
                <div className="flex justify-between" key={tool.action}>
                  {tool.label}
                  <kbd className="font-mono text-muted">
                    {tool.key.replace("Mod", "Ctrl/⌘").replaceAll("-", "+")}
                  </kbd>
                </div>
              ),
          )}
        </section>
      </dialog>
    </>
  );
}
