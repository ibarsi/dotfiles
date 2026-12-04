# Browser previews in Herdr

Research snapshot for 2026-12-04. This assessment compares upstream source and documentation with the tracked Herdr App setup.

## Recommendation

Trial **terminal-browser in a normal Herdr App split** for local development previews and generated HTML. A person and an agent can use the same page beside their conversation. Test that workflow before you add a shortcut or a dependency to bootstrap. Keep Zen for normal browser use.

If manual splits prove useful, use **Cockpit's terminal-browser launcher as a reference** for a small Herdr App adapter. Its code selects the source terminal, opens a split, and reuses the browser for that terminal. This is a separate path from Cockpit's macOS Chromium side browser. [Cockpit adapter](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/herdr/tui/cli/src/browse.rs#L354-L430)

If direct feedback on page elements becomes a regular part of frontend review, trial **Cockpit's Chromium side browser** on the Mac. Its element picker attaches page context to the feedback and sends it to the agent that owns the page. Use **Abrahamism's Browser tabs** if you want a small index for a separate Chromium window that an agent can control.

## What each option adds

| Option | What Herdr shows | What the agent can do |
| --- | --- | --- |
| terminal-browser | The interactive page in a terminal split | Open development URLs and HTML files, inspect elements, use the page, and take a screenshot |
| Abrahamism Browser tabs | A list of titles and URLs for a configured browser profile | Control tabs in a separate Chromium window through the launcher CLI |
| Cockpit browser | A Chromium window aligned over a Herdr App block | Drive a page through Cockpit and receive feedback attached to a specific page element |

### terminal-browser

The browser uses Electron to render Chromium offscreen and the Kitty graphics protocol to draw pixels in the terminal. Its CLI lets an agent inspect and interact with a page that a person can see. Its SSH mode renders on the local computer and sends browser traffic through an SSH connection to the remote host. This mode can reach a development server on the remote host's loopback interface. [Browser README](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/README.md) · [Agent skill](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/skill/terminal-browser/SKILL.template.md)

The bundled Herdr plugin targets the Herdr TUI. Its pane adapter detects `HERDR_PANE_ID`, calls the TUI's `herdr pane` commands, and can change the TUI's Kitty graphics setting. Herdr App supports Kitty graphics in terminal panes. Its mod API has no web view. A split created through Herdr App avoids a dependency on the TUI plugin. [TUI plugin](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/herdr-plugin/README.md) · [Pane adapter source](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/pixel/packages/pixel/src/terminal/terminals/herdr.ts) · [Herdr App mod limits](https://github.com/herdrdev/herdr-app/blob/v0.1.20/defaults/AGENTS.md#L37-L42) · [Herdr App terminal graphics](https://github.com/herdrdev/herdr-app/blob/v0.1.20/defaults/AGENTS.md#L882-L883)

Upstream documents usage telemetry and crash reports. The app provides separate settings for each and a common opt-out via `DO_NOT_TRACK=1` or `TERMINAL_BROWSER_NO_TELEMETRY=1`. Its browser engine and graphics transport add resource use that this review did not measure. [Telemetry and architecture](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/README.md)

### Abrahamism Browser tabs

The launcher requires Node.js 22 or later and an installed Chromium browser, such as Brave, Chrome, Edge, or Chromium. It opens that browser in a separate desktop window with a dedicated profile. The launcher uses Chrome DevTools Protocol (CDP) for page control. The mod reads the profile's local state file, lists page titles and URLs over loopback, and activates the selected tab. The launcher can assign tabs to named agent sessions. The mod itself lists the profile's page tabs regardless of the selected Herdr workspace. [Launcher README](https://github.com/Abrahamism/herdr-browser/blob/db47eb19982a7b9aefb28a3e62e26301a321e62b/README.md) · [Recipe](https://github.com/Abrahamism/herdr-browser/blob/db47eb19982a7b9aefb28a3e62e26301a321e62b/RECIPE.md) · [Mod source](https://github.com/Abrahamism/herdr-browser/blob/db47eb19982a7b9aefb28a3e62e26301a321e62b/mods/browser-tabs/main.js)

The current mod polls every three seconds, even when hidden. It parses a configurable refresh interval, but its timer still uses the fixed default. The launcher supports named profiles and unpacked extensions. Its optional Brave profile import copies cookies, login data, and extensions into an automation profile. The standalone browser and its own tabs already cover much of the interaction this panel adds. [Mod source](https://github.com/Abrahamism/herdr-browser/blob/db47eb19982a7b9aefb28a3e62e26301a321e62b/mods/browser-tabs/main.js) · [Launcher README](https://github.com/Abrahamism/herdr-browser/blob/db47eb19982a7b9aefb28a3e62e26301a321e62b/README.md)

### Cockpit browser

Cockpit uses terminal-browser for its default side browser. On macOS it also provides a Chromium side browser, which requires the Cockpit hub and a pinned download of Electron and agent-browser. The download is about 130 MB. The Electron window follows the Herdr block. It provides session-specific tabs, viewport presets, DevTools, and the element picker. A note can include a selector, visible text, a cropped screenshot, and the source location for a supported React development build. [Browser guide](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/docs/browser.md) · [Recipe](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/packages/browser/RECIPE.md)

The package includes a generated copy of the mod. The source checks whether the `web` block is active in `panel-body` and whether the Cockpit `work` view is active. A block alone does not prove that the browser will dock or follow focus in `my-main`. The terminal link handler passes remote terminals through to Herdr. It only routes local terminals to Cockpit's side browser. [Package README](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/packages/browser/README.md) · [Docking view](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/packages/browser/mods/cockpit-browser/web.js) · [Link handler](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/packages/browser/mods/cockpit-browser/link.js)

Cockpit separates tabs by agent session and shares the browser profile by default. It can create distinct profiles per repository or worktree. Cookies and history reside under the Cockpit configuration directory. Screenshots and logs reside in its cache. Its local CDP endpoint lets programs under the same account access tabs. An explicit Send action submits the notes and element context to the agent. The agent's usual model data path then applies. [Browser guide](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/docs/browser.md) · [Hub security](https://github.com/quaresc/cockpit/blob/3aff66a9d9c7aa0150dbf3733f0af7233b9ab6c1/SECURITY.md)

## Fit with the tracked Herdr App setup

The Mac runs Herdr App 0.1.20 with herdr-core 0.1.23 and the `my-main` layout. The `herdr` and `terminal-browser` commands were absent from the checked PATH. The installer derives `my-main` from the shipped layout and adds the panels from the mod manifest. That layout already has a right panel for Files, Changes, and the tracked mods. Use a normal terminal split for the first browser trial. Route any later shortcut from the selected space and machine. Track any durable layout changes in the installer so a reinstall does not discard them. [Herdr App setup](../../README.md) · [Layout installer](../../install.sh) · [Mod manifest](../../mods.json)

A split inherits the selected terminal or space's machine. A split in an Omen space needs the browser and its runtime on the Omen. For a Mac browser, open a local pane and reach the Omen server through an SSH port forward or terminal-browser's SSH mode. Test remote page access and agent control independently. [Herdr App split source](https://github.com/herdrdev/herdr-app/blob/v0.1.20/src/window.rs#L2976-L2993) · [terminal-browser SSH guide](https://github.com/zenbu-labs/terminal-browser/blob/92cd23b2ffd139539085adb5afd9c54f8a92f0e8/README.md#ssh)

1. Open a local development URL and a generated HTML file in separate browser tabs in a split.
2. Check resize, scroll, text input, and copy and paste.
3. Ask the agent to inspect the page and take a screenshot.
4. Repeat with a second worktree and confirm the command selects the correct browser.
5. If remote access matters, test the Mac-to-Omen route with the development server on the Omen loopback interface.

The review did not measure browser resource use or test interactive focus, browser action targeting, and remote rendering end to end.
