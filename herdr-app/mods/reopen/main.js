// Reopen popup: list stopped agent sessions on every machine and resume one.
import { View } from "gpui-kit";
import { checking, closeOverlay, exec, hc, machines, panes, props, run, spaces, theme } from "herdr";
import { createPopupList } from "./_lib/popup-list.js";
import { clampSelection } from "./_lib/select.js";
import { MACHINE_SCRIPT, buildRows, filterRows, resumeArgv } from "./model.js";
import { renderReopen } from "./view.js";

const machineLabel = (m) => m ?? "This Mac";

export default class Reopen extends View {
  init(_props, cx) {
    this.results = [];
    this.finished = [];
    this.loading = new Set();
    this.rowError = new Map();
    this.busy = false;
    this.handle = cx.focus_handle();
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
    return filterRows(this.rows().rows, this.list.state.query);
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

  render() {
    const { rows: all, errors } = this.rows();
    const rows = filterRows(all, this.list.state.query);
    this.list.state.sel = clampSelection(this.list.state.sel, rows.length);
    return renderReopen(
      {
        rows,
        errors,
        loading: this.loading,
        rowError: this.rowError,
        sel: this.list.state.sel,
        list: this.list,
        handle: this.handle,
        now: Date.now(),
      },
      theme(),
      {
        onKeyDown: (e, cx) => this.list.key(e, cx),
        onClose: () => this.close(),
        onPickIndex: (i, r, cx) => {
          this.list.state.sel = i;
          this.resume(r, cx);
        },
      },
    );
  }
}
