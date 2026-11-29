// __TITLE__ popup: state and keyboard wiring.
import { View } from "gpui-kit";
import { closeOverlay, props, theme } from "herdr";
import { createPopupList } from "./_lib/popup-list.js";
import { clampSelection } from "./_lib/select.js";
import { filterItems } from "./model.js";
import { renderPopup } from "./view.js";

export default class PopupMod extends View {
  init(_props, cx) {
    this.items = [];
    this.handle = cx.focus_handle();
    this.list = createPopupList({
      placeholder: "Filter…",
      rows: () => filterItems(this.items, this.list.state.query),
      onPick: (row, cx) => this.pick(row, cx),
      onClose: () => this.close(),
      cx,
    });
  }

  close() {
    if (props()?.overlay) closeOverlay(props().overlay);
  }

  pick(row) {
    if (!row) return;
    this.close();
  }

  render() {
    const rows = filterItems(this.items, this.list.state.query);
    this.list.state.sel = clampSelection(this.list.state.sel, rows.length);
    return renderPopup(
      {
        rows,
        sel: this.list.state.sel,
        list: this.list,
        handle: this.handle,
      },
      theme(),
      {
        onKeyDown: (e, cx) => this.list.key(e, cx),
        onClose: () => this.close(),
        onPickIndex: (i, r, cx) => {
          this.list.state.sel = i;
          this.pick(r, cx);
        },
      },
    );
  }
}
