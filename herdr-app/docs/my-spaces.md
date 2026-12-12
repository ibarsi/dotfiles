# my-spaces design notes

`my-spaces` is a clone of Herdr's shipped `spaces` mod. Customizations live in two places:

- `main.js`: small, marked edits (`// indicators`, `// agents`, `// sticky`, `// branch-first`, `// indent`, `// local: <repo>#<n>`). Keeping edits marked lets `herdr-update` three-way merge upstream changes cleanly.
- `indicators.js` and `model.js`: PR/port indicators, agent bar, and `spaces.info` publishing.

## Indicators and polling

- PR data comes from one batched `gh api graphql` query every 60 seconds through `loginExec("gh", ...)` so Herdr's non-login PATH does not break `gh`.
- The PR lookup checks the `origin` and `upstream` remotes. It matches the branch and its source repository, then prefers an open PR.
- Listening TCP ports come from one `lsof` (macOS) or `ss` (Linux) scan per machine every 5 seconds. The scan matches process ancestry to live terminal shell PIDs so Docker-published ports do not appear.
- Live ArgoCD health comes from one `kubectl get applications` call per machine (`_lib/argocd.js`). A paused GitHub deploy (`॥`) stays paused over live ArgoCD state; otherwise the worst live app status wins.
- `indicators.js` publishes `shared("spaces.info")` as `{ [spaceId]: { repo, branch, pr, machine, cwd } }` only when the JSON changes.
- If the space has an open PR, `repo` is the repository that owns the PR. The review and deploy panels use it with the PR number.

## Status icons and agent launches

All eight icons use a 24-unit SVG grid, 2-unit rounded strokes, and a 14 px size in fixed 24 px columns. The merge conflict icon starts `agyyolo --model gemini-4-hydrogen --effort medium -i /rebase` with the alias expanded. The CI failure icon starts `claude --dangerously-skip-permissions --model sonnet /ci-triage`. Both actions use `_lib/agents.js` to prevent duplicate sessions in the target space.

## Clone markers

- `// agents`: replaces the letter avatar with a 3 px left-edge agent status bar (up to 4 segments, most urgent on top).
- `// branch-first`: shows custom space name, else git branch, else folder; right-hand grey tail shows only the repo name and ahead/behind counts.
- `// sticky`: remembers the last repo per space in `localStorage` so transient git failures do not un-nest worktrees.
- `// indent`: reduces worktree indent to 11 px (half of upstream).
- `// local: <repo>#<n>`: tracks upstream backports. Once upstream ships the line verbatim, `herdr-update` drops the marker automatically.
