# Herdr app authoring guide

Read this file before you change any file in `herdr-app/`. Edit tracked files here, never the symlinks in `~/.config/herdr-app/`.

## Where does it go

| What | Location | Rule |
|---|---|---|
| Shared helper | `herdr-app/lib/<topic>.js` | Add a helper only when two or more mods use it today. |
| Shared icon | `herdr-app/lib/icons/<name>.svg` | Reference as `mods/<mod>/_lib/icons/<name>.svg`. |
| Pure logic | `mods/<mod>/model.js` or `model/<part>.js` | No `herdr` or `gpui-*` imports. Test every export in `*.test.mjs`. |
| Render trees | `mods/<mod>/view.js` or `view/<part>.js` | Functions of `(state, t, handlers)` that return elements. No `exec`, timers or state changes. `main.js` `render()` only builds `state` and `handlers` and calls one view function. |
| State and wiring | `mods/<mod>/main.js` | Mod class: `init`, state, timers, fetch, handlers, `render`. |
| Mod-only icon | `mods/<mod>/<name>.svg` | Reference as `mods/<mod>/<name>.svg`. |
| Registration | `herdr-app/mods.json` | Single source of truth for `install.sh`, `bootstrap-verify`, and `my-tabs`. |
| Popup key | `herdr-app/keys.json` | Must match the `key` field in `mods.json` with `mod.open:<name>`. |

## Shared library (`herdr-app/lib/`)

Check `lib/` before you write a helper. A mod imports shared code only as `./_lib/<file>.js`. Never edit `_lib/` by hand.

These are the helpers that mods import. Read the comment above each one before you use it.

- `exec.js`: `loginExec(bin, args, opts)` runs a user tool (`gh`, `argocd`, `kubectl`) through a login shell, so it gets a terminal's PATH. `opts.on` is a machine name or falsy. `openUrl(cx, url)`.
- `agents.js`: `launchAgent({ spaceId, cwd, argv })` splits an agent pane into a space's shown tab. It does nothing while the same argv still runs there.
- `panel.js`: `isShown(modId)`, `activeSpace()`, `spaceInfo()`, and `createPoller({ modId, every, key, fetch, onReset, resetOnShow })`. Read `poller.state.loading`.
- `popup-list.js`: `createPopupList({ placeholder, rows, onPick, onClose, cx })` owns the filter input, focus, arrow keys (they wrap) and the scrolled row list. Wrap the popup root in `list.frame(...)`.
- `ui.js`: `TEXT`, `alpha`, `Panel`, `PanelHeader`, `Badge`, `IconButton`, `Row`, `Chevron`, `Link`, `Message`, and `Busy`. These components read `theme()` themselves.
- `format.js`: `relTime` (`5m ago`) and `plural`. Pure, so `model.js` files can import it.
- `argocd.js`: `MGT_CONTEXTS`, `PICK_CONTEXT`, `APPS_SH`, `parseApps`, and `remoteApp`. Pure.
- `spaces.js`: `machineOf` and `spaceOf`. Pure.

The other exports (`poll.js`, `select.js`, `inShell`, `isRunning`, `pickPane`) exist for the helpers above and their tests. A mod does not import them.

When a mod needs one of these behaviours with a difference, change the helper and its callers. Do not fork a local copy.

## Sync and checks

Run `mise run herdr-sync` after you change `lib/`, `mods.json`, or a mod's `./_lib/` imports. The tool copies only imported files and removes unused copies.

Run these checks before you commit or open a PR:

- `mise run herdr-test` (runs `herdr-sync-check`, all `node --test` suites, and `herdr-app check` for every mod)
- `herdr-update --check`
- `mise run herdr-settings-check`

## Add a new mod

Run `mise run herdr-new-mod <name> panel` or `mise run herdr-new-mod <name> popup "<key>"`. It copies `templates/<kind>/`, adds the mod to `mods.json` (and a popup's key to `keys.json`), and syncs `_lib/`. The templates show the standard shape of `main.js`, `view.js` and `model.js`. Then:

1. Run `bash herdr-app/install.sh`, then `mise run herdr-test`.
2. Add a short section in `herdr-app/README.md` and a design note in `herdr-app/docs/<name>.md`.
3. Run `mise run docs-build`.

A sidebar indicator is not a mod. Add it to `my-spaces/indicators.js` and its pure logic to `my-spaces/model.js`.

## Clones and settings parity

- Cloned mods (`my-spaces/main.js`, `my-tabs/main.js`): change only lines that end with a marker comment (such as `// lib`, `// panels`, or `// local: <ref>`). Run `herdr-update --check` afterwards to verify clean three-way merges.
- Settings: `settings.macos.json` and `settings.linux.json` differ only in `zoom`, `font_size`, and `font_weight`. Apply any other change to both files, then run `mise run herdr-settings-check`.

## Runtime rules

Follow Herdr's upstream authoring guide at `~/.config/herdr-app/AGENTS.md`. Key rules here:

- Keep instance state in `init`, not at module scope. `my-spaces/indicators.js` is the one exception, and its comment explains why.
- Do not store a `cx` handle for later use.
- Guard side effects (timers, `exec`, `setShared`) with `if (!checking())` in `init`.
- Use timers only for data fetches.
- Read colours only from `theme()`; do not write hex colour literals.
- Do not call `toLocale*` with options; the embedded JS runtime ignores them.

## Shared space data (`spaces.info`)

`my-spaces/indicators.js` publishes `shared("spaces.info")` as a map from space id to `{ repo, branch, pr, machine, cwd }`. Read the active space's entry with `spaceInfo()` from `./_lib/panel.js`.
