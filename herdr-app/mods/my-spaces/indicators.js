// PR and port indicators under each space row.
// Kept out of main.js so re-cloning Herdr's `spaces` mod only needs the few
// lines marked "indicators" there.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, panes, run, setShared, spaces, terminals } from "herdr";
import { launchAgent } from "./_lib/agents.js";
import { APPS_SH, MGT_CONTEXTS, parseApps, prApp } from "./_lib/argocd.js";
import { loginExec, openUrl } from "./_lib/exec.js";
import { isShown } from "./_lib/panel.js";
import { machineOf, spaceOf } from "./_lib/spaces.js";
import { alpha } from "./_lib/ui.js";
import { agentKey, liveDeploy, parseKeyLines, segments, summarize } from "./model.js";

const gh = (args, opts) => loginExec("gh", args, opts);
const loginSh = (args, opts) => loginExec("sh", args, opts);

const PR_EVERY = 60000;
const PORTS_EVERY = 5000;
const deployEnv = (n) => `max1-dev-pr-${n}`;

const PR_FRAGMENT = `fragment P on PullRequest {
  number url state isDraft reviewDecision mergeable
  author { login }
  mergeQueueEntry { state }
  reviews(last: 100) { nodes { author { login } submittedAt } }
  commits(last: 100) { nodes { commit { committedDate messageHeadline } } }
  head: commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
}`;

const ICON_SIZE = 14;
const ICONS = {
  "▲": ["deploy-success", "Deployment succeeded"],
  "△": ["deploy-pending", "Deployment pending or in progress"],
  "▼": ["deploy-failed", "Deployment failed"],
  "॥": ["deploy-inactive", "Deployment inactive"],
  "↯": ["merge-conflict", "Merge conflict — click to start a rebase"],
  "✓": ["approved", "Review approved"],
  "※": ["review-comment", "Changes requested or a new review since your last push"],
  "✗": ["ci-triage", "CI failed — click to start a CI triage"],
};

const KEYS_SH = `n=0; for d; do n=$((n+1)); (cd "$d" 2>/dev/null || exit
url=$(git remote get-url origin 2>/dev/null) || exit
if b=$(git rev-parse --abbrev-ref '@{u}' 2>/dev/null); then b=\${b#*/}; else b=$(git symbolic-ref --short -q HEAD) || exit; fi
echo "$n $url $b"); done`;

const PORTS_SH = `ps -e -o pid=,ppid= | awk '{print "P", $1, $2}'
if [ "$(uname -s)" = Darwin ]; then
  lsof -nP -iTCP -sTCP:LISTEN -Fpn 2>/dev/null | awk '/^p/ { pid = substr($0, 2) } /^n/ { n = split($0, a, ":"); print "L", pid, a[n] }'
else
  ss -ltnpH 2>/dev/null | awk '{n = split($4, a, ":"); port = a[n]
    while (match($0, /pid=[0-9]+/)) { print "L", substr($0, RSTART+4, RLENGTH-4), port; $0 = substr($0, RSTART+RLENGTH) }}'
fi`;

const REBASE_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "haiku", "/rebase"];
const TRIAGE_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "sonnet", "/ci-triage"];

async function checkDeployHealth(targets) {
  const byMachine = {};
  for (const [id, tg] of Object.entries(targets)) if (tg.pr) (byMachine[tg.machine ?? ""] ??= []).push([id, tg]);
  await Promise.all(Object.entries(byMachine).map(async ([machine, list]) => {
    try {
      const r = await loginSh(["-c", APPS_SH, "sh", MGT_CONTEXTS], { on: machine || null, cwd: list[0][1].cwd, timeout: 10000 });
      if (r.code !== 0) return;
      const apps = parseApps(r.stdout);
      for (const [id, tg] of list) {
        if (!prs[id]) continue;
        const parent = prApp(tg.pr);
        const mine = Object.entries(apps).filter(([n]) => n === parent || n.startsWith(`${parent}-`)).map(([, a]) => a);
        const glyph = liveDeploy(prs[id].deploy, mine);
        if (glyph !== prs[id].deploy) { prs[id].deploy = glyph; version++; }
      }
    } catch { /* machine away or no matching context */ }
  }));
}

const prs = {};
const prNums = {};
let ports = {};
const busy = { prs: 0, ports: 0 };
const STUCK = 120000;
const claim = (k) => { if (Date.now() - busy[k] < STUCK) return false; busy[k] = Date.now(); return true; };

const RETRY = 10000;
let prsNext = 0;
let version = 0;

let publishedTargets = "{}";
function publishTargets(targets) {
  const json = JSON.stringify(targets);
  if (json === publishedTargets) return;
  publishedTargets = json;
  setShared("spaces.info", targets);
}

export function startIndicators(cx) {
  if (checking()) return;
  busy.prs = busy.ports = 0;
  prsNext = 0;
  const tick = (cx) => {
    if (Date.now() >= prsNext) refreshPrs(cx);
    refreshPorts(cx);
  };
  tick(cx);
  cx.timer.every(PORTS_EVERY, tick);
  let seen = version;
  let seenAgents = agentKey(agents());
  cx.timer.every(1000, (cx) => {
    const now = agentKey(agents());
    if (seen !== version || seenAgents !== now) { seen = version; seenAgents = now; cx.notify(); }
  });
}

function spacePlaces() {
  const out = {}, tabSpace = {};
  for (const s of spaces()) for (const t of s.tabs ?? []) tabSpace[t.id] = s;
  for (const p of panes()) {
    const s = tabSpace[p.tab];
    if (s && p.terminal && p.cwd) (out[s.id] ??= []).push(JSON.stringify([s.machine ?? null, p.cwd]));
  }
  return out;
}

async function prKeys(places) {
  const byMachine = {};
  for (const pl of places) { const [on, cwd] = JSON.parse(pl); (byMachine[on ?? ""] ??= []).push([pl, cwd]); }
  const out = {}, failed = new Set();
  await Promise.all(Object.entries(byMachine).map(async ([on, list]) => {
    try {
      const r = await exec("sh", ["-c", KEYS_SH, "sh", ...list.map(([, cwd]) => cwd)], { on: on || null, timeout: 20000 });
      Object.assign(out, parseKeyLines(r.stdout, list));
    } catch { failed.add(on || null); }
  }));
  return { keyOf: out, failed };
}

function refreshPrs(cx) {
  if (!claim("prs")) return;
  prsNext = Date.now() + RETRY;
  cx.spawn(async () => {
    try {
      const places = spacePlaces();
      const all = [...new Set(Object.values(places).flat())];
      const { keyOf, failed } = await prKeys(all);
      const keys = [...new Set(Object.values(keyOf).filter(Boolean))];
      if (!keys.length) return;
      const args = [], decl = [], q = [];
      keys.forEach((k, i) => {
        const [slug, branch] = k.split(" ");
        const [owner, name] = slug.split("/");
        args.push("-f", `o${i}=${owner}`, "-f", `n${i}=${name}`, "-f", `b${i}=${branch}`);
        decl.push(`$o${i}: String!`, `$n${i}: String!`, `$b${i}: String!`);
        let block = `r${i}: repository(owner: $o${i}, name: $n${i}) { pullRequests(headRefName: $b${i}, first: 5, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { ...P } }`;
        if (prNums[k]) {
          args.push("-f", `e${i}=${deployEnv(prNums[k])}`);
          decl.push(`$e${i}: String!`);
          block += ` deployments(environments: [$e${i}], last: 1) { nodes { latestStatus { state } } }`;
        }
        q.push(block + " }");
      });
      const r = await gh(["api", "graphql", ...args, "-f", `query=query(${decl.join(", ")}) { ${q.join("\n")} } ${PR_FRAGMENT}`], { timeout: 30000 });
      if (r.code !== 0) return;
      const data = JSON.parse(r.stdout).data ?? {};
      const byKey = {};
      keys.forEach((k, i) => {
        byKey[k] = summarize(data[`r${i}`]);
        if (byKey[k]?.open) prNums[k] = byKey[k].num;
      });
      const targets = {};
      for (const [id, pls] of Object.entries(places)) {
        if (pls.some((pl) => failed.has(JSON.parse(pl)[0]))) continue;
        delete prs[id];
        const withSummary = pls.map((pl) => ({ key: keyOf[pl], s: byKey[keyOf[pl]] })).filter((f) => f.s);
        const pick = withSummary.find((f) => f.s.open) ?? withSummary[0];
        if (pick) prs[id] = pick.s;
        const anyPl = pls.find((pl) => keyOf[pl]);
        if (anyPl) {
          const [repo, branch] = keyOf[anyPl].split(" ");
          const [machine, cwd] = JSON.parse(anyPl);
          targets[id] = { repo, branch, pr: pick?.s.open ? pick.s.num : null, machine: machine || null, cwd };
        }
      }
      publishTargets(targets);
      checkDeployHealth(targets);
      prsNext = Date.now() + PR_EVERY;
    } catch {
      // Machine away, rate limit, gh missing: keep last values
    } finally {
      busy.prs = 0;
      version++;
    }
  });
}

function refreshPorts(cx) {
  if (!claim("ports")) return;
  cx.spawn(async () => {
    try {
      const shells = {};
      for (const t of terminals()) {
        const sp = spaceOf(t);
        if (t.state !== "live" || !t.pid || !sp) continue;
        const m = machineOf(sp) ?? "";
        (shells[m] ??= {})[t.pid] = sp;
      }
      const next = {};
      await Promise.all(Object.entries(shells).map(async ([m, shell]) => {
        let out;
        try { out = (await exec("sh", ["-c", PORTS_SH], { on: m || null, timeout: 10000 })).stdout; } catch { return; }
        const parent = {}, seen = {};
        const lines = out.split("\n").map((l) => l.split(" "));
        for (const [k, a, b] of lines) if (k === "P") parent[a] = b;
        for (const [k, pid, port] of lines) {
          if (k !== "L") continue;
          for (let p = pid; p && p !== "1" && p !== "0"; p = parent[p]) {
            if (shell[p]) { (seen[shell[p]] ??= new Set()).add(port); break; }
          }
        }
        for (const [id, set] of Object.entries(seen)) next[id] = [...set].sort((a, b) => a - b);
      }));
      ports = next;
    } finally {
      busy.ports = 0;
      version++;
    }
  });
}

export function indicators(id, t, indent) {
  const p = prs[id];
  const po = ports[id];
  if (!p && !po?.length) return null;
  const ci = { merged: t.mauve, queued: t.ansi6, failed: t.ansi1, running: t.ansi3, passed: t.ansi2 };
  const status = { "↯": t.peach, "✓": t.ansi2, "※": t.ansi4 };
  const deploy = { "▲": t.ansi2, "△": t.ansi3, "▼": t.ansi1 };
  const chip = (key, content, color) => {
    const tint = alpha(color, "2e");
    const el = div().id(`${key}-${id}`).flex_none().px(7).py(2).rounded(4).text_color(color).cursor_pointer();
    if (!tint) return el.hover((s) => s.bg(t.selected)).child(content);
    return el.border_1().border_color(alpha(color, "00"))
      .hover((s) => s.bg(tint).border_color(alpha(color, "73"))).child(content);
  };
  const iconChip = (key, state, color) => {
    const [name, label] = ICONS[state];
    return chip(key, svg(`mods/my-spaces/icons/${name}.svg`).size(ICON_SIZE).flex_none().text_color(color), color)
      .h(20).py(0).items_center().tooltip(label);
  };
  return h_flex().when(indent >= 8, (el) => el.pl(indent - 8)).when(indent < 8, (el) => el.ml(indent - 8)).pr(2).gap(6).items_center().text_size(11).text_color(t.dim)
    .when(Boolean(p), (el) => el.child(clickable(chip("pr", `#${p.num}`, ci[p.ci] ?? t.dim), (cx) => openUrl(cx, p.url))))
    .when(p?.ci === "failed", (el) => el.child(clickable(iconChip("triage", "✗", ci.failed).px(3).ml(-4), () => launchAgent({ spaceId: id, argv: TRIAGE_ARGV }))))
    .when(Boolean(po?.length), (el) => el.child(div().id(`ports-${id}`).pl(p ? 0 : 8).flex_shrink(1).min_w(0).truncate().child(`:${po.join(",")}`)))
    .child(div().flex_1())
    .when(Boolean(p), (el) => el
      .child(slot(p.comments && clickable(iconChip("comments", "※", status["※"]), (cx) => openPanel("pr-reviews", id, cx))))
      .child(slot(p.deploy && clickable(iconChip("deploy", p.deploy, deploy[p.deploy] ?? t.dim), (cx) => openPanel("deploys", id, cx))))
      .child(slot(p.status && (p.status === "↯"
        ? clickable(iconChip("status", p.status, status[p.status]), () => launchAgent({ spaceId: id, argv: REBASE_ARGV }))
        : iconChip("status", p.status, status[p.status])))));
}

function openPanel(mod, id, cx) {
  const active = spaces().find((s) => s.active)?.id;
  const show = () => { run("layout.select", { stack: "panel-body", child: mod }); run("layout.show", { id: "panel" }); };
  if (active === id) {
    if (isShown(mod)) run("layout.hide", { id: "panel" });
    else show();
    return;
  }
  run("space.select", { id });
  show();
  cx.timer.after(1100, () => show());
}

const clickable = (el, fn) => el
  .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
  .on_mouse_up("left", (_e, cx) => cx.stop_propagation())
  .on_click((_e, cx) => { cx.stop_propagation(); fn(cx); });

const SLOT = 24;
const slot = (el) => (el ? el.w(SLOT).px(0).flex().justify_center() : div().flex_none().w(SLOT));

export function agentBar(id, t) {
  const segs = segments(agents().filter((a) => a.space === id).map((a) => a.status));
  if (!segs.length) return null;
  return v_flex().absolute().left(0).top(6).bottom(6).w(3).gap(2)
    .children(segs.map((s) => div().flex_1().rounded(2).bg(t[s] ?? t.unknown)
      .when(s === "blocked", (el) => el.loop("opacity", { from: 1, to: 0.35, period: 1400 }))
      .when(s === "idle", (el) => el.opacity(0.5))));
}
