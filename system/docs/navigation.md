# FZF Workflow

`fzf` is already installed via Brewfile; this repo includes practical shell functions in `system/.functions` tailored for your setup (`bat`, `rg`, `zed`, git-heavy workflow).

**Included helpers:**

- `ff` -> fuzzy-find file and open in Zed (fallback: `$EDITOR`)
- `fzs` -> fuzzy-search file contents with `rg`+`fzf` and open the selected line in nvim (fallback: vim)
- `fpf [-b] <ssh-host> [port...]` -> fuzzy-pick listening TCP ports on an SSH host and forward them locally
- `fwt` -> fuzzy-pick a git worktree from the current repo and `cd` into it
- `fwtr` -> fuzzy-pick a sibling git worktree and remove it with `git worktree remove --force`

These are designed for daily terminal usage with your current tooling stack and should work across your repos out of the box.

Worktree creation and cleanup are documented in the [Git workflow](../../git/README.md#git-worktree-workflow).

These helpers are loaded by the [shared shell layer](../README.md); macOS packages come from `Brewfile`, while Linux packages are host-managed.

[System topic](../README.md)
