import test from "node:test";
import assert from "node:assert/strict";
import { parsePreferences } from "../src/lib/utils/preferences.ts";

test("invalid or missing settings retain the default dark writing experience", () => {
  const defaults = parsePreferences(null);
  assert.equal(defaults.theme, "Dark");
  assert.equal(defaults.startMode, "Write");
  assert.deepEqual(parsePreferences("{"), defaults);
  assert.deepEqual(
    parsePreferences('{"editorSize":"huge","wrap":false,"theme":"Light","unknown":5}'),
    { ...defaults, theme: "Light" },
  );
});
