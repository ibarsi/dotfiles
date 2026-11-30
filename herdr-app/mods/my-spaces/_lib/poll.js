// GENERATED from herdr-app/lib/poll.js. Edit the source, then run mise run herdr-sync.
// Pure polling decision for side panels.
// state = { wasShown, key, lastAttempt, loading }

export function nextAction(state, { shown, key, now, every, resetOnShow = false }) {
  if (!shown) return "idle";
  if (key !== state.key) return "reset-fetch";
  if (state.loading) return "idle";
  if (!state.wasShown) return resetOnShow ? "reset-fetch" : "fetch";
  if (state.lastAttempt == null || now - state.lastAttempt >= every) return "fetch";
  return "idle";
}
