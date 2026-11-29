// GENERATED from herdr-app/lib/poll.js. Edit the source, then run mise run herdr-sync.
// Pure polling decision logic for side panels.
// state = { wasShown, key, lastAttempt, inFlight }

export function nextAction(state, { shown, key, now, every }) {
  if (!shown) return "idle";
  if (key !== state.key) return "reset-fetch";
  if (state.inFlight) return "idle";
  if (!state.wasShown) return "reset-fetch";
  if (state.lastAttempt == null || now - state.lastAttempt >= every) return "fetch";
  return "idle";
}
