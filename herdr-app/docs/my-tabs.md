# my-tabs design notes

`my-tabs` is a clone of Herdr's shipped `tabs` mod. It keeps upstream's tab bar and per-space panel memory, with two small marked customizations:

- `// lib`: imports `PANELS` from `./_lib/registry.js` (generated from `herdr-app/mods.json`).
- `// panels`: seeds `workspace.panels` on first launch with all panel mods from `mods.json`, filters out the stock `files` and `changes` panels, and renders one panel toggle button per enabled panel in manifest order.

## Why `my-tabs` seeds `workspace.panels`

`panel-body` mounts only its active child. A panel mod's `init()` does not run until its tab button already exists and the user opens it. Because `my-tabs` always mounts, seeding `workspace.panels` from `PANELS` in `my-tabs/main.js` ensures every panel button appears on first launch.
