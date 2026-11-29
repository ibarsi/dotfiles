// Deploys panel: state, polling, and command wiring for branch and local deploys.
import { View } from "gpui-kit";
import { checking, spaces, theme } from "herdr";
import { launchAgent } from "./_lib/agents.js";
import { APPS_SH, MGT_CONTEXTS, PICK_CONTEXT, parseApps } from "./_lib/argocd.js";
import { loginExec, openUrl } from "./_lib/exec.js";
import { createPoller, isShown, spaceInfo } from "./_lib/panel.js";
import {
  LOCAL_CHILD_GROUPS,
  LOCAL_CONTEXT,
  bankInstance,
  bankNamespace,
  branchSuffix,
  parentAppName,
} from "./model/local.js";
import { conditionLines, parseComment, reconcileLive, remoteApp, remoteNamespace, summarize } from "./model/parse.js";
import { POD_TEMPLATE, parsePodLines, podProblems, podsError } from "./model/pods.js";
import { renderDeploys } from "./view.js";

const gh = (args, opts) => loginExec("gh", args, opts);
const argocd = (args, opts) => loginExec("argocd", args, opts);
const kubectl = (args, opts) => loginExec("kubectl", args, opts);
const loginSh = (args, opts) => loginExec("sh", args, opts);

const AGENT_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "sonnet"];
const FETCH_EVERY = 60000;

const LOCAL_ARGOCD_SH = `set -e
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
kubectl config view --minify --context ${LOCAL_CONTEXT} --raw > "$tmp" 2>/dev/null
KUBECONFIG="$tmp" kubectl config set-context --current --namespace sys-argocd >/dev/null 2>&1
KUBECONFIG="$tmp" argocd "$@" --core --kube-context ${LOCAL_CONTEXT}`;

const LOCAL_PROBE_SH = `kubectl --context ${LOCAL_CONTEXT} get nodes --request-timeout=3s >/dev/null 2>&1 || { echo no-cluster; exit; }
kubectl --context ${LOCAL_CONTEXT} get deploy -n "$1" gat-main --request-timeout=3s >/dev/null 2>&1 || { echo not-deployed; exit; }
echo ok`;

const REMOTE_CONTEXTS = [
  "max1-dev-us-gcp-e4-apiserver.tail59cd7d.ts.net",
  "connectgateway_max1-dev-us-454015_global_max1-dev-us-gcp-e4",
  "gke_max1-dev-us-454015_us-east4_max1-dev-us-gcp-e4",
].join(" ");

const PODS_SH = `${PICK_CONTEXT}kubectl --context "$ctx" get pods -n "$2" -o go-template="$3" --request-timeout=8s`;
const POD_DETAIL_SH = `${PICK_CONTEXT}sel=--all-containers; [ -n "$4" ] && sel="--container=$4"
echo "== Warning events =="
kubectl --context "$ctx" -n "$2" get events --field-selector "involvedObject.name=$3,type=Warning" --sort-by=.lastTimestamp --request-timeout=8s 2>&1 | tail -n 8
echo; echo "== Logs\${4:+ ($4)} (last 30) =="
kubectl --context "$ctx" -n "$2" logs "$3" "$sel" --tail 30 --previous --request-timeout=8s 2>/dev/null \\
  || kubectl --context "$ctx" -n "$2" logs "$3" "$sel" --tail 30 --request-timeout=8s 2>&1`;

const localArgocd = (args, timeout, on, cwd) =>
  loginSh(["-c", LOCAL_ARGOCD_SH, "sh", ...args], { timeout, on: on || null, cwd });

async function fetchLiveApps({ on, cwd }) {
  const r = await loginSh(["-c", APPS_SH, "sh", MGT_CONTEXTS], { timeout: 15000, on: on || null, cwd }).catch(() => null);
  return r?.code === 0 ? parseApps(r.stdout) : null;
}

async function fetchPods({ context, namespace, on, cwd }) {
  const r = await loginSh(["-c", PODS_SH, "sh", context, namespace, POD_TEMPLATE], {
    timeout: 15000,
    on: on || null,
    cwd,
  }).catch((e) => ({ code: 1, stderr: String(e) }));
  if (r.code !== 0) return { error: podsError(r.stderr ?? "", on, cwd) };
  return podProblems(parsePodLines(r.stdout));
}

export default class Deploys extends View {
  init(_props, cx) {
    this.sources = null;
    this.error = null;
    this.loading = false;
    this.argocdServer = null;
    this.argocd = null;
    this.loggingIn = false;
    this.resetStages();
    this.poller = createPoller({
      modId: "deploys",
      shown: () => isShown("deploys"),
      every: FETCH_EVERY,
      key: () => {
        const tg = spaceInfo();
        return tg ? `${tg.repo}@${tg.branch}` : null;
      },
      onReset: (k) => {
        this.sources = null;
        this.error = k ? null : "No repo detected for this space";
        this.resetStages();
      },
      onLoadingChange: (v) => {
        this.loading = v;
      },
      fetch: async (_cx, _key, isCurrent) => {
        const target = spaceInfo();
        if (!target) return;
        await this.fetchAll(target, isCurrent);
      },
    });
    if (!checking()) {
      this.poller.tick(cx);
      cx.timer.every(1000, (cx) => this.poller.tick(cx));
    }
  }

  resetStages() {
    this.openStages = new Set();
    this.stageLogs = {};
    this.stageLoading = {};
    this.stageError = {};
  }

  async fetchAll(target, isCurrent) {
    let ghEntry = null, ghError = null;
    try {
      if (target.pr) {
        const r = await gh(["pr", "view", String(target.pr), "-R", target.repo, "--json", "comments"]);
        if (r.code !== 0) ghError = "Could not reach GitHub";
        else {
          const bot = (JSON.parse(r.stdout).comments ?? []).find((c) => c.body?.includes("<!-- branch-deploy-status -->"));
          if (bot) ghEntry = parseComment(bot.body);
          for (const tg of ghEntry?.targets ?? []) {
            if (tg.status !== "Torn down") {
              tg.pods = {
                context: REMOTE_CONTEXTS,
                namespace: remoteNamespace(tg.name, target.pr),
                on: target.machine,
                cwd: target.cwd,
              };
            }
          }
        }
      }
    } catch {
      ghError = "Could not reach GitHub";
    }
    const localEntry = await this.fetchLocal(target.branch, target.machine, target.cwd).catch(() => ({
      name: "Local",
      summary: "Could not read local ArgoCD state",
      targets: [],
    }));
    if (ghEntry && target.pr) {
      const apps = await fetchLiveApps({ on: target.machine, cwd: target.cwd });
      if (apps) {
        for (const tg of ghEntry.targets) {
          if (tg.status !== "Torn down") reconcileLive(tg, apps, remoteApp(tg.name, target.pr));
        }
        ghEntry.summary = summarize(ghEntry.targets);
      }
    }
    const sources = [ghEntry, localEntry].filter(Boolean);
    await Promise.all(
      sources.flatMap((s) => s.targets).filter((tg) => tg.pods).map(async (tg) => Object.assign(tg.pods, await fetchPods(tg.pods))),
    );
    if (!isCurrent() || JSON.stringify(spaceInfo()) !== JSON.stringify(target)) return;
    this.sources = sources;
    this.error = ghError;
    await this.checkArgocd();
  }

  async fetchLocal(branch, machine, cwd) {
    if (!branch) return null;
    const suffix = branchSuffix(branch);
    const namespace = bankNamespace(suffix);
    const appName = parentAppName(suffix);
    const probe = await loginSh(["-c", LOCAL_PROBE_SH, "sh", namespace], {
      timeout: 8000,
      on: machine || null,
      cwd,
    }).catch(() => ({ stdout: "no-cluster" }));
    const state = probe.stdout.trim().split("\n").pop();
    if (state === "no-cluster" || state === "not-deployed") return null;
    try {
      const r = await kubectl(
        [
          "--context",
          LOCAL_CONTEXT,
          "get",
          "applications.argoproj.io",
          "-n",
          "sys-argocd",
          "--no-headers",
          "-o",
          "custom-columns=N:.metadata.name,H:.status.health.status,S:.status.sync.status",
          "--request-timeout=8s",
        ],
        { timeout: 15000, on: machine || null, cwd },
      );
      if (r.code !== 0) return { name: "Local", summary: "Could not read local ArgoCD state", targets: [] };
      const apps = parseApps(r.stdout);
      const health = apps[appName]?.health ?? "Unknown";
      const sync = apps[appName]?.sync ?? "Unknown";
      return {
        name: "Local",
        summary: `${sync} · ${health}`,
        targets: [{
          name: bankInstance(suffix),
          status: health,
          waves: "",
          links: [],
          stages: LOCAL_CHILD_GROUPS.map((g) => ({
            name: g,
            status: apps[`${appName}-${g}`]?.health ?? "Missing",
            app: `${appName}-${g}`,
            local: true,
            namespace,
            machine,
            cwd,
          })),
          pods: { context: LOCAL_CONTEXT, namespace, on: machine, cwd },
        }],
      };
    } catch {
      return { name: "Local", summary: "Could not read local ArgoCD state", targets: [] };
    }
  }

  async checkArgocd() {
    const stages = (this.sources ?? []).flatMap((s) => s.targets.flatMap((t) => t.stages));
    const remote = stages.find((s) => s.server);
    if (!remote) { this.argocdServer = null; this.argocd = null; return; }
    this.argocdServer = remote.server;
    try {
      const r = await argocd(["account", "get-user-info", "--server", remote.server, "--grpc-web"]);
      this.argocd = { loggedIn: r.code === 0 };
    } catch {
      this.argocd = { loggedIn: false };
    }
  }

  login(cx) {
    if (!this.argocdServer || this.loggingIn) return;
    this.loggingIn = true;
    cx.notify();
    const server = this.argocdServer;
    cx.spawn(async (cx) => {
      try { await argocd(["login", server, "--sso", "--grpc-web"]); } catch { /* re-checked below */ }
      await this.checkArgocd();
      this.loggingIn = false;
      cx.notify();
    });
  }

  toggleStage(key, stage, cx) {
    if (this.openStages.has(key)) { this.openStages.delete(key); cx.notify(); return; }
    this.openStages.add(key);
    cx.notify();
    if (this.stageLogs[key] === undefined && !this.stageLoading[key]) this.loadStage(key, stage, cx);
  }

  loadStage(key, stage, cx) {
    if (stage.pod) return this.loadPod(key, stage, cx);
    if (!stage.local && (!stage.app || !stage.server)) {
      this.stageLogs[key] = `status: ${stage.status}`;
      cx.notify();
      return;
    }
    this.stageLoading[key] = true;
    cx.notify();
    const runArgo = stage.local
      ? (args) => localArgocd(args, 20000, stage.machine, stage.cwd)
      : (args) => argocd([...args, "--server", stage.server, "--grpc-web"]);
    cx.spawn(async (cx) => {
      try {
        const r = await runArgo(["app", "get", stage.app, "-o", "json"]);
        if (r.code !== 0) {
          this.stageError[key] = r.stderr || (stage.local ? "Could not reach local ArgoCD" : "Could not reach ArgoCD");
          if (!stage.local && /Unauthenticated|token is expired/i.test(this.stageError[key])) await this.checkArgocd();
          return;
        }
        const data = JSON.parse(r.stdout);
        const lines = [`sync: ${data.status?.sync?.status ?? "-"}  health: ${data.status?.health?.status ?? "-"}`, ...conditionLines(data)];
        const bad = (data.status?.resources ?? []).filter(
          (res) => (res.health?.status ?? "Healthy") !== "Healthy" && (res.kind === "Deployment" || res.kind === "StatefulSet"),
        );
        if (!bad.length) lines.push("", "No unhealthy Deployment/StatefulSet resources.");
        for (const res of bad) {
          const logs = await runArgo(["app", "logs", stage.app, "--kind", res.kind, "--group", "apps", "--name", res.name, "--tail", "30"])
            .catch((e) => ({ stdout: "", stderr: String(e) }));
          lines.push("", `== ${res.kind}/${res.name} (last 30) ==`, (logs.stdout || logs.stderr || "(no output)").trimEnd());
        }
        this.stageLogs[key] = lines.join("\n");
      } catch (e) {
        this.stageError[key] = String(e);
      } finally {
        this.stageLoading[key] = false;
        cx.notify();
      }
    });
  }

  loadPod(key, s, cx) {
    this.stageLoading[key] = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await loginSh(["-c", POD_DETAIL_SH, "sh", s.context, s.namespace, s.pod, s.container ?? ""], {
          timeout: 30000,
          on: s.on || null,
          cwd: s.cwd,
        });
        this.stageLogs[key] = (r.stdout || r.stderr || "(no output)").trimEnd();
      } catch (e) {
        this.stageError[key] = String(e);
      } finally {
        this.stageLoading[key] = false;
        cx.notify();
      }
    });
  }

  spawnAgent(prompt) {
    const target = spaceInfo();
    const space = spaces().find((s) => s.active);
    if (!target || !space) return;
    launchAgent({
      spaceId: space.id,
      cwd: target.cwd,
      argv: [...AGENT_ARGV, `${prompt}Read-only: don't sync, delete or edit cluster resources or code. Report the root cause and a suggested fix.`],
    });
  }

  investigate(stage) {
    const target = spaceInfo();
    if (!target) return;
    const prompt = stage.local
      ? `The ArgoCD app ${stage.app} (stage "${stage.name}") of the local Kind deploy for branch ${target.branch} is ${stage.status}. `
        + `Investigate why: start with \`kubectl --context ${LOCAL_CONTEXT} -n sys-argocd get applications.argoproj.io ${stage.app} -o yaml\` `
        + `(status.conditions, status.resources), then the unhealthy workloads in namespace ${stage.namespace} (pods, events, logs). `
      : `Stage "${stage.name}" of PR #${target.pr}'s branch deploy is ${stage.status}. `
        + `Investigate why: start with \`gh bd ${target.pr} -R ${target.repo} --stage ${stage.name}\`, then dig into the failing resources and their logs. `;
    this.spawnAgent(prompt);
  }

  investigatePod(tg, pod) {
    const target = spaceInfo();
    if (!target) return;
    const p = tg.pods;
    const local = p.context === LOCAL_CONTEXT;
    const restarted = pod.restarts ? ` (restarted ${pod.restarts}×)` : "";
    const container = pod.container ? ` (container ${pod.container})` : "";
    const prompt = local
      ? `Pod ${pod.name} in namespace ${p.namespace} of the local Kind deploy for branch ${target.branch} is ${pod.reason}${restarted}. `
        + `Investigate why: start with \`kubectl --context ${LOCAL_CONTEXT} -n ${p.namespace} describe pod ${pod.name}\`, then its events and logs${container}. `
      : `Pod ${pod.name} in namespace ${p.namespace} of PR #${target.pr}'s branch deploy is ${pod.reason}${restarted}. `
        + `Investigate why: pick a configured kubectl context from "${p.context}", then check the pod's events and logs${container} in that namespace. `;
    this.spawnAgent(prompt);
  }

  render() {
    return renderDeploys(
      {
        target: spaceInfo(),
        sources: this.sources,
        error: this.error,
        loading: this.loading,
        argocd: this.argocd,
        loggingIn: this.loggingIn,
        openStages: this.openStages,
        stageLogs: this.stageLogs,
        stageLoading: this.stageLoading,
        stageError: this.stageError,
      },
      theme(),
      {
        onRefresh: (cx) => this.poller.refresh(cx, { reset: true }),
        onLogin: (cx) => this.login(cx),
        onToggleStage: (key, stage, cx) => this.toggleStage(key, stage, cx),
        onInvestigateStage: (stage) => this.investigate(stage),
        onInvestigatePod: (tg, pod) => this.investigatePod(tg, pod),
        onOpenUrl: (cx, url) => openUrl(cx, url),
      },
    );
  }
}
