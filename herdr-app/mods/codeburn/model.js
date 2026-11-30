// Pure data shaping for the Code Burn panel: no herdr or gpui imports.
// Tested standalone with `node --test herdr-app/mods/codeburn/model.test.mjs`.

// Local calendar date (YYYY-MM-DD), not toISOString's UTC date.
export function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Built from toFixed: the runtime ignores toLocaleString's options.
export function money(n) {
  const [whole, cents] = (n ?? 0).toFixed(2).split(".");
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

// First match wins; device is a regex on the codeburn device name.
export const PERSONAL = [{ device: /MacBook/i, provider: "codex" }];

export const RANGES = [
  { label: "Today", period: "today" },
  { label: "7 days", period: "week" },
  { label: "30 days", period: "30days" },
  { label: "Month", period: "month" },
  { label: "All", period: "all" },
];

export function isPersonal(deviceName, provider) {
  return PERSONAL.some((p) => p.device.test(deviceName ?? "") && p.provider === provider);
}

export function providerOfModel(name) {
  const n = name ?? "";
  if (/gemini/i.test(n)) return "gemini";
  if (/grok/i.test(n)) return "grok";
  if (/opus|sonnet|haiku|fable|claude/i.test(n)) return "claude";
  if (/gpt|codex|o\d/i.test(n)) return "codex";
  return "other";
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function rangeFrom(period, today = new Date()) {
  if (period === "today") return dateKey(today);
  if (period === "week") return dateKey(addDays(today, -6));
  if (period === "30days") return dateKey(addDays(today, -29));
  if (period === "month") return dateKey(new Date(today.getFullYear(), today.getMonth(), 1));
  return "2000-01-01";
}

export function splitSpend(combinedDevices) {
  let work = 0;
  let personal = 0;
  const providers = new Set();
  for (const device of combinedDevices ?? []) {
    for (const pd of device.payload?.current?.providerDetails ?? []) {
      if (isPersonal(device.name, pd.id)) personal += pd.cost;
      else work += pd.cost;
      if (pd.cost > 0) providers.add(pd.id);
    }
  }
  return { work, personal, providers };
}

export function dailyWork(combinedDevices, days = 30, today = new Date()) {
  const series = new Array(days).fill(0);
  const indexByDate = new Map();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    indexByDate.set(dateKey(d), i);
  }
  let unclassified = 0;
  for (const device of combinedDevices ?? []) {
    for (const day of device.payload?.history?.daily ?? []) {
      const idx = indexByDate.get(day.date);
      if (idx === undefined) continue;
      let classifiedCost = 0;
      for (const m of day.topModels ?? []) {
        classifiedCost += m.cost;
        if (!isPersonal(device.name, providerOfModel(m.name))) series[idx] += m.cost;
      }
      const remainder = day.cost - classifiedCost;
      if (remainder > 0.005) {
        series[idx] += remainder;
        unclassified += remainder;
      }
    }
  }
  return { series, unclassified };
}

export function projectMonth(mtd, now = new Date()) {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dstAdjustMs = (monthStart.getTimezoneOffset() - now.getTimezoneOffset()) * 60000;
  const elapsedDays = Math.max(1, (now - monthStart - dstAdjustMs) / 86400000);
  return (mtd / elapsedDays) * daysInMonth;
}

export function tokens(n) {
  const v = n ?? 0;
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return `${v}`;
}

export const EXPORT_JQ = `
(.records | INDEX(.sessionId) | map_values(.provider)) as $providerBySession
| {
    projects: [.records | group_by(.project)[] | {project: .[0].project, cost: ([.[] | select(.provider as $p | ($personal | index($p)) | not) | .cost] | add // 0)}],
    sessions: [.sessions[] | select(($providerBySession[.sessionId] // "") as $p | ($personal | index($p)) | not) | {sessionId, cost}],
    recent: [.records[] | select((.timestamp >= $cutoff) and (.provider as $p | ($personal | index($p)) | not)) | {sessionId, cost}]
  }`;

export function agents(liveSessions, slim) {
  const sessionCostById = new Map((slim?.sessions ?? []).map((s) => [s.sessionId, s.cost]));
  const recentById = new Map();
  for (const r of slim?.recent ?? []) recentById.set(r.sessionId, (recentById.get(r.sessionId) ?? 0) + r.cost);
  return (liveSessions ?? []).map((s) => ({
    id: s.id,
    provider: s.provider,
    model: s.model,
    project: s.project,
    branch: s.branch,
    fill: s.contextWindow ? s.contextTokens / s.contextWindow : 0,
    idle: s.idleSeconds > 60,
    idleSeconds: s.idleSeconds,
    rate: (recentById.get(s.id) ?? 0) * 6,
    sessionCost: sessionCostById.get(s.id) ?? 0,
  }));
}

export function repoTotals(slim) {
  const totals = new Map();
  for (const p of slim?.projects ?? []) {
    const name = p.project.split("/").filter(Boolean).pop();
    totals.set(name, (totals.get(name) ?? 0) + p.cost);
  }
  return totals;
}

// Merge local uncapped export repo totals with remote devices' topProjects, and
// extract non-personal live sessions across all devices.
export function mergeDeviceRepos(slim, rangeDevices) {
  const repos = repoTotals(slim ?? { projects: [] });
  for (const d of rangeDevices ?? []) {
    if (d.local) continue;
    for (const p of d.payload?.current?.topProjects ?? []) {
      repos.set(p.name, (repos.get(p.name) ?? 0) + p.cost);
    }
  }
  return repos;
}

export function mergeLiveSessions(rangeDevices) {
  return (rangeDevices ?? []).flatMap((d) =>
    (d.payload?.liveSessions?.sessions ?? []).filter((s) => !isPersonal(d.name, s.provider)),
  );
}

export function mergeCurrent(combinedDevices) {
  const totals = { cost: 0, calls: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  const models = new Map();
  const projects = new Map();
  const branches = new Map();
  const unpriced = new Set();
  let hitWeightedSum = 0;
  let hitWeightTotal = 0;
  for (const device of combinedDevices ?? []) {
    const c = device.payload?.current ?? {};
    totals.cost += c.cost ?? 0;
    totals.calls += c.calls ?? 0;
    totals.inputTokens += c.inputTokens ?? 0;
    totals.outputTokens += c.outputTokens ?? 0;
    totals.cacheReadTokens += c.cacheReadTokens ?? 0;
    totals.cacheWriteTokens += c.cacheWriteTokens ?? 0;
    const deviceTokens = (c.inputTokens ?? 0) + (c.outputTokens ?? 0) + (c.cacheReadTokens ?? 0) + (c.cacheWriteTokens ?? 0);
    if (deviceTokens > 0 && typeof c.cacheHitPercent === "number") {
      hitWeightedSum += c.cacheHitPercent * deviceTokens;
      hitWeightTotal += deviceTokens;
    }
    for (const m of c.topModels ?? []) {
      const row = models.get(m.name) ?? { name: m.name, calls: 0, cost: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
      row.calls += m.calls ?? 0;
      row.cost += m.cost ?? 0;
      row.inputTokens += m.inputTokens ?? 0;
      row.outputTokens += m.outputTokens ?? 0;
      row.cacheReadTokens += m.cacheReadTokens ?? 0;
      row.cacheWriteTokens += m.cacheWriteTokens ?? 0;
      models.set(m.name, row);
    }
    for (const p of c.topProjects ?? []) {
      const row = projects.get(p.name) ?? { name: p.name, sessions: 0, cost: 0 };
      row.sessions += p.sessions ?? 0;
      row.cost += p.cost ?? 0;
      projects.set(p.name, row);
    }
    for (const b of c.byBranch ?? []) {
      const row = branches.get(b.branch) ?? { branch: b.branch, cost: 0, calls: 0, sessions: 0 };
      row.cost += b.cost ?? 0;
      row.calls += b.calls ?? 0;
      row.sessions += b.sessions ?? 0;
      branches.set(b.branch, row);
    }
    for (const u of c.unpricedModels ?? []) unpriced.add(typeof u === "string" ? u : (u.name ?? u.model ?? ""));
  }
  return {
    ...totals,
    cacheHitPercent: hitWeightTotal > 0 ? hitWeightedSum / hitWeightTotal : 0,
    topModels: [...models.values()].sort((a, b) => b.cost - a.cost),
    topProjects: [...projects.values()].sort((a, b) => b.cost - a.cost),
    byBranch: [...branches.values()],
    unpricedModels: [...unpriced],
  };
}

export function stripPersonal(combinedDevices) {
  return (combinedDevices ?? []).map((device) => {
    const c = device.payload?.current;
    if (!c) return device;
    const removed = (c.providerDetails ?? []).filter((pd) => isPersonal(device.name, pd.id));
    if (!removed.length) return device;
    const sub = (field) => removed.reduce((s, pd) => s + (pd[field] ?? 0), 0);
    return {
      ...device,
      payload: {
        ...device.payload,
        current: {
          ...c,
          providerDetails: (c.providerDetails ?? []).filter((pd) => !isPersonal(device.name, pd.id)),
          topModels: (c.topModels ?? []).filter((m) => !isPersonal(device.name, providerOfModel(m.name))),
          cost: (c.cost ?? 0) - sub("cost"),
          calls: (c.calls ?? 0) - sub("calls"),
          inputTokens: (c.inputTokens ?? 0) - sub("inputTokens"),
          outputTokens: (c.outputTokens ?? 0) - sub("outputTokens"),
          cacheReadTokens: (c.cacheReadTokens ?? 0) - sub("cacheReadTokens"),
        },
      },
    };
  });
}

export const RANK_COLORS = ["red", "peach", "yellow", "green", "teal", "sky", "sapphire", "lavender", "mauve", "pink"];

export function modelBreakdown(models, totalCost) {
  const pct = (cost) => (totalCost > 0 ? (cost / totalCost) * 100 : 0);
  const shown = models.slice(0, RANK_COLORS.length).map((m, i) => ({ name: m.name, cost: m.cost ?? 0, color: RANK_COLORS[i], percent: pct(m.cost ?? 0) }));
  const shownCost = shown.reduce((s, m) => s + m.cost, 0);
  const restCost = models.slice(RANK_COLORS.length).reduce((s, m) => s + (m.cost ?? 0), 0);
  const otherCost = restCost + Math.max(0, totalCost - shownCost - restCost);
  if (otherCost > 0.005) shown.push({ name: "Other", cost: otherCost, color: null, percent: pct(otherCost) });
  return shown;
}

export function accuracyNotes({ providers, unpriced, unclassified }) {
  const notes = [];
  if (providers?.has("gemini")) notes.push("Gemini: Carbon and Hydrogen use verified Vertex rates; Neon uses a blended standard/priority rate; Argon, 3.8 Flash and Flash Lite mix standard/priority traffic under one model name, so those use reference-only rates.");
  if (providers?.has("pi")) notes.push("Pi can keep agent-recorded costs that the overrides don't reprice.");
  if (providers?.has("grok build") || providers?.has("grok")) notes.push("Grok is priced at codeburn defaults; no Vertex override yet.");
  if (unpriced?.length) notes.push(`No price for: ${unpriced.join(", ")}`);
  if (unclassified > 0.005) notes.push(`${money(unclassified)} of daily spend couldn't be split by model (top-5 cap); counted as work.`);
  return notes;
}

export const DEFAULT_BRANCHES = new Set(["main", "master"]);

function repoName(repo) {
  return (repo ?? "").split("/").filter(Boolean).pop() ?? "";
}

export function buildSpaces({ targets, activeId, byBranch, agents, repos, rangeCost }) {
  const targetEntries = Object.entries(targets ?? {});
  const claudeCostByBranch = new Map((byBranch ?? []).map((b) => [b.branch, b.cost]));

  const reposByBranch = new Map();
  for (const [, t] of targetEntries) {
    if (!reposByBranch.has(t.branch)) reposByBranch.set(t.branch, new Set());
    reposByBranch.get(t.branch).add(repoName(t.repo));
  }

  const groups = new Map();
  for (const [id, t] of targetEntries) {
    const key = `${repoName(t.repo)}::${t.branch}`;
    (groups.get(key) ?? groups.set(key, []).get(key)).push({ id, ...t });
  }

  const rowsById = new Map();
  for (const members of groups.values()) {
    const activeMember = members.find((m) => m.id === activeId);
    const rep = activeMember ?? members[0];
    const name = repoName(rep.repo);
    const shared = DEFAULT_BRANCHES.has(rep.branch) || (reposByBranch.get(rep.branch)?.size ?? 0) > 1;
    const cwdNames = new Set(members.map((m) => repoName(m.cwd)));
    rowsById.set(rep.id, { id: rep.id, repo: name, cwdNames, branch: rep.branch, active: Boolean(activeMember), shared, agents: [], rate: 0, cost: 0, claudeCost: 0, liveCost: 0 });
  }

  let other = null;
  let live = 0;
  let rate = 0;
  for (const a of agents ?? []) {
    live += 1;
    rate += a.rate;
    const row = [...rowsById.values()].find((r) => r.branch === a.branch && (r.repo === a.project || r.cwdNames.has(a.project)));
    if (row) {
      row.agents.push(a);
      row.rate += a.rate;
    } else {
      other ??= { id: "other", repo: "Other (no space)", branch: null, active: false, shared: false, agents: [], rate: 0, cost: 0, claudeCost: 0, liveCost: 0 };
      other.agents.push(a);
      other.rate += a.rate;
      other.cost += a.sessionCost;
    }
  }

  for (const row of rowsById.values()) {
    if (row.shared) {
      row.cost = repos?.get(row.repo) ?? 0;
    } else {
      row.claudeCost = claudeCostByBranch.get(row.branch) ?? 0;
      row.liveCost = row.agents.filter((a) => a.provider !== "claude").reduce((sum, a) => sum + a.sessionCost, 0);
      row.cost = row.claudeCost + row.liveCost;
    }
  }

  const all = [...rowsById.values()];
  const activeRows = all.filter((r) => r.active);
  const restRows = all.filter((r) => !r.active);

  const quiet = { count: 0, cost: 0, rows: [] };
  const kept = [];
  for (const row of restRows) {
    if (row.agents.length === 0 && row.cost <= 0.005) continue;
    if (row.agents.length === 0 && row.cost < 0.02 * (rangeCost ?? 0)) {
      quiet.count += 1;
      quiet.cost += row.cost;
      quiet.rows.push(row);
    } else {
      kept.push(row);
    }
  }

  kept.sort((a, b) => {
    const aHas = a.agents.length > 0;
    const bHas = b.agents.length > 0;
    if (aHas !== bHas) return aHas ? -1 : 1;
    return aHas ? b.rate - a.rate : b.cost - a.cost;
  });

  return { rows: [...activeRows, ...kept], quiet, other, live, rate };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function monthName(d) {
  return MONTH_NAMES[d.getMonth()];
}

export function shortDate(d) {
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}
