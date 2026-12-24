#!/usr/bin/env bash
set -euo pipefail

# Model endpoint on port 1234: Inkling 2 Mini, started on the first request and stopped after
# 15 minutes idle. Three systemd user units, linked from inkling/; no root needed. See README.md.

DOTFILES_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
SOURCE_DIR="$DOTFILES_ROOT/llama/inkling"
UNIT_DIR="$HOME/.config/systemd/user"

if [[ "$(uname -s)" != "Linux" ]]; then
	echo "llama: Linux-only (systemd + CUDA), skipping." >&2
	exit 0
fi

# The API key stays out of the repo. Make one on the first install, and keep it after that.
KEY_FILE="$HOME/.config/inkling/api.env"
if [[ ! -s "$KEY_FILE" ]]; then
	key="$(openssl rand -hex 32)"
	mkdir -p "$(dirname "$KEY_FILE")"
	(umask 077 && printf 'TENSORFOLD_API_KEY=%s\n' "$key" >"$KEY_FILE")
fi

mkdir -p "$UNIT_DIR"
for unit in inkling.socket inkling-proxy.service inkling.service; do
	ln -sfn "$SOURCE_DIR/$unit" "$UNIT_DIR/$unit"
done

# The Muse-Glimmer presets were linked here until 2026-12-05. Remove the link, which now dangles.
[[ -L "$HOME/models/presets.ini" ]] && rm "$HOME/models/presets.ini"

if systemctl --user daemon-reload 2>/dev/null; then
	systemctl --user enable --now inkling.socket >/dev/null
fi

# The old root unit for Muse cannot bind 1234 at the same time. Say so instead of asking for root here.
if systemctl is-enabled llama-server.service >/dev/null 2>&1; then
	echo "llama: llama-server.service (Muse) is still enabled and would take port 1234. Run:" >&2
	echo "  sudo systemctl disable --now llama-server.service" >&2
fi
