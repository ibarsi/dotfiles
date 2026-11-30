# deploys design notes

`deploys` is a from-scratch panel mod split into `main.js` (state, polling, exec), `view.js` (render), and `model/{parse,pods,local}.js` (pure logic with `*.test.mjs` suites).

## Sources and reconciliation

- **Branch deploy**: reads the `<!-- branch-deploy-status -->` bot comment via `gh pr view` on this computer. Live ArgoCD status is fetched from the management cluster (`mgt1-dev-us-gcp-e4`) via `_lib/argocd.js` and reconciled in `model/parse.js` so converged apps override stale bot failures.
- **Local**: probes the `kind-maximum-dev` cluster on `target.machine` in `target.cwd`. Local naming in `model/local.js` follows `usemaximum/maximum`'s branch-slug convention (`bnk-max1-<slug>` and `max1-dev-us-lcl-k1-bnk<slug>`).
- Sections with nothing deployed are omitted. If neither source exists, the panel shows "Not deployed anywhere".

## Performance and shell PATH

- **Pod template**: full `kubectl get pods -o json` for a 109-pod bank is 4.5 MB, which crashed the app when pulled on every poll. `model/pods.js` uses `POD_TEMPLATE` (a go-template) to print one tab-separated line per pod with only the fields `podProblems` reads.
- **Applications list**: reads three custom columns (`N`, `H`, `S`) instead of `-o json`.
- **Login shell**: all `gh`, `argocd`, `kubectl`, and `sh` calls go through `_lib/exec.js` `loginExec` so mise shims and user tools resolve on PATH.
- **Local ArgoCD**: uses `argocd --core --kube-context kind-maximum-dev` against a namespace-scoped temporary kubeconfig copy (matching `devcd`'s `CoreClient`).

## Stage logs and investigation

Expanding a stage calls `loadStage(key, stage, cx)`, which picks the remote or local ArgoCD runner by `stage.local` and tails the last 30 lines of unhealthy Deployments and StatefulSets. Failed stages and unhealthy pods show an investigate button that calls `_lib/agents.js` `launchAgent` with `claude --dangerously-skip-permissions --model sonnet` in the worktree pane.
