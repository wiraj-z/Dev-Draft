export async function readMarkdown(file: File) {
  if (!/\.md$/i.test(file.name)) throw new Error("Choose a Markdown (.md) file.");
  return file.text();
}

export function exportMarkdown(title: string, content: string) {
  const name = title
    .trim()
    .replace(/[^\p{L}\p{N}_.-]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  downloadFile((name || "article") + ".md", content, "text/markdown;charset=utf-8");
}

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
