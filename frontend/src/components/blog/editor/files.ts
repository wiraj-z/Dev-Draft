export async function readMarkdown(file: File) {
  if (!/\.md$/i.test(file.name)) throw new Error("Choose a Markdown (.md) file.");
  return file.text();
}

export function exportMarkdown(title: string, content: string) {
  const name = title
    .trim()
    .replace(/[^\p{L}\p{N}_.-]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name || "article"}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
