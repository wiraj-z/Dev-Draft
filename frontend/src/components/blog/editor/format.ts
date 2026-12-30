import type { EditorState, TransactionSpec } from "@codemirror/state";

export type Format =
  | "bold"
  | "italic"
  | "strike"
  | "link"
  | "image"
  | "inline"
  | "fence"
  | "ordered"
  | "bullet"
  | "task"
  | "quote"
  | "table"
  | number;

const inline = { bold: "**", italic: "*", strike: "~~" };

function ticks(text: string, minimum: number) {
  const width = (text.match(/`+/g) ?? []).reduce(
    (size, run) => Math.max(size, run.length + 1),
    minimum,
  );
  return "`".repeat(width);
}

export function format(state: EditorState, action: Format, language = "js"): TransactionSpec {
  const { from, to } = state.selection.main;
  const selected = state.sliceDoc(from, to);
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to);

  function replace(start: number, end: number, insert: string, offset: number, length: number) {
    const anchor = start + offset;
    return {
      changes: { from: start, to: end, insert },
      selection: { anchor, head: anchor + length },
      scrollIntoView: true,
    };
  }

  if (action === "link" || action === "image") {
    const label = selected || (action === "link" ? "link text" : "alt text");
    const prefix = action === "link" ? "[" : "![";
    const url = "https://";
    return replace(
      from,
      to,
      prefix + label + "](" + url + ")",
      prefix.length + label.length + 2,
      url.length,
    );
  }

  if (action === "inline") {
    const value = selected || "code";
    const mark = ticks(value, 1);
    const pad = /^`|`$/.test(value) ? " " : "";
    return replace(
      from,
      to,
      mark + pad + value + pad + mark,
      mark.length + pad.length,
      value.length,
    );
  }

  if (action === "bold" || action === "italic" || action === "strike") {
    const value = selected.trim() || "text";
    const mark = inline[action];
    const offset = selected.length - selected.trimStart().length;
    const start = from + offset;
    return replace(
      start,
      start + selected.trim().length,
      mark + value + mark,
      mark.length,
      value.length,
    );
  }

  if (action === "fence" || action === "table") {
    const before = from > first.from ? "\n\n" : "";
    const after = to < last.to ? "\n\n" : "\n";
    if (action === "fence") {
      const fence = ticks(selected, 3);
      const prefix = before + fence + language + "\n";
      return replace(
        from,
        to,
        prefix + (selected || "code") + "\n" + fence + after,
        prefix.length - language.length - 1,
        language.length,
      );
    }
    const value = selected.replaceAll("|", "\\|").replaceAll("\n", " ") || "Value";
    const prefix = before + "| Column | Column |\n| --- | --- |\n| ";
    return replace(from, to, prefix + value + " | Value |" + after, prefix.length, value.length);
  }

  // Prefix whole lines, excluding a trailing newline selected with the previous line.
  const end = to > from && to === last.from ? to - 1 : last.to;
  const lines = state.sliceDoc(first.from, end).split("\n");
  let offset = 0;
  const formatted = lines
    .map((line, i) => {
      let prefix = "- ";
      if (typeof action === "number") prefix = "#".repeat(action) + " ";
      else if (action === "ordered") prefix = `${i + 1}. `;
      else if (action === "task") prefix = "- [ ] ";
      else if (action === "quote") prefix = "> ";
      if (i === 0) offset = prefix.length;
      return prefix + (typeof action === "number" ? line.replace(/^#{1,6}\s+/, "") : line);
    })
    .join("\n");
  return replace(first.from, end, formatted, offset, formatted.length - offset);
}
