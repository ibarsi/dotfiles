# Herdr app

Settings, keybindings, mods, and Catppuccin Mocha theme for the Herdr desktop app (`/Applications/Herdr.app` on macOS, `/usr/bin/herdr-app` on Omarchy). Both platforms read `~/.config/herdr-app/`, so one tracked setup keeps the Mac and Omarchy in sync.

For authoring rules, shared library layout, and scaffolding a new mod, read [herdr-app/AGENTS.md](AGENTS.md).

## Installation

1. Install Herdr 0.1.19 or later and launch it once to create its mods and layouts.
2. Run `bash herdr-app/install.sh` from the repository root (also called by `bootstrap.sh` and `bootstrap-omarchy.sh`). Existing unlinked files move aside as `<name>.backup.<timestamp>`.
3. Pick the custom layout once: `herdr-app do layout.switch '{"name":"my-main"}'` (or press Ctrl-Shift-L).

Some bindings in `keys.json` use `cmd-…` for macOS; the `ctrl-space` prefix, Alt, and Ctrl-Alt bindings work on both macOS and Linux. On Omarchy, Hyprland sends Ctrl-Shift-C/V only to windows tagged `terminal`, so add `o.window("herdr-app", { tag = "+terminal" })` to `~/.config/hypr/hyprland.lua` (not tracked here) for Super-C/V copy and paste.

After step 3, `herdr-update --check` ends with "All customizations fit" on a correctly set up machine.

## Browser panes

From an agent terminal or shell in Herdr App, run `herdr-browse` with a URL or an HTML file path.
Herdr adds a browser pane to the same tab. The browser runs on the same machine as the source terminal.
In an Omen tab, `localhost` and relative file paths refer to Omen.

```sh
browser=$(herdr-browse http://127.0.0.1:3000)
herdr-browse action "$browser" -- snapshot -i
```

Keep the returned browser key for later actions. Each call opens a new pane.
Close the pane when the preview is complete.
The launcher uses the source terminal's Herdr App labels and sends graphics through the terminal stream.
This lets a Mac window display browser panes from Omen through its existing Herdr connection.
The launcher skips the startup graphics probe because the browser can start before Herdr attaches its terminal view.

On macOS, Homebrew installs `terminal-browser` from the Brewfile. On Omarchy, the bootstrap script installs a verified upstream release.
Both bootstraps link `herdr-browse` in `~/.local/bin`. Run `herdr-browse --help` for the command syntax.

## What is tracked

- `keys.json`: linked into `~/.config/herdr-app/`. On top of the app defaults it adds the Ctrl-Space prefix bindings from the old herdr TUI: split (`h`/`v`, Alt-Enter), close pane (`x`, Alt-Esc), zoom (`z`), new and rename tab (`c`/`r`), close tab (Ctrl-K), new, rename and close space (Shift-C/R/K), the popups (`/` search, `u` reopen), Alt-arrows for tabs and spaces, Ctrl-Alt-arrows to focus panes and Alt-1..9 for tabs. Because the file is edited, app updates no longer add new default shortcuts to it; `herdr-update` lists them so you can add them by hand.
- `settings.macos.json` / `settings.linux.json`: linked as `settings.json` per OS. Both use `catppuccin-mocha`, enable font ligatures, and set `worktrees.directory` to `~/worktrees`. The app writes through the link, so zoom (Cmd +/-) and other Settings changes land in that platform's file and show up in `git diff`. Only `zoom`, `font_size`, and `font_weight` may differ (`mise run herdr-settings-check`; commit an intentional difference with `SKIP=herdr-settings-sync`).
- `themes/catppuccin-mocha.json`: generated from [palette.sh](../theme/palette.sh) on install.
- `mods.json`: manifest of all tracked mods read by `install.sh`, `bootstrap-verify`, `my-tabs`, and `sync-lib.mjs`.
- `lib/`: shared helpers synced into each mod's `_lib/` folder via `mise run herdr-sync`.

## Mods

### Sidebar (`my-spaces`)

Clones Herdr's `spaces` mod and adds PR numbers (coloured by CI, draft, or merge queue), listening ports, deploy/review/conflict icons, a left-edge agent status bar, branch-first titles, and sticky worktree grouping. Click `#PR` to open GitHub, the conflict icon to start a `/rebase` agent, the red magnifier to start `/ci-triage`, or the comment/deploy icons to open the matching panel. See [docs/my-spaces.md](docs/my-spaces.md).

### Unified tabs (`my-tabs`)

Uses Herdr's `sheet-tabs` mod so the active tab, header, and terminal share one surface. The custom panel buttons are Deploys, PR Reviews, and Code Burn. Each space retains its panel choice. See [docs/my-tabs.md](docs/my-tabs.md).

### Pane headers (`my-pane`)

The header shows the program icon when available. If the pane has no icon, the header shows its name.
The header also shows the folder, branch, and agent state.

`programs.json` sets the Codex icon to a white OpenAI knot on a transparent background. The installer links the override and PNG on macOS and Omarchy. [LobeHub OpenAI icon](https://lobehub.com/icons/openai)

### Deploys panel (`deploys`)

Shows branch-deploy status from GitHub PR comments reconciled against live ArgoCD health, local Kind deploy status, unhealthy pod triage, inline stage/pod logs, and one-click Claude investigation panes. See [docs/deploys.md](docs/deploys.md).

### PR Reviews panel (`pr-reviews`)

Shows the active space's PR with an Overview tab (status, reviewers, active agents, description) and a read-only Comments tab (newest first, author/unresolved filters, diff hunks, and one-click `/review-judge` or `/pr-babysit` agent launches). See [docs/pr-reviews.md](docs/pr-reviews.md).

### Code Burn panel (`codeburn`)

Shows work (Vertex) coding-agent spend across paired devices: month-to-date and projected total, 30-day trend, per-space burn and live agents, totals, models stacked bar, and projects. See [docs/codeburn.md](docs/codeburn.md).

### Search popup (`search`)

Opened with `ctrl-space /`. Searches live terminals across all machines by space/tab name, cwd, visible screen, and the last 1,000 lines of scrollback, with a live preview pane. See [docs/search.md](docs/search.md).

### Reopen popup (`reopen`)

Opened with `ctrl-space u`. Lists stopped Claude Code, Codex, and Antigravity CLI sessions from the last 7 days across all machines and resumes the selected session in its matching space. See [docs/reopen.md](docs/reopen.md).

## Updating

- `mise run herdr-test`: runs `herdr-sync-check`, all `node --test` suites, and `herdr-app check` on every mod.
- `herdr-update`: updates `herdr-core` on this computer and connected machines, checks upstream changes to the clones, and reports runtime errors. Use `--check` to inspect compatibility without updating the cores. Use `--apply` to accept clean merges and snapshot updates. Both modes regenerate `my-main` and reload it when it is active.
- The app does not reload mods through the symlinks. After an edit, switch layouts away and back (`herdr-update --check` does this).
- An invalid `keys.json` or `settings.json` keeps the last good version and writes the reason to `~/.config/herdr-app/keys.error` or `settings.error`. `ctrl-alt-shift-escape` resets the layout and keys if a binding locks you out.
- The app updates itself, and its first start after an update rewrites the shipped mods, so run `herdr-update` again after an app restart.

[Repository index](../README.md)
