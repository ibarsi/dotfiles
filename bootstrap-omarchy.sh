#!/usr/bin/env bash
set -euo pipefail

# Minimal, additive setup for Omarchy and other Bash-based Linux hosts.
DOTFILES_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"

if [[ "$(uname -s)" != "Linux" ]]; then
	echo "bootstrap-omarchy.sh is for Linux hosts; use ./bootstrap.sh on macOS." >&2
	exit 1
fi

echo "Setting up the shared Bash shell layer..."
bash "$DOTFILES_ROOT/bash/install.sh"

echo "Adding portable Git aliases and delta pager..."
bash "$DOTFILES_ROOT/git/install-aliases.sh"

echo "Setting up GitHub CLI aliases and extensions..."
bash "$DOTFILES_ROOT/gh/install.sh"

echo "Linking Gitmoji preferences..."
bash "$DOTFILES_ROOT/gitmoji/install.sh"

echo "Linking tmux config..."
bash "$DOTFILES_ROOT/tmux/install.sh"

echo "Linking the local model endpoint (Inkling 2 Mini)..."
bash "$DOTFILES_ROOT/llama/install.sh"

echo "Linking Starship prompt..."
bash "$DOTFILES_ROOT/theme/install-starship.sh"

echo "Scheduling the VoxType vocabulary sync..."
bash "$DOTFILES_ROOT/voice-to-text/install.sh"

echo "Applying CodeBurn pricing overrides..."
bash "$DOTFILES_ROOT/codeburn/install.sh"

echo "Installing terminal-browser for Herdr App..."
bash "$DOTFILES_ROOT/herdr-app/install-browser-linux.sh"

echo "Linking Herdr app keys, settings, theme and mods..."
bash "$DOTFILES_ROOT/herdr-app/install.sh"

echo "Omarchy setup complete. Restart Bash or run: source ~/.bashrc"
