// Search popup: find a live terminal on any machine by name, cwd, screen, or scrollback.
import { View } from "gpui-kit";
import { agents, checking, closeOverlay, hc, panes, props, run, spaces, terminals, theme } from "herdr";
import { createPopupList } from "./_lib/popup-list.js";
import { clampSelection } from "./_lib/select.js";
import { search } from "./model.js";
import { renderSearch } from "./view.js";

const SCROLLBACK_LINES = "1000";
const MAX_RESULTS = 20;

function buildEntries() {
  const tabCtx = new Map();
  for (const w of spaces()) for (const tb of w.tabs) tabCtx.set(tb.id, { spaceName: w.name, tabName: tb.name });
  const paneByTerminal = new Map(panes().map((p) => [p.terminal, p]));
  const agentByAddress = new Map(agents().map((a) => [a.address, a]));

  return terminals()
    .filter((t) => t.state === "live")
    .map((t) => {
      const pane = paneByTerminal.get(t.address);
      const ctx = pane ? tabCtx.get(pane.tab) : null;
      const agent = agentByAddress.get(t.address);
      const cwd = t.cwd || pane?.cwd || "";
      const base = cwd.replace(/\/+$/, "").split("/").pop();
      const title = ctx?.spaceName || base || t.address;
      return {
        address: t.address,
        name: [title, agent?.program?.name].filter(Boolean).join(" "),
        cwd,
        screen: "",
        scrollback: "",
        title,
        status: agent?.status ?? null,
      };
    });
}

export default class Search extends View {
  init(_props, cx) {
    this.entries = buildEntries();
    this.pending = 0;
    this.handle = cx.focus_handle();
    this.list = createPopupList({
      placeholder: "Search terminals…",
      rows: () => this.hits().slice(0, MAX_RESULTS),
      onPick: (hit, cx) => this.pick(hit, cx),
      onClose: () => this.close(),
      cx,
    });

    if (checking()) return;

    for (const e of this.entries) {
      cx.spawn(async (cx) => {
        try {
          const r = await hc(["read", "--json", e.address]);
          if (r.code === 0) e.screen = JSON.parse(r.stdout).text ?? "";
        } catch {}
        cx.notify();
      });
      this.pending++;
      cx.spawn(async (cx) => {
        try {
          const r = await hc(["read", "--json", "--lines", SCROLLBACK_LINES, e.address]);
          if (r.code === 0) e.scrollback = JSON.parse(r.stdout).text ?? "";
        } catch {
        } finally {
          this.pending--;
          cx.notify();
        }
      });
    }
  }

  close() {
    closeOverlay(props().overlay);
  }

  hits() {
    return search(this.entries, this.list.state.query);
  }

  pick(hit) {
    if (!hit) return;
    this.close();
    const isAgent = agents().some((a) => a.address === hit.address);
    run(isAgent ? "agent.focus" : "pane.focus", { terminal: hit.address });
  }

  render() {
    const allHits = this.hits();
    const hits = allHits.slice(0, MAX_RESULTS);
    this.list.state.sel = clampSelection(this.list.state.sel, hits.length);
    return renderSearch(
      {
        entries: this.entries,
        pending: this.pending,
        allHits,
        hits,
        sel: this.list.state.sel,
        list: this.list,
        handle: this.handle,
      },
      theme(),
      {
        onKeyDown: (e, cx) => this.list.key(e, cx),
        onPickIndex: (i, h, cx) => {
          this.list.state.sel = i;
          this.pick(h, cx);
        },
      },
    );
  }
}
