import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import type { Nodes } from "mdast";
import GithubSlugger from "github-slugger";

export function checkMarkdown(
  text: string,
  safe: (url: string, key: string) => string | undefined,
) {
  const tree = fromMarkdown(text);
  const slugger = new GithubSlugger();
  const headings = new Set<string>();
  const links: { target: string; line: number }[] = [];
  const warnings: string[] = [];
  let depth = 1;
  function visit(node: Nodes) {
    const line = node.position?.start.line ?? 1;
    const warn = (message: string) => warnings.push("Line " + line + " · " + message);
    if (node.type === "heading") {
      if (node.depth > depth + 1) warn("Skipped a heading level.");
      depth = node.depth;
      headings.add(
        "#section-" + slugger.slug(toString(node, { includeImageAlt: false, includeHtml: false })),
      );
    }
    if (node.type === "code" && node.position) {
      const raw = text.slice(node.position.start.offset, node.position.end.offset);
      const fence = /^([`~])\1{2,}/.exec(raw)?.[0];
      if (fence && !new RegExp("\\n *" + fence[0] + "{" + fence.length + ",}[ \\t]*$").test(raw))
        warn("Check the closing code fence.");
    }
    if (node.type === "link" || node.type === "image" || node.type === "definition") {
      if (node.type === "image" && !node.alt?.trim()) warn("Consider adding image alt text.");
      if (!safe(node.url, node.type === "image" ? "src" : "href"))
        warn("Empty or unsupported URL.");
      else if (node.url.startsWith("#")) links.push({ target: node.url, line });
    }
    if ("children" in node) node.children.forEach(visit);
  }
  visit(tree);
  for (const { target, line } of links) {
    try {
      if (headings.has(decodeURIComponent(target))) continue;
    } catch {
      /* malformed escape */
    }
    warnings.push("Line " + line + " · Missing heading for " + target);
  }
  return warnings;
}
