#!/usr/bin/env bash
# Scaffolds a mod from templates/<kind>/, registers it in mods.json (and, for a
# popup, keys.json), and syncs its _lib/ copies. Rolls back on failure.
set -euo pipefail

usage() {
	echo "Usage: $0 <name> panel" >&2
	echo "       $0 <name> popup \"<key>\"   (for example \"ctrl-space j\")" >&2
	exit 2
}
[[ $# -ge 2 ]] || usage

name="$1"
kind="$2"
key="${3:-}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
TPL="$ROOT/templates/$kind"
DEST="$ROOT/mods/$name"
MANIFEST="$ROOT/mods.json"
KEYS="$ROOT/keys.json"
APP_MODS="$HOME/.config/herdr-app/mods"

die() {
	echo "$1" >&2
	exit 1
}

[[ "$name" =~ ^[a-z][a-z0-9-]*$ ]] || die "Invalid mod name '$name' (use lowercase letters, digits, hyphens)."
[[ -d "$TPL" ]] || die "Unknown mod kind '$kind' (use panel or popup)."
[[ "$kind" != popup || -n "$key" ]] || usage
[[ ! -e "$DEST" ]] || die "Mod directory already exists: $DEST"
! jq -e --arg n "$name" 'any(.[]; .name == $n)' "$MANIFEST" >/dev/null || die "Mod already listed in mods.json: $name"
# install.sh would move a shipped mod with this name aside.
[[ ! -e "$APP_MODS/$name" || -L "$APP_MODS/$name" ]] || die "'$name' is a mod that Herdr ships. Pick another name."
if [[ "$kind" == popup ]] && jq -e --arg k "$key" 'any(.[]; has($k))' "$KEYS" >/dev/null; then
	die "keys.json already binds '$key'."
fi

manifest_backup=$(mktemp)
keys_backup=$(mktemp)
cp "$MANIFEST" "$manifest_backup"
cp "$KEYS" "$keys_backup"
rollback() {
	rm -rf "$DEST"
	cp "$manifest_backup" "$MANIFEST"
	cp "$keys_backup" "$KEYS"
	echo "Scaffold failed; rolled back." >&2
}
trap rollback ERR
trap 'rm -f "$manifest_backup" "$keys_backup"' EXIT

title=$(echo "$name" | awk -F- '{for (i=1; i<=NF; i++) $i=toupper(substr($i,1,1)) substr($i,2); print}' OFS=" ")

mkdir -p "$DEST"
for src in "$TPL"/*; do
	sed -e "s|__NAME__|$name|g" -e "s|__TITLE__|$title|g" "$src" >"$DEST/$(basename "$src")"
done

tmp=$(mktemp)
if [[ "$kind" == panel ]]; then
	jq --arg name "$name" --arg title "$title" --arg icon "mods/$name/icon.svg" \
		'. + [{name: $name, kind: "panel", title: $title, icon: $icon}]' "$MANIFEST" >"$tmp"
	mv "$tmp" "$MANIFEST"
else
	jq --arg name "$name" --arg key "$key" '. + [{name: $name, kind: "popup", key: $key}]' "$MANIFEST" >"$tmp"
	mv "$tmp" "$MANIFEST"
	jq --arg key "$key" --arg cmd "mod.open:$name" '.global[$key] = $cmd' "$KEYS" >"$tmp"
	mv "$tmp" "$KEYS"
fi

node "$ROOT/sync-lib.mjs"

echo "Created $kind mod '$name' at herdr-app/mods/$name."
echo "Next steps:"
echo "  1. Run bash herdr-app/install.sh, then mise run herdr-test."
echo "  2. Add a section to herdr-app/README.md and write herdr-app/docs/$name.md."
echo "  3. Run mise run docs-build."
