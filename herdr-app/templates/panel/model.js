// Pure logic for the __TITLE__ panel. No herdr or gpui imports.

export function summarize(info) {
  if (!info) return "";
  return `${info.repo} (${info.branch})`;
}
