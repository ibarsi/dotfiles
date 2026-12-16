# zsh

Modular Zsh configuration installed on macOS; the Omarchy bootstrap uses the additive Bash topic.

## Installation

On macOS, [bootstrap](../macos/README.md#bootstrap) runs `bash zsh/install.sh`. To refresh only this topic, run that command from the repository root. Omarchy manages this application natively; its bootstrap does not run this installer.

The installer links `.zshrc` to `~/.zshrc`; bootstrap also sets Zsh as the login shell.

## Startup order

[.zshrc](.zshrc) loads topic `.path` files, topic `.zsh` modules, then the shared system exports/aliases/functions and optional local `.extra`. It initializes zoxide and Starship, loads [plugins.zsh](plugins.zsh), and activates mise near the end. `DOTFILES` defaults to `~/dotfiles`; set it before startup for another checkout location.

## Plugins and shell defaults

Homebrew supplies autosuggestions, syntax highlighting and FZF completion/keybindings. Autosuggestions use history then completion; Shift-Tab accepts and Tab expands/completes. History is shared, duplicate/space-prefixed entries are omitted, completion is cached via `.zcompdump`, matching is case-insensitive, and Codex completion loads when available. The interactive completion menu includes clearer descriptions; extended history records command timing.

## Updates

`aiup` upgrades Claude Code, Codex, and TypeWhisper through Homebrew. It uses the official `typewhisper` cask. It upgrades CodeBurn, Antigravity CLI (`agy`), and RTK through mise. It then runs `herdr-update` to update herdr-core on this Mac and connected machines and show a [Herdr app compatibility report](../herdr-app/README.md#updating).

See [system maintenance](../system/README.md#maintenance) for `upall`.

## Dell monitor color reset

Run `ddpm-reset` after the Dell S3225QC reconnects to your Mac. The command uses Dell Display and Peripheral Manager (DDPM) to select Standard, then DCI-P3. It requires DDPM and `jq`.

## Verification

Check `readlink ~/.zshrc`. Run `zsh -n zsh/.zshrc zsh/aliases.zsh zsh/plugins.zsh` from the repository root, then restart your shell.

## Related documentation

[tmux](../tmux/README.md) · [Shared helpers](../system/README.md) · [mise](../mise/README.md)

[Repository index](../README.md)
