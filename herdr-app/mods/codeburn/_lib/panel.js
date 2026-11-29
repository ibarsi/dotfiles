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
  const panel = findNode(root, "panel");
  return findNode(root, "panel-body")?.active === modId && panel?.hidden !== true;
}

export function spaceInfo() {
  const id = spaces().find((s) => s.active)?.id;
  if (!id) return null;
  return (shared("spaces.info") ?? {})[id] ?? null;
}

export function createPoller({ modId, shown, every, key, fetch, onReset, onLoadingChange }) {
  const checkShown = shown ?? (() => isShown(modId));
  const state = {
    wasShown: false,
    key: undefined,
    lastAttempt: null,
    inFlight: false,
    loading: false,
    reqId: 0,
  };

  function runFetch(cx, k) {
    const id = ++state.reqId;
    state.inFlight = true;
    state.loading = true;
    onLoadingChange?.(true);
    cx.notify();
    const isCurrent = () => id === state.reqId && key() === k;
    cx.spawn(async (cx) => {
      try {
        await fetch(cx, k, isCurrent);
      } finally {
        state.lastAttempt = Date.now();
        if (id === state.reqId) {
          state.inFlight = false;
          state.loading = false;
          onLoadingChange?.(false);
        }
        cx.notify();
      }
    });
  }

  function tick(cx) {
    const vis = checkShown();
    const k = key();
    const action = nextAction(state, { shown: vis, key: k, now: Date.now(), every });
    const visChanged = vis !== state.wasShown;
    state.wasShown = vis;
    if (action === "reset-fetch") {
      state.key = k;
      onReset?.(k, cx);
      if (k !== null && k !== undefined) runFetch(cx, k);
      else {
        state.reqId++;
        state.inFlight = false;
        state.loading = false;
        onLoadingChange?.(false);
        cx.notify();
      }
    } else if (action === "fetch") {
      if (k !== null && k !== undefined) runFetch(cx, k);
    }
    if (visChanged) cx.notify();
  }

  function refresh(cx, { reset = false } = {}) {
    const k = key();
    state.key = k;
    if (reset) onReset?.(k, cx);
    if (k !== null && k !== undefined) runFetch(cx, k);
  }

  return { tick, refresh, state };
}
