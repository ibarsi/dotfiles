# karabiner

macOS-only keyboard remapping, installed from the Brewfile and configured by this topic.

## Installation

On macOS, [bootstrap](../macos/README.md#bootstrap) runs `bash karabiner/install.sh`. To refresh only this topic, run that command from the repository root. Omarchy manages this application natively; its bootstrap does not run this installer.

The installer links the six [complex modification assets](complex_modifications) and updates only the selected profile in `~/.config/karabiner/karabiner.json`.

## Keyboard Tuning

Bootstrap applies fast key repeat and a short initial repeat delay, disables
the press-and-hold accent-character popup, and maps Caps Lock to left Control
through Karabiner-Elements.

Karabiner-Elements is installed through the Brewfile. The `karabiner/` topic
links rules for Brave, Zen, Slack, Discord, Linear, and Obsidian. It enables the
rules in the selected Karabiner profile. In all six apps, Control-Left/Right moves
by word, Control-Shift-Left/Right selects by word, and Control-X/C/V cuts,
copies, and pastes. These mappings emit the corresponding Option or Command
shortcuts; Control keeps its normal behavior in other apps.

Browser rules also cover new, close, and reopen tab; address bar; find; and
reload. Zen retains its native Control-Tab and Control-Shift-Tab navigation.
Slack maps Control-K to Quick Switcher and Control-G to message search.
Discord carries the same Control-T/F/R/K/G mappings as Slack. In these four
apps, Control-Delete emits Command-Delete.

Linear (`com.linear`) maps Control-T/W/F/K to its tab, find, and command-menu
shortcuts. Its Control-Delete emits Option-Delete to remove a word while
editing: Command-Delete can delete a selected issue in Linear. Linear keeps
its native Control-Tab and Control-R shortcuts.

Obsidian (`md.obsidian`) has these shortcuts:

| Shortcut | Action |
| --- | --- |
| Control-T / Control-W | Open / close a tab |
| Control-Shift-T | Reopen a closed tab |
| Control-Tab / Control-Shift-Tab | Move to the next / previous tab with Obsidian's native shortcuts |
| Option-Up / Option-Down | Open the previous / next note in File Explorer order |
| Control-F / Control-G | Find text in the current note / search the vault |
| Control-K or Control-L | Open Quick Switcher |
| Control-P | Open the command palette |
| Control-Delete | Delete to the start of the line |

Option-Up and Option-Down follow the File Explorer sort order across folders.
They skip folders without notes and expand the folder that contains the
destination note. Enable **Command line interface** and **Allow executing
arbitrary code via eval** under **Settings > General** to use these two shortcuts.
See [Obsidian CLI](https://obsidian.md/help/cli).

In Obsidian, use the command palette if you need to reload the app. This
command can discard unsaved edits, so the rule leaves Control-R unmapped.

Karabiner must have its Input Monitoring permission approved once in
**System Settings → Privacy & Security → Input Monitoring**. Re-run
`./bootstrap.sh` after a fresh Karabiner install if its profile did not yet
exist during the first bootstrap.

## Verification

Confirm Input Monitoring permission, check the selected profile in Karabiner, and try the relevant shortcut in the target app. Changes should remain app-scoped.

## Related documentation

[macOS defaults](../macos/README.md#macos-system-defaults)

[Repository index](../README.md)
