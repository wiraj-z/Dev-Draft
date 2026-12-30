import assert from "node:assert/strict";
import test from "node:test";
import { excerpt } from "../src/lib/utils/excerpt.ts";
import { filterArticles, initialFilters, pageNumbers } from "../src/lib/utils/discovery.ts";

test("card excerpts skip fenced code and hide link URLs and markup", () => {
  assert.equal(
    excerpt(
      "# Intro\n\n```ts\nlet a = 1\n```\n\nSome **bold** [words](https://example.org) and `code`.",
    ),
    "Some bold words and code.",
  );
  assert.equal(excerpt("Original plain text"), "Original plain text");
  assert.equal(excerpt("Just a heading\n=============="), "Just a heading");
  assert.equal(excerpt("<script>bad()</script>"), "");
  assert.equal(excerpt("a".repeat(500), 10), "aaaaaaaaaa…");
});

const articles = [4, 5, 10, 11].map((minutes, i) => ({
  id: i,
  author: i === 1 ? "Mila" : "Sam",
  title: "Post " + i,
  content: i === 2 ? "Special term" : "Text",
  date: "2026-05-0" + (i + 1),
  minutes,
}));
const results = (changes) =>
  filterArticles(articles, { ...initialFilters, ...changes }).map((item) => item.id);
test("author, content and title filters combine without reordering the source", () => {
  assert.deepEqual(results({ query: "mILA" }), [1]);
  assert.deepEqual(results({ query: " SPECIAL ", author: "Sam" }), [2]);
  assert.deepEqual(results({ query: "post 1", author: "Sam" }), []);
  assert.deepEqual(results({ order: "oldest" }), [0, 1, 2, 3]);
  assert.deepEqual(results({ order: "longest" }), [3, 2, 1, 0]);
  assert.equal(articles[0].id, 0);
});
test("reading time ranges include their boundaries", () => {
  assert.deepEqual(results({ duration: "short" }), [0]);
  assert.deepEqual(results({ duration: "medium" }), [2, 1]);
  assert.deepEqual(results({ duration: "long" }), [3]);
});
test("pagination keeps the first, last and adjacent page numbers", () => {
  assert.deepEqual(pageNumbers(1, 2), [1, 2]);
  assert.deepEqual(pageNumbers(9, 21), [1, 8, 9, 10, 21]);
  assert.deepEqual(pageNumbers(21, 21), [1, 20, 21]);
});
