// GENERATED from herdr-app/lib/format.js. Edit the source, then run mise run herdr-sync.
// Shared formatting helpers. Avoid toLocale* with options because gpui-shell
// ignores Intl format options.

export function relTime(ms, now = Date.now()) {
  const ts = typeof ms === "string" ? Date.parse(ms) : ms;
  if (!Number.isFinite(ts)) return "";
  const sec = Math.max(0, Math.floor((now - ts) / 1000));
  if (sec < 1) return "just now";
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Local calendar date (YYYY-MM-DD), not toISOString's UTC date.
export function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function money(n) {
  const [whole, cents] = (n ?? 0).toFixed(2).split(".");
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}
