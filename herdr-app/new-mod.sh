#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
	echo "Usage: $0 <name> <panel|popup>" >&2
	exit 2
fi

name="$1"
kind="$2"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
TPL="$ROOT/templates/$kind"
DEST="$ROOT/mods/$name"
MANIFEST="$ROOT/mods.json"

if [[ ! "$name" =~ ^[a-z][a-z0-9-]*$ ]]; then
	echo "Invalid mod name '$name' (use lowercase letters, digits, hyphens)." >&2
	exit 1
fi

if [[ ! -d "$TPL" ]]; then
	echo "Unknown mod kind '$kind' (missing template $TPL)." >&2
	exit 1
fi

if [[ -e "$DEST" ]]; then
	echo "Mod directory already exists: $DEST" >&2
	exit 1
fi

if jq -e --arg n "$name" 'any(.[]; .name == $n)' "$MANIFEST" >/dev/null; then
	echo "Mod already listed in mods.json: $name" >&2
	exit 1
fi

title=$(echo "$name" | awk -F- '{for (i=1; i<=NF; i++) $i=toupper(substr($i,1,1)) substr($i,2); print}' OFS=" ")

mkdir -p "$DEST"
for src in "$TPL"/*; do
	base=$(basename "$src")
	sed -e "s|__NAME__|$name|g" -e "s|__TITLE__|$title|g" "$src" >"$DEST/$base"
done

tmp=$(mktemp)
if [[ "$kind" == "panel" ]]; then
	jq --arg name "$name" --arg title "$title" --arg icon "mods/$name/icon.svg" \
		'. + [{name: $name, kind: "panel", title: $title, icon: $icon}]' \
		"$MANIFEST" >"$tmp"
else
	jq --arg name "$name" \
		'. + [{name: $name, kind: "popup", key: "ctrl-space ?"}]' \
		"$MANIFEST" >"$tmp"
fi
mv "$tmp" "$MANIFEST"

node "$ROOT/sync-lib.mjs"

echo "Created $kind mod '$name' at herdr-app/mods/$name."
echo "Next steps:"
echo "  1. Run herdr-app/install.sh"
if [[ "$kind" == "popup" ]]; then
	echo "  2. Set the shortcut in herdr-app/mods.json and add \"<key>\": \"mod.open:$name\" to herdr-app/keys.json"
	echo "  3. Add a section to herdr-app/README.md and herdr-app/docs/$name.md"
	echo "  4. Run mise run docs-build"
else
	echo "  2. Add a section to herdr-app/README.md and herdr-app/docs/$name.md"
	echo "  3. Run mise run docs-build"
fi
