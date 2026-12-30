import test from "node:test";
import assert from "node:assert/strict";
import { EditorState } from "@codemirror/state";
import { format } from "../src/components/blog/editor/format.ts";
import { readMarkdown } from "../src/components/blog/editor/files.ts";
import { safeUrl } from "../src/components/blog/markdown/url.ts";
import { readingStats } from "../src/lib/utils/reading.ts";

function apply(action, doc, anchor = 0, head = doc.length) {
  const state = EditorState.create({ doc, selection: { anchor, head } });
  const result = state.update(format(state, action)).state;
  const { from, to } = result.selection.main;
  return [result.sliceDoc(), result.sliceDoc(from, to)];
}

test("inline formatting keeps the selected words and surrounding whitespace", () => {
  for (const [action, mark] of [
    ["bold", "**"],
    ["italic", "*"],
    ["strike", "~~"],
  ]) {
    assert.deepEqual(apply(action, " hello "), [` ${mark}hello${mark} `, "hello"]);
  }
  assert.deepEqual(apply("inline", "a`b"), ["``a`b``", "a`b"]);
  assert.deepEqual(apply("bold", ""), ["**text**", "text"]);
});

test("links and images select the URL placeholder", () => {
  assert.deepEqual(apply("link", "docs"), ["[docs](https://)", "https://"]);
  assert.deepEqual(apply("image", "alt"), ["![alt](https://)", "https://"]);
});

test("block formatting handles partial lines and trailing newlines", () => {
  assert.equal(apply(3, "# Existing", 2, 2)[0], "### Existing");
  for (const [action, prefix] of [
    ["bullet", "- "],
    ["task", "- [ ] "],
    ["quote", "> "],
  ]) {
    assert.equal(apply(action, "a\nb\nc", 0, 4)[0], prefix + "a\n" + prefix + "b\nc");
  }
  assert.equal(apply("ordered", "a\nb")[0], "1. a\n2. b");
  assert.match(apply("table", "a|b")[0], /a\\\|b/);
  assert.deepEqual(apply("fence", "```"), ["````js\n```\n````\n", "js"]);
});

test("Markdown files retain indentation, trailing spaces, CRLF and Unicode", async () => {
  const body = "    example\r\n\r\n```js\r\nπ\r\n```\r\n  ";
  assert.equal(await readMarkdown(new File([body], "test.MD")), body);
  await assert.rejects(readMarkdown(new File([body], "test.md.exe")));
});

test("URL policy excludes executable, local, control-character and malformed protocols", () => {
  for (const bad of [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,hello",
    "java\nscript:x",
    "file:///tmp",
    "https://[",
  ]) {
    for (const attr of ["src", "href"]) assert.equal(safeUrl(bad, attr), undefined);
  }
  for (const url of ["https://example.com", "http://example.com", "#section-test", "/test"]) {
    assert.equal(safeUrl(url, "href"), url);
  }
  assert.equal(safeUrl("mailto:a@b.dev", "href"), "mailto:a@b.dev");
  assert.equal(safeUrl("mailto:a@b.dev", "src"), undefined);
});

test("reading time is shared across editor and article", () => {
  assert.deepEqual(readingStats("  "), { words: 0, minutes: 0 });
  assert.deepEqual(readingStats("one\ntwo  three"), { words: 3, minutes: 1 });
  assert.equal(readingStats("word ".repeat(221)).minutes, 2);
});

import { frontMatter } from "../src/components/blog/editor/files.ts";
import { checkMarkdown } from "../src/components/blog/editor/checks.ts";

test("front matter is optional and the remaining file keeps its line endings", () => {
  const body = "\r\n```ts\r\ncode\r\n```\r\n";
  assert.deepEqual(frontMatter("---\r\ntitle: 'Intro'\r\nother: value\r\n---\r\n" + body), {
    title: "Intro",
    body,
  });
  assert.equal(frontMatter("---\nSome text\n---"), undefined);
});
test("checks flag missing headings, unsafe links, skipped levels, empty alt and open fences", () => {
  const text = "## Install\n\n## Install\n\n[valid](#section-install-1)\n\n```js\n[b](#fake)\n```";
  assert.deepEqual(checkMarkdown(text, safeUrl), []);
  assert.equal(
    checkMarkdown(
      text + "\n\n#### Notes\n\n![](x) [a](#missing) [b](javascript:bad)\n\n~~~js\ncode",
      safeUrl,
    ).length,
    5,
  );
});
test("a chosen language remains selected when wrapping code", () => {
  const state = EditorState.create({ doc: "pass", selection: { anchor: 0, head: 4 } });
  const result = state.update(format(state, "fence", "python")).state;
  assert.equal(result.sliceDoc(), "```python\npass\n```\n");
  assert.equal(result.sliceDoc(result.selection.main.from, result.selection.main.to), "python");
});
