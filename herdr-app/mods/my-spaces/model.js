// Pure PR/deploy/agent status helpers for my-spaces indicators.
// No herdr or gpui imports. Tested with `node --test herdr-app/mods/my-spaces/model.test.mjs`.

const CI = { FAILURE: "failed", ERROR: "failed", PENDING: "running", EXPECTED: "running", SUCCESS: "passed" };
const DEPLOY = { SUCCESS: "▲", IN_PROGRESS: "△", QUEUED: "△", PENDING: "△", WAITING: "△", FAILURE: "▼", ERROR: "▼", INACTIVE: "॥" };

export function prStatus(pr) {
  if (pr.mergeQueueEntry) return "";
  if (pr.mergeable === "CONFLICTING") return "↯";
  if (pr.reviewDecision === "APPROVED") return "✓";
  return "";
}

export function hasComments(pr) {
  if (pr.mergeQueueEntry || pr.reviewDecision === "APPROVED") return false;
  if (pr.reviewDecision === "CHANGES_REQUESTED") return true;
  const me = pr.author?.login;
  const push = pr.commits.nodes.map((c) => c.commit).filter((c) => !/^Merge /.test(c.messageHeadline))
    .map((c) => c.committedDate).sort().pop() ?? "";
  return pr.reviews.nodes.some((v) => v.author?.login !== me && v.submittedAt > push);
}

const URGENCY = ["blocked", "done", "working", "idle"];
const rank = (s) => (URGENCY.includes(s) ? URGENCY.indexOf(s) : URGENCY.length);
export const segments = (statuses) => [...statuses].sort((a, b) => rank(a) - rank(b)).slice(0, 4);

export const agentKey = (list) => list.map((a) => `${a.space}:${a.status}`).join(",");

export function argoGlyph(app) {
  if (!app) return null;
  if (app.health === "Degraded") return "▼";
  if (app.health === "Suspended" || app.health === "Missing") return "॥";
  if (app.health === "Progressing" || app.sync === "OutOfSync") return "△";
  if (app.health === "Healthy" && app.sync === "Synced") return "▲";
  return null;
}

export function liveDeploy(gh, apps) {
  if (gh === "॥" || !apps.length) return gh;
  const glyphs = apps.map(argoGlyph);
  if (glyphs.includes("▼")) return "▼";
  if (glyphs.includes(null)) return gh;
  return ["॥", "△"].find((g) => glyphs.includes(g)) ?? "▲";
}

export function summarize(repo) {
  const nodes = repo?.pullRequests?.nodes ?? [];
  const p = nodes.find((n) => n.state === "OPEN") ?? nodes[0];
  if (!p) return null;
  const ci = p.state === "MERGED"
    ? "merged"
    : p.mergeQueueEntry
      ? "queued"
      : p.isDraft
        ? ""
        : CI[p.head.nodes[0]?.commit.statusCheckRollup?.state ?? ""] ?? "";
  if (p.state !== "OPEN") return { num: p.number, url: p.url, ci, open: false };
  const deploy = DEPLOY[repo.deployments?.nodes?.[0]?.latestStatus?.state ?? ""] ?? "";
  return { num: p.number, url: p.url, ci, open: true, status: prStatus(p), comments: hasComments(p), deploy };
}

export function parseKeyLines(stdout, list) {
  const out = {};
  for (const line of (stdout ?? "").split("\n")) {
    const m = /^(\d+) \S*github\.com[:/]([^/\s]+)\/(\S+?)(?:\.git)? (\S+)$/.exec(line);
    if (m && list[m[1] - 1]) out[list[m[1] - 1][0]] = `${m[2]}/${m[3]} ${m[4]}`;
  }
  return out;
}
