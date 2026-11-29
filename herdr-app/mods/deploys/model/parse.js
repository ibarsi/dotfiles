// Parses the `<!-- branch-deploy-status -->` bot comment into a source-neutral
// shape: { name, summary, targets: [{ name, status, waves, links, stages }] }.
// No imports, so it runs in the mod and under `node --test`.

const HEALTHY = new Set(["Healthy", "Ready", "Torn down"]);
export const isUnhealthy = (status) => !HEALTHY.has(status);
// Failed, not merely unhealthy: Progressing, Missing and Unknown are still settling.
export const isFailed = (status) => /degraded|fail|error|timed out/i.test(status ?? "");

const cleanStatus = (s) => s.replace(/^[^\p{L}]+/u, "").trim();
const stripBackticks = (s) => s.replace(/^`(.*)`$/, "$1");

function parseLinks(cell) {
  const out = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(cell))) out.push({ label: m[1], url: m[2] });
  return out;
}

function parseStageLine(line) {
  let m = /^-\s*(?:\d+\.\s*)?\[`([^`]+)`\]\(([^)]+)\)\s*\(([^)]+)\)/.exec(line);
  if (m) {
    const [, name, url, status] = m;
    const app = /https?:\/\/([^/]+)\/applications\/[^/]+\/([^/?#]+)/.exec(url);
    return { name, status: cleanStatus(status), app: app?.[2] ?? null, server: app?.[1] ?? null };
  }
  m = /^-\s*(?:\d+\.\s*)?([^[\n]+?)\s*\(([^)]+)\)/.exec(line);
  if (m) return { name: stripBackticks(m[1].trim()), status: cleanStatus(m[2]), app: null, server: null };
  return null;
}

function topLevelDetailsBlocks(body) {
  const tag = /<details[^>]*>|<\/details>/g;
  const blocks = [];
  let depth = 0, start = null, m;
  while ((m = tag.exec(body))) {
    if (m[0].startsWith("<details")) {
      if (depth === 0) start = tag.lastIndex;
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0 && start !== null) { blocks.push(body.slice(start, m.index)); start = null; }
    }
  }
  return blocks;
}

const stripNestedDetails = (s) => s.replace(/<details[^>]*>[\s\S]*?<\/details>/g, "");

function parseTargets(body) {
  const rows = [];
  const tableRow = /^\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*$/gm;
  let m;
  while ((m = tableRow.exec(body))) {
    const [, name, status, waves, , preview] = m;
    if (name === "Target" || /^:?-+:?$/.test(name)) continue;
    rows.push({ name: stripBackticks(name), status: cleanStatus(status), waves: waves.trim(), links: preview.trim() === "—" ? [] : parseLinks(preview) });
  }
  const raw = topLevelDetailsBlocks(body);
  const blocks = raw.map(stripNestedDetails);
  return rows.map((row, i) => ({ ...row, stages: (blocks[i] ?? "").split("\n").map(parseStageLine).filter(Boolean), issues: parseIssues(raw[i] ?? "") }));
}

function parseIssues(block) {
  return block.split("\n")
    .map((l) => /^-\s*⚠️\s*(.+)$/.exec(l)?.[1])
    .filter(Boolean)
    .map((t) => t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replaceAll("`", ""));
}

export function parseComment(body) {
  if (!body) return null;
  const title = /^###\s+Branch Deploy\s+—\s+(.+)$/m.exec(body);
  return { name: "Branch deploy", summary: title?.[1]?.trim() ?? "", targets: parseTargets(body) };
}

export function reconcileLive(target, apps, parentApp) {
  const live = (app) => (app ? apps[app] : undefined);
  const ok = (a) => live(a)?.health === "Healthy" && live(a)?.sync === "Synced";
  for (const s of target.stages) if (live(s.app)) s.status = live(s.app).sync === "Synced" ? live(s.app).health : `${live(s.app).health} · ${live(s.app).sync}`;
  const watched = [parentApp, ...target.stages.map((s) => s.app)].filter(Boolean);
  const converged = watched.length > 0 && target.stages.every((s) => s.app || !isUnhealthy(s.status)) && watched.every(ok);
  if (isFailed(target.status) && converged) target.status = "Healthy";
  if (converged && target.issues?.length) target.issues = [];
  const stuck = target.stages.filter((s) => live(s.app) && !ok(s.app)).map((s) => s.name);
  if (isFailed(target.status) && stuck.length) target.note = `Live ArgoCD confirms it: ${stuck.join(", ")} not Synced and Healthy`;
}

export function summarize(targets) {
  const bad = targets.filter((tg) => isFailed(tg.status)).length;
  if (!bad) return "✅ All targets healthy";
  return `❌ ${bad} of ${targets.length} target${targets.length === 1 ? "" : "s"} need attention`;
}

export const remoteNamespace = (target, pr) => (target === "platform" ? `bnk-pr-${pr}` : `${target}-pr-${pr}`);

export const remoteApp = (target, pr) =>
  target === "platform" ? `max1-dev-us-gcp-e4-bnk-pr-${pr}` : `max1-dev-us-gcp-e4-${target}-pr-${pr}`;

// ArgoCD conditions explaining why a sync cannot happen, clipped to 400 chars.
export const conditionLines = (data) =>
  (data?.status?.conditions ?? []).map(
    (c) => `${c.type}: ${c.message.length > 400 ? `${c.message.slice(0, 400)}…` : c.message}`,
  );
