// __TITLE__ popup: state and keyboard wiring.
import { View } from "gpui-kit";
import { closeOverlay, props, theme } from "herdr";
import { createPopupList } from "./_lib/popup-list.js";
import { filterItems } from "./model.js";
import { renderPopup } from "./view.js";

export default class PopupMod extends View {
  init(_props, cx) {
    this.items = [];
    this.list = createPopupList({
      placeholder: "Filter…",
      rows: () => filterItems(this.items, this.list.query()),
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
    return renderPopup({ rows: this.list.items(), list: this.list }, theme(), { onClose: () => this.close() });
  }
}
