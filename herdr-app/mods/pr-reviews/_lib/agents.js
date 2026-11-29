// GENERATED from herdr-app/lib/agents.js. Edit the source, then run mise run herdr-sync.
// Shared agent launcher for panels and sidebar indicators.
import { agents, panes, run, spaces, terminals } from "herdr";
import { inShell } from "./exec.js";
import { isRunning, pickPane } from "./spaces.js";

export function launchAgent({ spaceId, cwd, argv }) {
  const space = spaceId ? spaces().find((s) => s.id === spaceId) : spaces().find((s) => s.active);
  if (!space) return false;
  const wrapped = inShell(argv);
  if (isRunning({ terminals: terminals(), agents: agents(), spaceId: space.id, argv: wrapped })) {
    return false;
  }
  const tab = space.tabs?.find((tb) => tb.active) ?? space.tabs?.[0];
  const pane = pickPane({ panes: panes(), tabId: tab?.id, cwd });
  if (!pane) return false;
  run("pane.split", { direction: "right", pane: pane.pane, argv: wrapped });
  return true;
}
