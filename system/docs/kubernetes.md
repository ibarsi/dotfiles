# Kubernetes Workflow

`kubectl`, `k9s`, and `jq` are installed from `Brewfile`; the shell adds a minimal Kubernetes shortcut set for context, namespace, and port-forward work.

**Kubernetes aliases (`system/.aliases`):**

- `k` -> `kubectl`
- `kctx` / `kuc` / `kns` -> show context, switch context, or set the current namespace

**Kubernetes functions (`system/.functions`):**

- `kpf [--context <ctx>] [-n <ns>] <resource> <port> [port...]` -> auto-reconnecting `kubectl port-forward`

See [k9s](../../k9s/README.md) for the TUI configuration. On Linux, install the prerequisite binaries through the host package manager.

These helpers are loaded by the [shared shell layer](../README.md); macOS packages come from `Brewfile`, while Linux packages are host-managed.

[System topic](../README.md)
