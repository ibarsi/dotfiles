// GENERATED from herdr-app/lib/spaces.js. Edit the source, then run mise run herdr-sync.
// Pure helpers for spaces, remote machine addresses, panes, and running agents.

export function machineOf(address) {
  if (!address || !address.includes("/")) return null;
  return address.split("/")[0] || null;
}

// Sidebar space id a core terminal belongs to, or null. Remote space ids carry
// a `machine/` prefix that the terminal's own label omits.
export function spaceOf(tm) {
  const sp = tm?.labels?.["herdr.space"];
  if (!sp) return null;
  const m = tm.machine ?? machineOf(tm.address);
  return m ? `${m}/${sp}` : sp;
}

export function isRunning({ terminals = [], agents = [], spaceId, argv }) {
  const wanted = Array.isArray(argv) ? argv.join("\0") : "";
  return terminals.some(
    (tm) =>
      tm.state === "live" &&
      spaceOf(tm) === spaceId &&
      tm.argv?.join("\0") === wanted &&
      agents.some((a) => a.address === tm.address),
  );
}

export function pickPane({ panes = [], tabId, cwd }) {
  const tabPanes = panes.filter((p) => p.tab === tabId && p.terminal);
  return tabPanes.find((p) => cwd && p.cwd === cwd) ?? tabPanes[0] ?? null;
}
