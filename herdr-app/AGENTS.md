# Herdr app authoring guide

Read this file before you change any file in `herdr-app/`. Edit tracked files here, never the symlinks in `~/.config/herdr-app/`.

## Where does it go

| What | Location | Rule |
|---|---|---|
| Shared helper | `herdr-app/lib/<topic>.js` | Add a helper only when two or more mods use it today. |
| Shared icon | `herdr-app/lib/icons/<name>.svg` | Reference as `mods/<mod>/_lib/icons/<name>.svg`. |
| Pure logic | `mods/<mod>/model.js` or `model/<part>.js` | No `herdr` or `gpui-*` imports. Test every export in `*.test.mjs`. |
| Render trees | `mods/<mod>/view.js` or `view/<part>.js` | Pure functions of `(state, t, handlers)`. No `exec` or timers. |
| State and wiring | `mods/<mod>/main.js` | Mod class: `init`, state, timers, fetch, handlers, `render`. |
| Mod-only icon | `mods/<mod>/<name>.svg` | Reference as `mods/<mod>/<name>.svg`. |
| Registration | `herdr-app/mods.json` | Single source of truth for `install.sh`, `bootstrap-verify`, and `my-tabs`. |
| Popup key | `herdr-app/keys.json` | Must match the `key` field in `mods.json` with `mod.open:<name>`. |

## Shared library (`herdr-app/lib/`)

Check `lib/` before you write a helper. A mod imports shared code only as `./_lib/<file>.js`. Never edit `_lib/` by hand.

- `format.js`: `relTime`, `plural`, `dateKey`, and `money`.
- `argocd.js`: `MGT_CONTEXTS`, `PICK_CONTEXT`, `APPS_SH`, `parseApps`, and `prApp`.
- `exec.js`: `loginExec`, `sq`, `inShell`, and `openUrl`.
- `spaces.js`: pure `machineOf`, `spaceOf`, `isRunning`, and `pickPane`.
- `agents.js`: `launchAgent` for splitting a terminal pane with a deduplicated agent.
- `poll.js`: pure `nextAction` polling state machine.
- `panel.js`: `isShown`, `spaceInfo`, and `createPoller`.
- `ui.js`: `TEXT`, `SPIN_MS`, `alpha`, `Icon`, `Panel`, `PanelHeader`, `Badge`, `IconButton`, `Row`, `Chevron`, `Link`, `CodeBlock`, `Message`, and `Busy`.
- `popup-list.js`: filterable virtual-list helper for popups (with `select.js`).

## Sync and checks

Run `mise run herdr-sync` after you change `lib/`, `mods.json`, or a mod's `./_lib/` imports. The tool copies only imported files and removes unused copies.

Run these checks before you commit or open a PR:

- `mise run herdr-test` (runs `herdr-sync-check`, all `node --test` suites, and `herdr-app check` for every mod)
- `herdr-update --check`
- `mise run herdr-settings-check`

## Add a new mod

Run `mise run herdr-new-mod <name> <panel|popup>`. Then complete the manual steps it prints:

1. Run `herdr-app/install.sh`.
2. For a popup, add the key binding to `herdr-app/keys.json`.
3. Add a short section in `herdr-app/README.md` and a design note in `herdr-app/docs/<name>.md`.
4. Run `mise run docs-build`.

## Clones and settings parity

- Cloned mods (`my-spaces/main.js`, `my-tabs/main.js`): change only lines that end with a marker comment (such as `// lib`, `// panels`, or `// local: <ref>`). Run `herdr-update --check` afterwards to verify clean three-way merges.
- Settings: `settings.macos.json` and `settings.linux.json` differ only in `zoom`, `font_size`, and `font_weight`. Apply any other change to both files, then run `mise run herdr-settings-check`.

## Runtime rules

Follow Herdr's upstream authoring guide at `~/.config/herdr-app/AGENTS.md`. Key rules here:

- Keep instance state in `init`, not at module scope.
- Do not store a `cx` handle for later use.
- Guard side effects (timers, `exec`, `setShared`) with `if (!checking())` in `init`.
- Use timers only for data fetches.
- Read colours only from `theme()`; do not write hex colour literals.
- Do not call `toLocale*` with options; the embedded JS runtime ignores them.

## Shared space data (`spaces.info`)

`my-spaces/indicators.js` publishes `shared("spaces.info")` as a map from space id to `{ repo, branch, pr, machine, cwd }`. Read the active space's entry with `spaceInfo()` from `./_lib/panel.js`.
