// GENERATED from herdr-app/lib/select.js. Edit the source, then run mise run herdr-sync.
// Pure selection index logic for filterable popup lists.

export function clampSelection(index, count) {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(index, count - 1));
}

// Moves by delta and wraps past either end.
export function moveSelection(index, delta, count) {
  if (count <= 0) return 0;
  return (((index + delta) % count) + count) % count;
}
