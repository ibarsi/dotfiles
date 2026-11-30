import assert from "node:assert/strict";
import { test } from "node:test";
import { APPS_SH, MGT_CONTEXTS, PICK_CONTEXT, parseApps, remoteApp } from "./argocd.js";

test("parseApps reads three-column kubectl output and skips short lines", () => {
  const out = "a  Healthy  Synced\nb  Degraded  OutOfSync\n\nbad line\nonlyone\n";
  assert.deepEqual(parseApps(out), {
    a: { health: "Healthy", sync: "Synced" },
    b: { health: "Degraded", sync: "OutOfSync" },
  });
});

test("remoteApp maps platform to bnk and other targets by name", () => {
  assert.equal(remoteApp("platform", 42), "max1-dev-us-gcp-e4-bnk-pr-42");
  assert.equal(remoteApp("docs", 42), "max1-dev-us-gcp-e4-docs-pr-42");
});

test("constants expose management context and shell snippets", () => {
  assert.equal(MGT_CONTEXTS, "mgt1-dev-us-gcp-e4");
  assert.ok(PICK_CONTEXT.includes("kubectl config get-contexts"));
  assert.ok(APPS_SH.startsWith(PICK_CONTEXT));
});
