#!/usr/bin/env bash
set -euo pipefail

DOTFILES_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"

# Import rather than symlink: ~/.config/gh/config.yml also holds gh's own
# settings, so only the aliases are managed here.
if ! command -v gh >/dev/null 2>&1; then
	echo "  gh not found; skipping GitHub CLI setup (re-run gh/install.sh once gh is installed)" >&2
	exit 0
fi
gh alias import --clobber "$DOTFILES_ROOT/gh/aliases.yml"
mkdir -p "$HOME/.local/bin"
ln -sfn "$DOTFILES_ROOT/gh/prv" "$HOME/.local/bin/prv"
bash "$DOTFILES_ROOT/gh/install-extensions.sh"

# Omarchy runs these after `omarchy update`; link the hook only on Omarchy hosts.
if [ -d "$HOME/.config/omarchy/hooks" ]; then
	mkdir -p "$HOME/.config/omarchy/hooks/post-update.d"
	ln -sfn "$DOTFILES_ROOT/gh/omarchy-post-update.hook" "$HOME/.config/omarchy/hooks/post-update.d/gh-extensions.hook"
fi
