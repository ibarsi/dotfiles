# pr-reviews design notes

`pr-reviews` is a single-PR panel adapted from `munza/herdr-mods`'s `branch-pr` (Apache-2.0). It is split into `main.js` (polling, `gh` calls, agent launch), `model.js` (pure GraphQL shaping and filtering, tested in `model.test.mjs`), and `view/{widgets,overview,conversation}.js` (pure render functions).

## GitHub reads and polling

- Instead of upstream's Go RPC helper, `main.js` calls `gh api graphql` and `gh api` directly through `_lib/exec.js` `loginExec`.
- Polling uses `_lib/panel.js` `createPoller` on a 60-second interval while shown, backing off for the full interval after errors.
- Threads follow GitHub's `isResolved` state directly; reviews always remain visible so bot feedback without inline threads cannot disappear after a rebase.

## Comments and agent launches

- The Comments tab is read-only with author and unresolved filters. Every comment, review, and inline thread starts collapsed, newest first.
- Inline threads nest inside their parent review behind an "N inline comments" drawer and render the last 6 lines of `diffHunk` with line numbers and tinted add/remove rows.
- Each review header has an agent button that calls `_lib/agents.js` `launchAgent`: `CLAUDE_CODE_PROMPT_CACHE_TTL=1h CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000 claude --dangerously-skip-permissions --model opus /review-judge <id>` for a human review (the `ccjudge` settings), or `agy --dangerously-skip-permissions -i /pr-babysit` for a bot review.
