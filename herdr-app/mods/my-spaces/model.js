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

export function summarize(repo, source) {
  const sourceName = source.toLowerCase();
  const nodes = (repo?.pullRequests?.nodes ?? []).filter((pr) => {
    const head = pr.headRepository?.nameWithOwner;
    // GitHub can omit the source repository after it is deleted.
    return (head ?? (pr.isCrossRepository ? "" : repo.nameWithOwner))?.toLowerCase() === sourceName;
  });
  const p = nodes.find((n) => n.state === "OPEN") ?? nodes[0];
  if (!p) return null;
  const ci = p.state === "MERGED"
    ? "merged"
    : p.mergeQueueEntry
      ? "queued"
      : p.isDraft
        ? ""
        : CI[p.head.nodes[0]?.commit.statusCheckRollup?.state ?? ""] ?? "";
  const result = { repo: repo.nameWithOwner, num: p.number, url: p.url, ci, open: p.state === "OPEN" };
  if (!result.open) return result;
  const deploy = DEPLOY[repo.deployments?.nodes?.[0]?.latestStatus?.state ?? ""] ?? "";
  return { ...result, status: prStatus(p), comments: hasComments(p), deploy };
}

export function parseKeyLines(stdout, list) {
  const slug = (url) => /(?:^|[@/])github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?$/i.exec(url)?.[1];
  const out = {};
  for (const line of (stdout ?? "").split("\n")) {
    const [index, branch, originUrl, upstreamUrl, trackingUrl] = line.split(" ");
    const place = list[Number(index) - 1]?.[0];
    const origin = slug(originUrl);
    if (!place || !branch || !origin) continue;
    const source = slug(trackingUrl) ?? origin;
    const upstream = slug(upstreamUrl);
    const repos = [origin];
    for (const repo of [upstream, source]) {
      if (repo && !repos.some((base) => base.toLowerCase() === repo.toLowerCase())) repos.push(repo);
    }
    out[place] = [source, branch, ...repos];
  }
  return out;
}
