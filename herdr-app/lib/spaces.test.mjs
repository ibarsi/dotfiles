import assert from "node:assert/strict";
import { test } from "node:test";
import { isRunning, machineOf, pickPane, spaceOf } from "./spaces.js";

test("machineOf extracts remote machine prefix or returns null", () => {
  assert.equal(machineOf("omen/x"), "omen");
  assert.equal(machineOf("x"), null);
  assert.equal(machineOf(null), null);
});

test("spaceOf resolves local and remote terminals", () => {
  assert.equal(spaceOf({ address: "t1", labels: { "herdr.space": "sp1" } }), "sp1");
  assert.equal(spaceOf({ address: "omen/t1", labels: { "herdr.space": "sp1" } }), "omen/sp1");
  assert.equal(spaceOf({ address: "t1", machine: "omen", labels: { "herdr.space": "sp1" } }), "omen/sp1");
  assert.equal(spaceOf({ address: "t1", labels: {} }), null);
});

test("isRunning checks live terminal, space, exact argv, and live agent", () => {
  const argv = ["bash", "-ic", "'claude' 'fix'; exec bash"];
  const terminals = [
    { state: "live", address: "omen/t1", labels: { "herdr.space": "sp1" }, argv },
  ];
  const agents = [{ address: "omen/t1" }];

  assert.equal(isRunning({ terminals, agents, spaceId: "omen/sp1", argv }), true);
  assert.equal(isRunning({ terminals, agents, spaceId: "omen/sp1", argv: ["bash", "-ic", "'claude' 'other'; exec bash"] }), false);
  assert.equal(isRunning({ terminals, agents: [], spaceId: "omen/sp1", argv }), false);
  assert.equal(isRunning({ terminals, agents, spaceId: "omen/sp2", argv }), false);
});

test("pickPane prefers cwd match and falls back to first terminal pane", () => {
  const panes = [
    { tab: "tab1", pane: "p0", terminal: false, cwd: "/work" },
    { tab: "tab1", pane: "p1", terminal: true, cwd: "/other" },
    { tab: "tab1", pane: "p2", terminal: true, cwd: "/work" },
    { tab: "tab2", pane: "p3", terminal: true, cwd: "/work" },
  ];
  assert.equal(pickPane({ panes, tabId: "tab1", cwd: "/work" })?.pane, "p2");
  assert.equal(pickPane({ panes, tabId: "tab1", cwd: "/missing" })?.pane, "p1");
  assert.equal(pickPane({ panes, tabId: "tab9", cwd: "/work" }), null);
});
