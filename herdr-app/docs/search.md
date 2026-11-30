# search design notes

`search` is a popup mod (`ctrl-space /`) split into `main.js` (terminal reads and overlay wiring), `view.js` (list, preview, and status line), and `model.js` (pure matching and `lineKind`, tested in `model.test.mjs`).

## No-cache design

Nothing runs while the popup is closed. On open, `main.js` reads every live terminal's visible screen and last 1,000 lines of scrollback in parallel via `hc read --json`. Screen results appear immediately (~50 ms); scrollback fills in behind a "searching scrollback…" indicator. Measuring showed a 30-second background sweep added staleness with no real speed gain.

## Layout and list scrolling

- Both the popup and the results list use explicit pixel widths and heights. Without hard caps, a long minified scrollback line expands flex children to the window width.
- List scrolling uses `_lib/popup-list.js` (manual absolute scroll offsets), because `overflow_y_scrollbar()` does not cap a popup container's own height here.
- `model.js` uses plain case-insensitive substring matching (no `RegExp` from user input) and ranks hits by weakest matching word across `name`, `cwd`, `screen`, and `scrollback`.
- `lineKind` applies a plain-text readability heuristic in the preview pane because `hc read` strips ANSI colour codes.
