import { test } from "node:test";
import assert from "node:assert/strict";
import {
  draftKey,
  listDrafts,
  newDraftPath,
  readDraft,
} from "../src/components/blog/editor/drafts.ts";

function mockStorage(t, store) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
}

test("dashboard lists only this author's drafts and retains legacy edit and new slots", (t) => {
  const ids = [newDraftPath(), newDraftPath()].map((path) =>
    new URL(path, "http://localhost").searchParams.get("draft"),
  );
  const keys = [
    "devdraft:draft:1:new",
    "devdraft:draft:1:33",
    "devdraft:draft:10:new",
    ...ids.map((id) => draftKey(1, undefined, id)),
    "devdraft:draft:1:new-unsafe",
    "unrelated",
  ];
  assert.notEqual(keys[3], keys[4]);
  mockStorage(t, {
    length: keys.length,
    key: (i) => keys[i],
    getItem: (key) => JSON.stringify({ title: key, content: "body" }),
  });
  const result = listDrafts(1);
  assert.equal(result.failed, false);
  assert.deepEqual(
    result.drafts.map((item) => item.href),
    [
      "/post-create/create",
      "/post-create/edit/33",
      ...ids.map((id) => "/post-create/create?draft=" + id),
    ],
  );
  assert.equal(draftKey(1, 33, ids[0]), "devdraft:draft:1:33");
  assert.equal(listDrafts(10).drafts.length, 1);
});

test("one malformed local entry does not hide other work", (t) => {
  const keys = ["devdraft:draft:2:new", "devdraft:draft:2:7"];
  mockStorage(t, {
    length: 2,
    key: (i) => keys[i],
    getItem: (key) =>
      key === keys[0]
        ? "{"
        : JSON.stringify({ title: "Good", content: "ok", savedAt: "invalid date" }),
  });
  const { drafts, failed } = listDrafts(2);
  assert.equal(failed, true);
  assert.equal(drafts[0].title, "Good");
  assert.equal(drafts[0].savedAt, undefined);
});

test("storage failures are reported without crashing the editor or dashboard", (t) => {
  mockStorage(t, {
    get length() {
      throw Error("Blocked");
    },
    getItem() {
      throw Error("Blocked");
    },
  });
  assert.deepEqual(listDrafts(1), { drafts: [], failed: true });
  assert.deepEqual(readDraft(draftKey(1)), { failed: true });
});
