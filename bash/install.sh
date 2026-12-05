#!/usr/bin/env bash
set -euo pipefail

DOTFILES_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
CONFIG_DIR="$HOME/.config/ibarsi-dotfiles"
FRAGMENT="$CONFIG_DIR/bashrc"
ENV_FRAGMENT="$CONFIG_DIR/env"
BASHRC="$HOME/.bashrc"
START_MARKER="# >>> ibarsi dotfiles >>>"
END_MARKER="# <<< ibarsi dotfiles <<<"
ENV_START_MARKER="# >>> ibarsi dotfiles env >>>"
ENV_END_MARKER="# <<< ibarsi dotfiles env <<<"

mkdir -p "$CONFIG_DIR"
ln -sfn "$DOTFILES_ROOT/bash/bashrc" "$FRAGMENT"
ln -sfn "$DOTFILES_ROOT/bash/env" "$ENV_FRAGMENT"

# The env block goes above the interactive guard, so non-interactive shells
# (agents, scripts) get the exports too. With no guard, it goes first.
if ! grep -Fqx "$ENV_START_MARKER" "$BASHRC" 2>/dev/null; then
	touch "$BASHRC"
	# shellcheck disable=SC2016 # Keep $HOME for expansion by the user's Bash shell.
	env_line='[ -r "$HOME/.config/ibarsi-dotfiles/env" ] && . "$HOME/.config/ibarsi-dotfiles/env"'
	tmp="$(mktemp)"
	# Comment lines directly above the guard stay with it.
	awk -v start="$ENV_START_MARKER" -v line="$env_line" -v end="$ENV_END_MARKER" '
		done { print; next }
		/^[[:space:]]*#/ { held = held $0 "\n"; next }
		/\$- != \*i\*/ { print start; print line; print end; print ""; printf "%s", held; held = ""; print; done = 1; next }
		{ printf "%s", held; held = ""; print }
		END { printf "%s", held; if (!done) exit 1 }
	' "$BASHRC" >"$tmp" || { printf '%s\n%s\n%s\n\n' "$ENV_START_MARKER" "$env_line" "$ENV_END_MARKER" | cat - "$BASHRC" >"$tmp"; }
	cat "$tmp" >"$BASHRC"
	rm -f "$tmp"
fi

if ! grep -Fqx "$START_MARKER" "$BASHRC" 2>/dev/null; then
	{
		printf '\n%s\n' "$START_MARKER"
		# shellcheck disable=SC2016 # Keep $HOME for expansion by the user's Bash shell.
		printf '%s\n' '[ -r "$HOME/.config/ibarsi-dotfiles/bashrc" ] && . "$HOME/.config/ibarsi-dotfiles/bashrc"'
		printf '%s\n' "$END_MARKER"
	} >>"$BASHRC"
fi
