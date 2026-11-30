// GENERATED from herdr-app/lib/panel.js. Edit the source, then run mise run herdr-sync.
// Shared panel visibility, active space info, and polling helpers.
import { layout, shared, spaces } from "herdr";
import { nextAction } from "./poll.js";

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function isShown(modId) {
  const root = layout();
  return findNode(root, "panel-body")?.active === modId && findNode(root, "panel")?.hidden !== true;
}

export const activeSpace = () => spaces().find((s) => s.active) ?? null;

// The active space's entry in the map that my-spaces/indicators.js publishes:
// { repo, branch, pr, machine, cwd }, or null.
export function spaceInfo() {
  const id = activeSpace()?.id;
  return id ? ((shared("spaces.info") ?? {})[id] ?? null) : null;
}

// Fetches while panel `modId` is shown: on open, on a key change and every
// `every` ms. A null key fetches nothing. `fetch(cx, key, isCurrent)` must
// check isCurrent() before it writes state, so a late result for an old key
// is dropped. A failed fetch still waits `every` ms. Read `poller.state.loading`.
// onReset(key, cx) runs on a key change, or on every open with resetOnShow.
export function createPoller({ modId, every, key, fetch, onReset, resetOnShow = false }) {
  const state = { wasShown: false, key: undefined, lastAttempt: null, loading: false, reqId: 0 };

  function run(cx, k) {
    const id = ++state.reqId;
    if (k == null) {
      state.loading = false;
      return;
    }
    state.loading = true;
    const isCurrent = () => id === state.reqId && key() === k;
    cx.spawn(async (cx) => {
      try {
        await fetch(cx, k, isCurrent);
      } finally {
        state.lastAttempt = Date.now();
        if (id === state.reqId) state.loading = false;
        cx.notify();
      }
    });
  }

  function tick(cx) {
    const shown = isShown(modId);
    const k = key();
    const action = nextAction(state, { shown, key: k, now: Date.now(), every, resetOnShow });
    const changed = shown !== state.wasShown;
    state.wasShown = shown;
    if (action === "reset-fetch") {
      state.key = k;
      onReset?.(k, cx);
      run(cx, k);
    } else if (action === "fetch") run(cx, k);
    if (changed || action !== "idle") cx.notify();
  }

  function refresh(cx, { reset = false } = {}) {
    const k = key();
    state.key = k;
    if (reset) onReset?.(k, cx);
    run(cx, k);
    cx.notify();
  }

  return { tick, refresh, state };
}
