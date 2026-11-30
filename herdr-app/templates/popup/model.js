// Pure logic for the __TITLE__ popup. No herdr or gpui imports.

export function filterItems(items, query) {
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => words.every((w) => it.label.toLowerCase().includes(w)));
}
