import assert from "node:assert/strict";
import { test } from "node:test";
import { summarize } from "./model.js";

test("summarize formats repo and branch", () => {
  assert.equal(summarize({ repo: "org/app", branch: "main" }), "org/app (main)");
  assert.equal(summarize(null), "");
});
