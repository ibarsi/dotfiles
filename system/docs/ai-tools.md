# AI shell shortcuts

The shared [aliases](../.aliases) and [functions](../.functions) expose shortcuts for installed AI tools; they do not install the tools or copy their configurations.

## Machine-local configuration

Codex configuration and hooks under `~/.codex/`, Claude Code settings and themes under `~/.claude/`, and Agy settings under `~/.gemini/antigravity-cli/` are machine-local. This repository does not store or symlink them. The shared shell retains shortcuts for the installed tools.

- Codex: `cx`, `cxyolo`, `cxro` (read-only alias used by `/second-opinion`).
- Claude Code: `cc`, `ccyolo`, `ccro` (read-only alias used by `/second-opinion`), `ccjudge` (judge session alias used by `/factory` and `/review-judge`).
- Agy: `agyyolo`, `agyro` (read-only alias used by `/second-opinion`).
- Pi: `piyolo`.
- `cxyolo`, `ccyolo`, `agyyolo` and `piyolo` explicitly request bypass modes; normal launch aliases retain the tool’s configured policy.
- The macOS-only `aiup` updater is documented under [Zsh](../../zsh/README.md#updates).

[Local environment conventions](../README.md#local-environment-conventions) · [AI diagnostics](../../scripts/README.md#ai-diagnostics)
