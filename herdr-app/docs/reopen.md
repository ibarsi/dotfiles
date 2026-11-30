# reopen design notes

`reopen` is a popup mod (`ctrl-space u`) split into `main.js` (per-machine scan and resume), `view.js` (list and footer), and `model.js` (`MACHINE_SCRIPT`, parsers, and space matching, tested in `model.test.mjs`).

## Placement

The popup opens in the bottom-right corner. A `mod.json` overlay takes only `"at": "top"` or the pointer, and herdr's `window()` has no size. So `mod.open` first shows a 1 px launcher copy, which reads gpui's `window.viewport_size()` in `render`. The launcher then opens the real popup (`props.view = "list"`) at the bottom right and closes itself.

## Data sources

Nothing runs while the popup is closed. On open, `main.js` runs `MACHINE_SCRIPT` once per ready machine (POSIX `sh` using `find`, `stat`, `grep`, `ps`, `sqlite3`, plus `/proc` on Linux or `lsof` on macOS):

| Tool | Source files | Resume command |
|---|---|---|
| Claude Code | `~/.claude/projects/*/*.jsonl` | `claude --resume <id>` |
| Codex | `~/.codex/sessions/**/rollout-*.jsonl`, `session_index.jsonl` | `codex resume <id>` |
| Antigravity CLI | `~/.gemini/antigravity-cli/conversation_summaries.db`, `history.jsonl`, `conversations/*.db` | `agy --conversation <id>` |

## Running-session filtering and resume

- Claude sessions whose ID appears in a live PID's `~/.claude/sessions/*.json` file are excluded.
- Antigravity sessions whose `.db` file is open by a process are excluded.
- Codex keeps rollout files open in its app-server daemon, so the newest Codex session in each folder with a live `codex` TUI process is treated as running.
- On pick, `main.js` checks that the folder still exists on the target machine, then runs `tab.new` in the matched space (or `space.new` if none matches).
- List scrolling and keyboard handling use `_lib/popup-list.js`, and timestamps use `_lib/format.js` `relTime`.
