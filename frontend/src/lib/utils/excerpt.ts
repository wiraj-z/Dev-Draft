import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";

// A listing needs the first few sentences, even for very long technical posts.
export function excerpt(markdown: string, limit = 180) {
  const tree = fromMarkdown(markdown.slice(0, 2400));
  const prose = tree.children.filter(
    (n) => n.type === "paragraph" || n.type === "blockquote" || n.type === "list",
  );
  const nodes = prose.length ? prose : tree.children.filter((n) => n.type === "heading");
  const text = nodes
    .map((node) => toString(node, { includeHtml: false }))
    .join(" ")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.7 ? cut.slice(0, space) : cut) + "…";
}
