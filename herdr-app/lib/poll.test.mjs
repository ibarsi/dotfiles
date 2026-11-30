import assert from "node:assert/strict";
import { test } from "node:test";
import { nextAction } from "./poll.js";

const at = (over) => ({ wasShown: true, key: "a", lastAttempt: 99000, loading: false, ...over });
const opts = (over) => ({ shown: true, key: "a", now: 100000, every: 60000, ...over });

test("hidden is idle", () => {
  assert.equal(nextAction(at({ wasShown: false }), opts({ shown: false })), "idle");
});

test("opening fetches and keeps state by default", () => {
  assert.equal(nextAction(at({ wasShown: false }), opts()), "fetch");
});

test("opening resets when resetOnShow is set", () => {
  assert.equal(nextAction(at({ wasShown: false }), opts({ resetOnShow: true })), "reset-fetch");
});

test("opening during a fetch waits for it", () => {
  assert.equal(nextAction(at({ wasShown: false, loading: true }), opts()), "idle");
});

test("key change resets, even during a fetch", () => {
  assert.equal(nextAction(at({ loading: true }), opts({ key: "b" })), "reset-fetch");
});

test("fetches again only after the interval", () => {
  const state = at({ lastAttempt: 10000 });
  assert.equal(nextAction(state, opts({ now: 69999 })), "idle");
  assert.equal(nextAction(state, opts({ now: 70000 })), "fetch");
});

test("a failed attempt also waits the full interval", () => {
  assert.equal(nextAction(at({ lastAttempt: 50000 }), opts({ now: 51000 })), "idle");
});

test("never attempted fetches", () => {
  assert.equal(nextAction(at({ lastAttempt: null }), opts()), "fetch");
});
