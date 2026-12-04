#!/usr/bin/env bash
set -euo pipefail

DOTFILES_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
# shellcheck disable=SC1091
source "$DOTFILES_ROOT/theme/palette.sh"

APP_DIR="$HOME/.config/herdr-app"
mkdir -p "$HOME/.local/bin"
ln -sfn "$DOTFILES_ROOT/herdr-app/herdr-browse" "$HOME/.local/bin/herdr-browse"
layout_json=
if [[ -f "$APP_DIR/layouts/main.json" ]]; then
	app_version=$(herdr-app --version 2>/dev/null | awk '{print $2}')
	panels_json=$(jq '[.[] | select(.kind == "panel") | .name]' "$DOTFILES_ROOT/herdr-app/mods.json")
	layout_json=$(jq -e --arg v "$app_version" --argjson panels "$panels_json" '
		def spaces: objects | select(.id == "spaces" and .content == {mod: "sheet-side", props: {part: "spaces"}});
		def tabs: objects | select(.id == "tabs" and .content.mod == "sheet-tabs");
		def pane_header: objects | select(.header.content.mod == "sheet-pane") | .header.content.mod;
		def panel: objects | select(.id == "panel" and .type == "column");
		def body: objects | select(.id == "panel-body" and .type == "stack" and (.children | type) == "array");
		if ([.. | spaces] | length) != 1 or ([.. | tabs] | length) != 1
			or ([.. | panel | .. | body] | length) != 1 then
			error("herdr-app: the shipped layout needs the unified Spaces, tabs, and panel blocks. Use Herdr 0.1.19 or later.")
		else
			(.. | spaces | .content) = {mod: "my-spaces"}
			| (.. | tabs | .content) = {mod: "my-tabs"}
			| (.. | pane_header) = "my-pane"
			| (.. | panel | .. | body | .children) |=
				reduce $panels[] as $p (.; if any(.[]; .id == $p) then . else . + [{id: $p, type: "block", content: {mod: $p}}] end)
			| (.options.pane_gaps.set[]? | .panel.corners.radii | arrays) |= [0, .[1], .[2], 0]
			| .cloned_from = {name: "main", version: $v}
		end' "$APP_DIR/layouts/main.json")
fi
mkdir -p "$APP_DIR/themes" "$APP_DIR/my-icons"

# The app applies these live; an invalid edit leaves <name>.error beside it.
# Settings are per OS: zoom (Cmd/Ctrl +/-) writes through the link, so one
# shared file would make each machine clobber the other's zoom.
[[ $(uname -s) == Darwin ]] && os=macos || os=linux
for f in keys.json settings.json programs.json my-icons/codex.png; do
	if [[ -f "$APP_DIR/$f" && ! -L "$APP_DIR/$f" ]]; then
		mv "$APP_DIR/$f" "$APP_DIR/$f.backup.$(date +%Y%m%d%H%M%S)"
	fi
	src=$f
	[[ $f == settings.json ]] && src=settings.$os.json
	ln -sf "$DOTFILES_ROOT/herdr-app/$src" "$APP_DIR/$f"
done

# Link every tracked mod listed in mods.json. The app does not hot-reload
# through these links; herdr-update re-shows the layout instead.
mkdir -p "$APP_DIR/mods" "$APP_DIR/layouts"
while IFS= read -r mod; do
	if [[ -e "$APP_DIR/mods/$mod" && ! -L "$APP_DIR/mods/$mod" ]]; then
		mv "$APP_DIR/mods/$mod" "$APP_DIR/mods/$mod.backup.$(date +%Y%m%d%H%M%S)"
	fi
	ln -sfn "$DOTFILES_ROOT/herdr-app/mods/$mod" "$APP_DIR/mods/$mod"
done < <(jq -r '.[].name' "$DOTFILES_ROOT/herdr-app/mods.json")

# Write the layout after the links exist so Herdr can load all its mods.
if [[ -n $layout_json ]]; then
	layout_tmp=$(mktemp "$APP_DIR/layouts/.my-main.XXXXXX")
	printf '%s\n' "$layout_json" >"$layout_tmp"
	mv "$layout_tmp" "$APP_DIR/layouts/my-main.json"
else
	echo "herdr-app: launch Herdr.app once, then re-run to generate the my-main layout." >&2
fi

# settings.json selects this theme by name. Generated so palette.sh stays the
# colour source of truth (JSON can't read variables).
cat >"$APP_DIR/themes/catppuccin-mocha.json" <<JSON
{
  "background": "$CATPPUCCIN_BASE",
  "foreground": "$CATPPUCCIN_TEXT",
  "selection": "$CATPPUCCIN_SURFACE2",
  "cursor": "$CATPPUCCIN_ROSEWATER",
  "ansi": [
    "$CATPPUCCIN_SURFACE1", "$CATPPUCCIN_RED", "$CATPPUCCIN_GREEN", "$CATPPUCCIN_YELLOW",
    "$CATPPUCCIN_BLUE", "$CATPPUCCIN_PINK", "$CATPPUCCIN_TEAL", "$CATPPUCCIN_SUBTEXT1",
    "$CATPPUCCIN_SURFACE2", "$CATPPUCCIN_RED", "$CATPPUCCIN_GREEN", "$CATPPUCCIN_YELLOW",
    "$CATPPUCCIN_BLUE", "$CATPPUCCIN_PINK", "$CATPPUCCIN_TEAL", "$CATPPUCCIN_SUBTEXT0"
  ],
  "colors": {
    "canvas": "$CATPPUCCIN_CRUST",
    "chrome": "$CATPPUCCIN_MANTLE",
    "popover": "$CATPPUCCIN_MANTLE",
    "surface": "$CATPPUCCIN_BASE",
    "raised": "$CATPPUCCIN_SURFACE0",
    "hover": "$CATPPUCCIN_SURFACE0",
    "border": "$CATPPUCCIN_SURFACE0",
    "selected": "$CATPPUCCIN_SURFACE1",
    "input": "$CATPPUCCIN_SURFACE1",
    "foreground": "$CATPPUCCIN_TEXT",
    "muted": "$CATPPUCCIN_SUBTEXT0",
    "dim": "$CATPPUCCIN_OVERLAY1",
    "peach": "$CATPPUCCIN_PEACH",
    "mauve": "$CATPPUCCIN_MAUVE",
    "sky": "$CATPPUCCIN_SKY",
    "sapphire": "$CATPPUCCIN_SAPPHIRE",
    "lavender": "$CATPPUCCIN_LAVENDER",
    "accent": "$CATPPUCCIN_BLUE",
    "accent_foreground": "$CATPPUCCIN_CRUST",
    "solid": "$CATPPUCCIN_BLUE",
    "solid_foreground": "$CATPPUCCIN_CRUST",
    "working": "$CATPPUCCIN_YELLOW",
    "blocked": "$CATPPUCCIN_RED",
    "done": "$CATPPUCCIN_GREEN",
    "idle": "$CATPPUCCIN_OVERLAY0",
    "unknown": "$CATPPUCCIN_OVERLAY1"
  }
}
JSON
