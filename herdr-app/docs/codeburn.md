# codeburn design notes

`codeburn` is a from-scratch panel mod split into `main.js` (polling and `codeburn` exec), `view.js` (render and chart widgets), and `model.js` (pure calculations with `model.test.mjs`).

## Runner and PATH

`codeburn` is installed through `mise` as a global npm package. Herdr's process does not source the shell profile, and the `~/.local/share/mise/shims/codeburn` shim fails on Omen when no global version is pinned. Every call runs with `PATH="$HOME/.local/bin:$PATH"; mise exec npm:codeburn -- codeburn ...`, which resolves the installed version on both machines.

## Multi-device enrichment and `sanitizeForSharing`

`codeburn status --scope combined` strips `byBranch`, `pullRequests`, and `liveSessions` and zeroes `topProjects` before sharing across devices (`sanitizeForSharing` in codeburn's source). To show remote spaces and live agents:

1. `main.js` runs `LOCAL_STATUS_SH` (without `--scope`) directly on each paired remote device (`{ on: d.name }`) and splices `current` and `liveSessions` back in.
2. `main.js` runs `EXPORT_SH` locally (for the selected range) and on each remote device (scoped to today for the 10-minute burn-rate window), piped through `EXPORT_JQ` so tens of megabytes of raw JSON shrink before reaching JS.
3. Unreachable remote devices fall back to the sanitized combined payload.

## Work vs. personal spend and formatting

- `PERSONAL` (`[{ device: /MacBook/i, provider: "codex" }]`) strips personal spend from totals, models, live sessions, and `EXPORT_JQ` project/session sums.
- `model.js` merges per-device `current` blocks because `combined.combined` lacks per-model, per-project, and per-branch breakdowns.
- `spaces` rows read `shared("spaces.info")`, deduplicate spaces on the same `repo + branch`, and fall back to repo totals for default or shared branches.
- All currency and date formatting avoids `toLocale*` options because gpui-shell ignores `Intl` format options.
