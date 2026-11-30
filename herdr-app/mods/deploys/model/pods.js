// Pod health from `kubectl get pods`: which pods are behaving badly, and why.
// No imports, so it runs in the mod and under `node --test`.

const BENIGN_WAITING = new Set(["ContainerCreating", "PodInitializing"]);

const C = `{{.name}}|{{.restartCount}}|{{with .state.waiting}}{{with .reason}}{{.}}{{end}}{{end}}|{{with .state.terminated}}{{with .reason}}{{.}}{{end}}{{end}}|{{with .lastState.terminated}}{{with .reason}}{{.}}{{end}}{{end}};`;
export const POD_TEMPLATE = `{{range .items}}{{.metadata.name}}\t{{.status.phase}}\t{{with .status.reason}}{{.}}{{end}}\t{{range .status.conditions}}{{if and (eq .type "PodScheduled") (eq .status "False")}}{{with .reason}}{{.}}{{else}}Unschedulable{{end}}{{end}}{{end}}\t{{range .status.initContainerStatuses}}${C}{{end}}\t{{range .status.containerStatuses}}${C}{{end}}\n{{end}}`;

const containers = (field = "") => field.split(";").filter(Boolean).map((c) => {
  const [name, restarts, waiting, terminated, last] = c.split("|");
  return {
    name, restartCount: Number(restarts) || 0,
    state: { waiting: waiting ? { reason: waiting } : undefined, terminated: terminated ? { reason: terminated } : undefined },
    lastState: { terminated: last ? { reason: last } : undefined },
  };
});

export function parsePodLines(text) {
  return { items: (text ?? "").split("\n").filter(Boolean).map((line) => {
    const [name, phase, reason, unscheduled, init, main] = line.split("\t");
    return { metadata: { name }, status: {
      phase, reason: reason || undefined,
      conditions: unscheduled ? [{ type: "PodScheduled", status: "False", reason: unscheduled }] : [],
      initContainerStatuses: containers(init), containerStatuses: containers(main),
    } };
  }) };
}

export const RESTART_LIMIT = 3;

export function podProblems(list) {
  const items = list?.items ?? [];
  const problems = [];
  for (const pod of items) {
    const phase = pod.status?.phase;
    if (phase === "Succeeded") continue;
    const statuses = [...(pod.status?.initContainerStatuses ?? []), ...(pod.status?.containerStatuses ?? [])];
    const restarts = statuses.reduce((n, c) => n + (c.restartCount ?? 0), 0);
    let reason = null, container = null;
    for (const c of statuses) {
      const waiting = c.state?.waiting?.reason;
      const terminated = c.state?.terminated?.reason;
      if (waiting && !BENIGN_WAITING.has(waiting)) { reason = waiting; container = c.name; break; }
      if (terminated && terminated !== "Completed") { reason = terminated; container = c.name; break; }
    }
    if (!reason && phase === "Failed") reason = pod.status?.reason ?? "Failed";
    if (!reason && phase === "Pending") {
      const unscheduled = (pod.status?.conditions ?? []).find((c) => c.type === "PodScheduled" && c.status === "False");
      if (unscheduled) reason = unscheduled.reason ?? "Unschedulable";
    }
    if (!reason && restarts >= RESTART_LIMIT) {
      const worst = statuses.reduce((a, c) => ((c.restartCount ?? 0) > (a.restartCount ?? 0) ? c : a));
      const last = worst.lastState?.terminated?.reason;
      reason = last ? `Restarted (${last})` : "Restarting";
      container = worst.name;
    }
    if (reason) problems.push({ name: pod.metadata?.name, reason, restarts, container: container ?? null });
  }
  return { total: items.length, problems };
}

export function podsError(stderr, on, cwd) {
  const where = on || "this computer";
  if (/no-context/.test(stderr)) return `No kube context for this cluster on ${where}`;
  if (/Reauthentication|refreshing your current auth|gcloud auth login/.test(stderr)) return `GKE auth expired on ${where}: run gcloud auth login`;
  if (/plugin not found|No version is set for shim|kubectl.*not found/.test(stderr)) return `kubectl or gke-gcloud-auth-plugin not available on ${where}${cwd ? ` (in ${cwd})` : ""}`;
  const reason = (stderr ?? "").trim().split("\n").pop();
  return reason ? `Could not list pods: ${reason.slice(0, 120)}` : "Could not list pods";
}
