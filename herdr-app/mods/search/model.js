// Matching core for the search popup. No herdr or gpui imports.
// Tested with `node --test herdr-app/mods/search/model.test.mjs`.

export const FIELDS = ["name", "cwd", "screen", "scrollback"];

export function words(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function bestField(entry, word) {
  for (let rank = 0; rank < FIELDS.length; rank++) {
    const text = entry[FIELDS[rank]] ?? "";
    const at = text.toLowerCase().indexOf(word);
    if (at !== -1) return { field: FIELDS[rank], rank, at };
  }
  return null;
}

export function snippet(text, word, width = 120) {
  if (!text) return null;
  const w = word.toLowerCase();
  for (const line of text.split("\n")) {
    const at = line.toLowerCase().indexOf(w);
    if (at !== -1) return clip(line, at, word.length, width);
  }
  return null;
}

function clip(line, at, len, width) {
  if (line.length <= width) return { line, at, len };
  const half = Math.floor((width - len) / 2);
  let start = Math.max(0, at - half);
  const end = Math.min(line.length, start + width);
  start = Math.max(0, end - width);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < line.length ? "…" : "";
  return { line: prefix + line.slice(start, end) + suffix, at: at - start + prefix.length, len };
}

export function match(entry, query) {
  const ws = words(query);
  if (ws.length === 0) return null;
  let worst = null;
  let worstWord = null;
  for (const w of ws) {
    const found = bestField(entry, w);
    if (!found) return null;
    if (!worst || found.rank > worst.rank) {
      worst = found;
      worstWord = w;
    }
  }
  const text = entry[worst.field] ?? "";
  const snip = snippet(text, worstWord) ?? { line: text.slice(0, 120), at: 0, len: 0 };
  return { address: entry.address, field: worst.field, rank: worst.rank, line: snip.line, at: snip.at, len: snip.len };
}

export function search(entries, query) {
  if (words(query).length === 0) {
    return entries.map((e) => ({ address: e.address, field: FIELDS[0], rank: 0, line: e.name, at: 0, len: 0 }));
  }
  return entries.map((e) => match(e, query)).filter(Boolean).sort((a, b) => a.rank - b.rank);
}

export function lineKind(line) {
  const s = line.trim();
  if (/^\+(?!\+\+)/.test(s)) return "add";
  if (/^-(?!--)/.test(s)) return "remove";
  if (s.startsWith("➜") || /^[$#]\s/.test(s)) return "prompt";
  if (/error|fail|✗|✖/i.test(s)) return "error";
  if (/^ok\b|success|✓/i.test(s)) return "ok";
  return null;
}
