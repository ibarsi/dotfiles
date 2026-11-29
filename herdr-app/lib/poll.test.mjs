import assert from "node:assert/strict";
import { test } from "node:test";
import { nextAction } from "./poll.js";

test("nextAction returns idle when hidden", () => {
  const state = { wasShown: false, key: "a", lastAttempt: 0, inFlight: false };
  assert.equal(nextAction(state, { shown: false, key: "a", now: 100000, every: 60000 }), "idle");
});

test("nextAction returns reset-fetch when opening", () => {
  const state = { wasShown: false, key: "a", lastAttempt: 99000, inFlight: false };
  assert.equal(nextAction(state, { shown: true, key: "a", now: 100000, every: 60000 }), "reset-fetch");
});

test("nextAction returns reset-fetch on key change", () => {
  const state = { wasShown: true, key: "a", lastAttempt: 99000, inFlight: false };
  assert.equal(nextAction(state, { shown: true, key: "b", now: 100000, every: 60000 }), "reset-fetch");
});

test("nextAction returns idle before interval elapses and fetch once it does", () => {
  const state = { wasShown: true, key: "a", lastAttempt: 10000, inFlight: false };
  assert.equal(nextAction(state, { shown: true, key: "a", now: 69999, every: 60000 }), "idle");
  assert.equal(nextAction(state, { shown: true, key: "a", now: 70000, every: 60000 }), "fetch");
});

test("nextAction returns idle while inFlight for the same key", () => {
  const state = { wasShown: true, key: "a", lastAttempt: 0, inFlight: true };
  assert.equal(nextAction(state, { shown: true, key: "a", now: 100000, every: 60000 }), "idle");
});

test("nextAction waits full interval after a failed attempt", () => {
  const state = { wasShown: true, key: "a", lastAttempt: 50000, inFlight: false };
  assert.equal(nextAction(state, { shown: true, key: "a", now: 51000, every: 60000 }), "idle");
});
