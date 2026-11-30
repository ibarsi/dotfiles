import assert from "node:assert/strict";
import { test } from "node:test";
import { filterItems } from "./model.js";

test("filterItems matches words case-insensitively", () => {
  const items = [{ id: "1", label: "Alpha item" }, { id: "2", label: "Beta item" }];
  assert.deepEqual(filterItems(items, "alpha").map((i) => i.id), ["1"]);
  assert.equal(filterItems(items, "").length, 2);
});
