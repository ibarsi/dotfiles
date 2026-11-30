// GENERATED from herdr-app/lib/argocd.js. Edit the source, then run mise run herdr-sync.
// Shared ArgoCD and management-cluster kubectl helpers.

export const MGT_CONTEXTS = "mgt1-dev-us-gcp-e4";

// $1: space-separated candidate contexts, first one configured wins. A kubectl
// that cannot run at all exits 4 with its own stderr, so it is not misreported
// as an unconfigured context (exit 3).
export const PICK_CONTEXT = `have=$(kubectl config get-contexts -o name 2>&1) || { echo "$have" >&2; exit 4; }
ctx=; for c in $1; do printf '%s\\n' "$have" | grep -Fxq "$c" && { ctx=$c; break; }; done
[ -n "$ctx" ] || { echo "no-context" >&2; exit 3; }
`;

export const APPS_SH = `${PICK_CONTEXT}kubectl --context "$ctx" get applications.argoproj.io -n sys-argocd --no-headers -o custom-columns=N:.metadata.name,H:.status.health.status,S:.status.sync.status --request-timeout=8s`;

// Three-column kubectl output (no headers) -> { [name]: { health, sync } }.
export function parseApps(stdout) {
  return Object.fromEntries(
    (stdout ?? "")
      .split("\n")
      .map((l) => l.trim().split(/\s+/))
      .filter((c) => c[0] && c.length >= 3)
      .map(([n, h, s]) => [n, { health: h, sync: s }]),
  );
}

// The ArgoCD app of a PR's branch deploy target (platform is the bank).
export const remoteApp = (target, pr) =>
  target === "platform" ? `max1-dev-us-gcp-e4-bnk-pr-${pr}` : `max1-dev-us-gcp-e4-${target}-pr-${pr}`;
