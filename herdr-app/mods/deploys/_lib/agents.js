// GENERATED from herdr-app/lib/agents.js. Edit the source, then run mise run herdr-sync.
// Shared agent launcher for panels and sidebar indicators.
import { agents, panes, run, spaces, terminals } from "herdr";
import { inShell } from "./exec.js";
import { isRunning, pickPane } from "./spaces.js";

// Splits a pane to the right in the shown tab of space `spaceId` (default: the
// active space) and runs `argv` there. The new pane starts in the folder of the
// pane it splits, so it prefers the pane in `cwd`. Does nothing while the same
// argv still runs an agent in that space. env sets variables for the command only.
// Returns true when it split a pane.
export function launchAgent({ spaceId, cwd, argv, env }) {
  const space = spaces().find((s) => (spaceId ? s.id === spaceId : s.active));
  if (!space) return false;
  const wrapped = inShell(argv, env);
  if (isRunning({ terminals: terminals(), agents: agents(), spaceId: space.id, argv: wrapped })) return false;
  const tab = space.tabs?.find((tb) => tb.active);
  const pane = pickPane({ panes: panes(), tabId: tab?.id, cwd });
  if (!pane) return false;
  run("pane.split", { direction: "right", pane: pane.pane, argv: wrapped });
  return true;
}
