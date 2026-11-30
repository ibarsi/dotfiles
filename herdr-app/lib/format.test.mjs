import assert from "node:assert/strict";
import { test } from "node:test";
import { plural, relTime } from "./format.js";

test("relTime formats boundaries", () => {
  const now = 1_700_000_000_000;
  assert.equal(relTime(now, now), "just now");
  assert.equal(relTime(now - 500, now), "just now");
  assert.equal(relTime(now - 42_000, now), "42s ago");
  assert.equal(relTime(now - 60_000, now), "1m ago");
  assert.equal(relTime(now - 3599_000, now), "59m ago");
  assert.equal(relTime(now - 3600_000, now), "1h ago");
  assert.equal(relTime(now - 86400_000, now), "1d ago");
  assert.equal(relTime(new Date(now - 120_000).toISOString(), now), "2m ago");
});

test("plural handles singular and plural counts", () => {
  assert.equal(plural(1, "pod"), "1 pod");
  assert.equal(plural(0, "pod"), "0 pods");
  assert.equal(plural(2, "pod"), "2 pods");
});
