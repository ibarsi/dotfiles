# bash

An additive shell fragment for macOS and Omarchy, plus a small env fragment for non-interactive shells; it preserves the existing `~/.bashrc`.

## Installation

Both [macOS](../macos/README.md#bootstrap) and [Omarchy](../omarchy/README.md#bootstrap) bootstrap run `bash bash/install.sh`. Run it from the repository root to refresh this topic independently.

The installer links `bashrc` and `env` under `~/.config/ibarsi-dotfiles/`. When absent, it adds two marked source blocks to `~/.bashrc`: the `env` block above the interactive guard (`[[ $- != *i* ]] && return`), or first when there is no guard, and the `bashrc` block at the end.

## Startup order

[env](env) runs in every Bash shell, interactive or not, because `~/.bashrc` sources it above its guard. It loads the optional local `.extra` from [system/](../system/README.md), so agents and scripts get its exports (for example `LINEAR_API_KEY`). Agents started before a change keep their old environment; restart them.

[bashrc](bashrc) returns immediately in non-interactive shells. It uses `DOTFILES` (default `~/dotfiles`) to load:

1. [Theme exports](../theme/catppuccin.zsh).
2. Shared `.path`, `.exports`, `.aliases` and `.functions` from [system/](../system/README.md).
3. zoxide, Starship and mise activation when their binaries exist.
4. `claude`, `codex` and `grok` functions that run the binary `mise which` resolves. They skip Omarchy's mise command wrappers: mise 2026.10.17 dispatches a wrapper with its tool directories after `/usr/bin`, so an agent started through one runs system `python3`, `node` and `protoc`, and repository toolchain guards refuse. The wrappers only serve Omarchy agent accounts, which this setup does not use.

For a checkout somewhere else, set `DOTFILES` before this fragment is sourced.

## Verification

Check `readlink ~/.config/ibarsi-dotfiles/bashrc` and `readlink ~/.config/ibarsi-dotfiles/env`; start a new interactive Bash shell and confirm shared aliases are available; run `bash -c '. ~/.bashrc; echo ${LINEAR_API_KEY:+set}'` and confirm it prints `set`.

## Related documentation

[Omarchy bootstrap](../omarchy/README.md) · [Shared helpers](../system/README.md)

[Repository index](../README.md)
