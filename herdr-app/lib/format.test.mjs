import assert from "node:assert/strict";
import { test } from "node:test";
import { dateKey, money, plural, relTime } from "./format.js";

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

test("dateKey formats local calendar date", () => {
  assert.equal(dateKey(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(dateKey(new Date(2026, 10, 29)), "2026-11-29");
});

test("money formats with thousands separator and two decimals", () => {
  assert.equal(money(1598.2), "$1,598.20");
  assert.equal(money(183.65), "$183.65");
  assert.equal(money(3186.3559860500036), "$3,186.36");
  assert.equal(money(0.004999), "$0.00");
});
