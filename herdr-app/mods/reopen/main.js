// Reopen popup: list stopped agent sessions on every machine and resume one.
//
// Placement: mod.json overlays only take "at": "top" or the pointer, and herdr's
// window() has no size. So mod.open first shows a 1 px launcher copy that reads
// gpui's window.viewport_size() in render, then opens the real popup at the
// bottom right with openOverlay and closes itself.
import { View, div } from "gpui-kit";
import { checking, closeOverlay, exec, hc, machines, openOverlay, panes, props, run, spaces, theme } from "herdr";
import { createPopupList } from "./_lib/popup-list.js";
import { MACHINE_SCRIPT, buildRows, filterRows, resumeArgv } from "./model.js";
import { renderReopen } from "./view.js";

const machineLabel = (m) => m ?? "This Mac";
const POPUP_W = 400;
const POPUP_H = 500;
const MARGIN = 16;

export default class Reopen extends View {
  init(_props, cx) {
    this.launcher = props()?.view !== "list";
    if (this.launcher) return;
    this.results = [];
    this.finished = [];
    this.loading = new Set();
    this.rowError = new Map();
    this.busy = false;
    this.list = createPopupList({
      placeholder: "Filter by title, folder or space…",
      rows: () => this.visibleRows(),
      onPick: (row, cx) => this.resume(row, cx),
      onClose: () => this.close(),
      cx,
    });
    if (!checking()) this.load(cx);
  }

  load(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await hc(["ls", "--all", "--json"]);
        if (r.code === 0) this.finished = (JSON.parse(r.stdout).terminals || []).filter((t) => t.state === "finished");
      } catch { /* "where" is optional */ }
      cx.notify();
    });
    for (const m of machines()) {
      const name = m.name ?? null;
      if (m.layout !== "ready") {
        this.results.push({ machine: name, error: `${machineLabel(name)} is offline` });
        continue;
      }
      this.loading.add(name);
      cx.spawn(async (cx) => {
        try {
          const r = await exec("sh", ["-c", MACHINE_SCRIPT], { on: name, timeout: 10000 });
          this.results.push(r.code === 0 ? { machine: name, stdout: r.stdout } : { machine: name, error: r.stderr.trim() || `exit ${r.code}` });
        } catch (e) {
          this.results.push({ machine: name, error: String(e?.message ?? e) });
        }
        this.loading.delete(name);
        cx.notify();
      });
    }
  }

  rows() {
    return buildRows(this.results, spaces(), panes(), this.finished, Date.now());
  }

  visibleRows() {
    return filterRows(this.rows().rows, this.list.query());
  }

  close() {
    if (props()?.overlay) closeOverlay(props().overlay);
  }

  resume(row, cx) {
    if (!row || this.busy) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      const key = `${row.machine}/${row.id}`;
      try {
        const t = await exec("test", ["-d", row.cwd], { on: row.machine, timeout: 10000 });
        if (t.code === 0) {
          const argv = resumeArgv(row);
          if (row.space) run("tab.new", { space: row.space.id, folder: row.cwd, argv });
          else run("space.new", { folder: row.cwd, machine: row.machine, argv });
          this.busy = false;
          return this.close();
        }
        this.rowError.set(key, "Folder is gone");
      } catch (e) {
        this.rowError.set(key, String(e?.message ?? e));
      }
      this.busy = false;
      cx.notify();
    });
  }

  renderLauncher(cx) {
    if (!this.opened && props()?.overlay) { // no overlay during `herdr-app check`
      this.opened = true;
      const { width, height } = window.viewport_size();
      const at = { x: Math.max(0, width - POPUP_W - MARGIN), y: Math.max(0, height - POPUP_H - MARGIN) };
      cx.timer.after(0, () => {
        closeOverlay(props().overlay);
        openOverlay({ mod: "reopen", props: { view: "list" }, kind: "popup", at, width: POPUP_W, height: POPUP_H });
      });
    }
    return div().size(1);
  }

  render(cx) {
    if (this.launcher) return this.renderLauncher(cx);
    return renderReopen(
      {
        rows: this.list.items(),
        errors: this.rows().errors,
        loading: this.loading,
        rowError: this.rowError,
        list: this.list,
        now: Date.now(),
      },
      theme(),
      { onClose: () => this.close() },
    );
  }
}
