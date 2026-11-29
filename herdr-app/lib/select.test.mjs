import assert from "node:assert/strict";
import { test } from "node:test";
import { clampSelection, moveSelection } from "./select.js";

test("moveSelection clamps at both ends and returns 0 on an empty list", () => {
  assert.equal(moveSelection(0, -1, 5), 0);
  assert.equal(moveSelection(0, 1, 5), 1);
  assert.equal(moveSelection(4, 1, 5), 4);
  assert.equal(moveSelection(3, -1, 5), 2);
  assert.equal(moveSelection(2, 1, 0), 0);
  assert.equal(moveSelection(0, -1, 0), 0);
});

test("clampSelection keeps index within bounds", () => {
  assert.equal(clampSelection(5, 3), 2);
  assert.equal(clampSelection(-1, 3), 0);
  assert.equal(clampSelection(2, 0), 0);
});
