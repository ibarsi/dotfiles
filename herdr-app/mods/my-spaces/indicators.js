// PR and port indicators under each space row, ported from herdr/herdr-sidebar-feed.
// Kept out of main.js so re-cloning Herdr's `spaces` mod only needs the few lines
// marked "indicators" there (herdr-update merges them automatically).
//
// Line under the space name: #PR (coloured by CI, grey while a draft, teal in the merge
// queue) and listening ports on the left; the comments, deploy and review/merge status
// icons (model.js), each in its own column, on the right.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, exec, panes, run, setShared, spaces, terminals } from "herdr";
import { launchAgent } from "./_lib/agents.js";
import { APPS_SH, MGT_CONTEXTS, parseApps, remoteApp } from "./_lib/argocd.js";
import { loginExec, openUrl } from "./_lib/exec.js";
import { activeSpace, isShown } from "./_lib/panel.js";
import { machineOf, spaceOf } from "./_lib/spaces.js";
import { alpha } from "./_lib/ui.js";
import { agentKey, liveDeploy, parseKeyLines, segments, summarize } from "./model.js";

const gh = (args, opts) => loginExec("gh", args, opts);
const loginSh = (args, opts) => loginExec("sh", args, opts);

const PR_EVERY = 60000;
const PORTS_EVERY = 5000;
// GitHub environment each PR deploys to. Looked up by environment, not commit,
// because rebasing orphans the deployed SHA.
const deployEnv = (n) => `max1-dev-pr-${n}`;

const PR_FRAGMENT = `fragment P on PullRequest {
  number url state isDraft reviewDecision mergeable
  headRepository { nameWithOwner }
  isCrossRepository
  author { login }
  mergeQueueEntry { state }
  reviews(last: 100) { nodes { author { login } submittedAt } }
  commits(last: 100) { nodes { commit { committedDate messageHeadline } } }
  head: commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
}`;

// Glyphs remain internal status keys; all visible status art uses the same SVG grid.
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

// Emit the branch and the Git remotes for each checkout. Use the tracking branch
// if it exists. Batch the lookups in one exec per machine.
const KEYS_SH = `n=0; for d; do n=$((n+1)); (cd "$d" 2>/dev/null || exit
origin=$(git remote get-url origin 2>/dev/null) || exit
upstream=$(git remote get-url upstream 2>/dev/null) || upstream=-
tracking=-
if b=$(git rev-parse --abbrev-ref '@{u}' 2>/dev/null); then
  remote=\${b%%/*}
  if [ "$remote" != origin ]; then tracking=$(git remote get-url "$remote" 2>/dev/null) || tracking=-; fi
  b=\${b#*/}
else
  b=$(git symbolic-ref --short -q HEAD) || exit
fi
printf '%s %s %s %s %s\\n' "$n" "$b" "$origin" "$upstream" "$tracking"); done`;

// "P <pid> <ppid>" per process, "L <pid> <port>" per listening TCP socket.
// ss is Linux-only and Omarchy ships no lsof; macOS ships no ss.
const PORTS_SH = `ps -e -o pid=,ppid= | awk '{print "P", $1, $2}'
if [ "$(uname -s)" = Darwin ]; then
  lsof -nP -iTCP -sTCP:LISTEN -Fpn 2>/dev/null | awk '/^p/ { pid = substr($0, 2) } /^n/ { n = split($0, a, ":"); print "L", pid, a[n] }'
else
  ss -ltnpH 2>/dev/null | awk '{n = split($4, a, ":"); port = a[n]
    while (match($0, /pid=[0-9]+/)) { print "L", substr($0, RSTART+4, RLENGTH-4), port; $0 = substr($0, RSTART+RLENGTH) }}'
fi`;

// The conflict icon and the red CI magnifier split one of these into the space's shown
// tab without switching to it (launchAgent skips a second click while it runs).
const REBASE_ARGV = ["agy", "--dangerously-skip-permissions", "--model", "gemini-4-hydrogen", "--effort", "medium", "-i", "/rebase"];
const TRIAGE_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "sonnet", "/ci-triage"];

// GitHub's own Deployment status is a one-time record from whatever workflow run last
// touched it: it never moves again once that run finishes, even after a manual
// `argocd app sync` retry or a later unrelated deploy. ArgoCD is the truth, same as
// deploys' reconcileLive: the icon follows live sync/health for the PR's branch-deploy
// apps (parent and child stages) whenever they can be reached. One `kubectl get
// applications` list per machine covers every open PR's deploy icon.
async function checkDeployHealth(targets) {
  const byMachine = {};
  for (const [id, tg] of Object.entries(targets)) if (tg.pr) (byMachine[tg.machine ?? ""] ??= []).push([id, tg]);
  await Promise.all(Object.entries(byMachine).map(async ([machine, list]) => {
    try {
      const r = await loginSh(["-c", APPS_SH, "sh", MGT_CONTEXTS], { on: machine, cwd: list[0][1].cwd, timeout: 10000 });
      if (r.code !== 0) return;
      const apps = parseApps(r.stdout);
      for (const [id, tg] of list) {
        if (!prs[id]) continue;
        const parent = remoteApp("platform", tg.pr);
        const mine = Object.entries(apps).filter(([n]) => n === parent || n.startsWith(`${parent}-`)).map(([, a]) => a);
        const glyph = liveDeploy(prs[id].deploy, mine);
        if (glyph !== prs[id].deploy) { prs[id].deploy = glyph; version++; }
      }
    } catch { /* machine away or no matching context */ }
  }));
}

// Module scope on purpose, against the usual "state in init" rule: the app can start
// this mod more than once (a layout switch plus a layout file rewrite), and a discarded
// instance's tasks notify a view nobody sees. So each view polls `version` and repaints
// itself, and a new view takes over any refresh a discarded one left marked busy.
const prs = {};
const prNums = {};
let ports = {};
// When each refresh started. A remote exec can hang past its timeout, so a refresh
// older than STUCK no longer blocks the next one.
const busy = { prs: 0, ports: 0 };
const STUCK = 120000;
const claim = (k) => { if (Date.now() - busy[k] < STUCK) return false; busy[k] = Date.now(); return true; };

const RETRY = 10000;
let prsNext = 0;
let version = 0;

// Space id -> {repo, branch, pr, machine, cwd} as shared("spaces.info"), published only when it changes.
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

// Space id -> its terminal panes' [machine, cwd], in pane order.
function spacePlaces() {
  const out = {}, tabSpace = {};
  for (const s of spaces()) for (const t of s.tabs ?? []) tabSpace[t.id] = s;
  for (const p of panes()) {
    const s = tabSpace[p.tab];
    if (s && p.terminal && p.cwd) (out[s.id] ??= []).push(JSON.stringify([s.machine ?? null, p.cwd]));
  }
  return out;
}

// Map each place to its source repo, branch and candidate base repos. Machines
// whose exec failed are listed in `failed` so their spaces keep their last values.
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
      const keysByPlace = Object.fromEntries(Object.entries(keyOf).map(([pl, [source, branch, ...repos]]) =>
        [pl, repos.map((repo) => JSON.stringify([source, branch, repo]))]));
      const keys = [...new Set(Object.values(keysByPlace).flat())];
      if (!keys.length) return;
      const args = [], decl = [], q = [];
      // Batch the candidate base repositories for all spaces in one query.
      keys.forEach((k, i) => {
        const [, branch, slug] = JSON.parse(k);
        const [owner, name] = slug.split("/");
        args.push("-f", `o${i}=${owner}`, "-f", `n${i}=${name}`, "-f", `b${i}=${branch}`);
        decl.push(`$o${i}: String!`, `$n${i}: String!`, `$b${i}: String!`);
        let block = `r${i}: repository(owner: $o${i}, name: $n${i}) { nameWithOwner pullRequests(headRefName: $b${i}, first: 5, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { ...P } }`;
        // ponytail: a new PR's deploy icon appears one refresh late; a second round-trip would close that gap
        if (prNums[k]) {
          args.push("-f", `e${i}=${deployEnv(prNums[k])}`);
          decl.push(`$e${i}: String!`);
          block += ` deployments(environments: [$e${i}], last: 1) { nodes { latestStatus { state } } }`;
        }
        q.push(block + " }");
      });
      const r = await gh(["api", "graphql", ...args, "-f", `query=query(${decl.join(", ")}) { ${q.join("\n")} } ${PR_FRAGMENT}`], { timeout: 30000 });
      // GitHub can return data for accessible repos alongside errors for other repos.
      const data = JSON.parse(r.stdout).data;
      if (!data) return;
      const byKey = {};
      keys.forEach((k, i) => {
        const repo = data[`r${i}`];
        if (!repo?.pullRequests) return;
        byKey[k] = summarize(repo, JSON.parse(k)[0]);
        if (byKey[k]?.open) prNums[k] = byKey[k].num;
        else delete prNums[k];
      });
      if (!Object.keys(byKey).length) return;
      const targets = {};
      for (const [id, pls] of Object.entries(places)) {
        if (pls.some((pl) => failed.has(JSON.parse(pl)[0]))) continue;
        const withSummary = pls.flatMap((pl) =>
          (keysByPlace[pl] ?? []).map((key) => ({ pl, summary: byKey[key] }))).filter(({ summary }) => summary);
        // A space can hold a main checkout beside a worktree: first pane branch with an open PR wins
        const pick = withSummary.find(({ summary }) => summary.open) ?? withSummary[0];
        if (pick) prs[id] = pick.summary;
        else delete prs[id];
        // Panels need repo+branch even with no open PR: a local Kind deploy is branch-based.
        // machine and cwd travel too: the Kind cluster lives on the worktree's machine, and
        // mise pins kubectl/argocd per folder, so calls need that cwd to resolve them.
        const open = pick?.summary.open ? pick : null;
        const place = open?.pl ?? pls.find((pl) => keyOf[pl]);
        if (place) {
          const [, branch, origin] = keyOf[place];
          const [machine, cwd] = JSON.parse(place);
          targets[id] = { repo: open?.summary.repo ?? origin, branch, pr: open?.summary.num ?? null, machine, cwd };
        }
      }
      publishTargets(targets);
      checkDeployHealth(targets);
      prsNext = Date.now() + PR_EVERY;
    } catch {
      // Machine away, rate limit, gh missing: keep showing the last values
    } finally {
      busy.prs = 0;
      version++;
    }
  });
}

// Credits each listening TCP port to the space whose terminal shell is an ancestor
// of the listening process. Docker-published ports belong to dockerd, so they don't show.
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

// The extra line for space `id`, or null when there's nothing to show. `indent`: px to
// line it up under the space name. On rows with a PR, the comments, deploy and status
// columns are pinned right in that order, so a rebase conflict never hides comments.
// Each piece is its own element (pr-, ports-, comments-, status-, deploy-<space>).
export function indicators(id, t, indent) {
  const p = prs[id];
  const po = ports[id];
  if (!p && !po?.length) return null;
  const ci = { merged: t.mauve ?? t.ansi5, queued: t.ansi6, failed: t.ansi1, running: t.ansi3, passed: t.ansi2 };
  const status = { "↯": t.peach ?? t.ansi3, "✓": t.ansi2, "※": t.ansi4 };
  const deploy = { "▲": t.ansi2, "△": t.ansi3, "▼": t.ansi1 };
  // Bigger hit box; hover tints and outlines the chip in its own colour. Only bg and
  // border_color on hover: text_color inside hover() makes the app silently drop the
  // frame (0.1.15). The border is always there (transparent at rest) so hover can't resize.
  const chip = (key, content, color) => {
    const tint = alpha(color, "2e");
    const el = div().id(`${key}-${id}`).flex_none().px(7).py(2).rounded(4).text_color(color).cursor_pointer();
    // ponytail: non-#rrggbb theme colours get a plain t.selected hover, no outline
    if (!tint) return el.hover((s) => s.bg(t.selected)).child(content);
    return el.border_1().border_color(alpha(color, "00"))
      .hover((s) => s.bg(tint).border_color(alpha(color, "73"))).child(content);
  };
  const iconChip = (key, state, color) => {
    const [name, label] = ICONS[state];
    return chip(key, svg(`mods/my-spaces/icons/${name}.svg`).size(ICON_SIZE).flex_none().text_color(color), color)
      .h(20).py(0).items_center().tooltip(label);
  };
  // Shift left by the PR chip's px(7) + 1px border so its text lines up under the branch
  // name. The row's pl(13) (main.js) keeps that shifted chip clear of the 3px agent bar.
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

// Switches to space `id` if needed, then shows panel `mod`. Clicking the chip of the
// already-active space while that panel is open hides it instead.
function openPanel(mod, id, cx) {
  const active = activeSpace()?.id;
  const show = () => { run("layout.select", { stack: "panel-body", child: mod }); run("layout.show", { id: "panel" }); };
  if (active === id) {
    if (isShown(mod)) run("layout.hide", { id: "panel" });
    else show();
    return;
  }
  run("space.select", { id });
  show();
  // my-tabs' per-space panel memory can revert this within 1s of a space switch
  // (its own pending-restore window); reassert once that has settled.
  cx.timer.after(1100, () => show());
}

// Keeps the press from selecting or dragging the space row underneath.
const clickable = (el, fn) => el
  .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
  .on_mouse_up("left", (_e, cx) => cx.stop_propagation())
  .on_click((_e, cx) => { cx.stop_propagation(); fn(cx); });

// Fixed-width column so the deploy and status icons never shift when the other
// one comes or goes. Each 14px SVG sits in a 24px column with a hover margin.
const SLOT = 24;
const slot = (el) => (el ? el.w(SLOT).px(0).flex().justify_center() : div().flex_none().w(SLOT));

// The bar down the left edge of space `id`'s row: one segment per agent, most urgent on
// top (model.js segments). Blocked pulses, idle is dimmed. Null without agents.
export function agentBar(id, t) {
  const segs = segments(agents().filter((a) => a.space === id).map((a) => a.status));
  if (!segs.length) return null;
  return v_flex().absolute().left(0).top(6).bottom(6).w(3).gap(2)
    .children(segs.map((s) => div().flex_1().rounded(2).bg(t[s] ?? t.unknown)
      .when(s === "blocked", (el) => el.loop("opacity", { from: 1, to: 0.35, period: 1400 }))
      .when(s === "idle", (el) => el.opacity(0.5))));
}
