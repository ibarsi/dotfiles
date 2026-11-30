// GENERATED from herdr-app/lib/popup-list.js. Edit the source, then run mise run herdr-sync.
// Shared filterable popup list: the filter input, focus, keyboard navigation
// (wraps at both ends) and fixed-height rows at manual scroll offsets.
// ponytail: overflow_y_scrollbar() does not cap popup height here, so this uses
// the stock picker's manual scroll-offset layout instead of v_virtual_list.
import { Input, InputState, v_flex } from "gpui-base";
import { checking } from "herdr";
import { clampSelection, moveSelection } from "./select.js";

// rows() returns the filtered rows; read the filter text with query().
// onPick(row, cx) runs on Enter or a click; onClose() on Escape.
export function createPopupList({ placeholder = "Filter…", rows, onPick, onClose, cx }) {
  const state = { query: "", sel: 0, scroll: 0 };
  const handle = cx.focus_handle();

  // The filtered rows, with the selection kept inside them. Call once per render.
  function items() {
    const list = rows();
    state.sel = clampSelection(state.sel, list.length);
    return list;
  }

  function pickAt(i, cx) {
    const list = rows();
    if (!list[i]) return;
    state.sel = i;
    onPick(list[i], cx);
  }

  const input = InputState.new({ placeholder });
  input.on("change", (_e, cx) => {
    state.query = input.value();
    state.sel = 0;
    cx.notify();
  });
  input.on("submit", (_e, cx) => pickAt(clampSelection(state.sel, rows().length), cx));
  input.focus();
  if (!checking()) cx.timer.after(600, () => input.focus());

  function keyDown(e, cx) {
    if (e.key === "escape") return onClose?.();
    if (e.key !== "down" && e.key !== "up") return;
    state.sel = moveSelection(state.sel, e.key === "down" ? 1 : -1, rows().length);
    cx.stop_propagation();
    cx.notify();
  }

  // Adds focus tracking and the arrow and Escape keys to the popup's root element.
  const frame = (el) => el.track_focus(handle).on_key_down(keyDown);

  function renderInput(t, { textSize = 13 } = {}) {
    return Input.new(input).flex_1().min_w(0).h_full().text_size(textSize).text_color(t.foreground);
  }

  // renderItem(item, i, selected). rowIndex(item, i) maps a drawn item to its
  // row in rows(), or null for a non-row such as a group header (default: i).
  function render({ id, t, items, itemHeight, maxHeight, emptyHeight = maxHeight, emptyText = "No matches", width, renderItem, rowIndex = (_it, i) => i }) {
    if (!items.length) {
      return v_flex().h(emptyHeight).flex_none().items_center().justify_center().text_color(t.dim)
        .when(Boolean(width), (el) => el.w(width)).child(emptyText);
    }
    const tops = [];
    let total = 0;
    for (const it of items) {
      tops.push(total);
      total += itemHeight(it);
    }
    const boxH = Math.max(1, Math.min(maxHeight, total));
    const fixed = total > boxH;
    const maxScroll = Math.max(0, total - boxH);
    state.scroll = Math.max(0, Math.min(state.scroll, maxScroll));
    const selIdx = items.findIndex((it, i) => rowIndex(it, i) === state.sel);
    if (selIdx >= 0) {
      const h = itemHeight(items[selIdx]);
      if (tops[selIdx] < state.scroll) state.scroll = tops[selIdx];
      if (tops[selIdx] + h > state.scroll + boxH) state.scroll = tops[selIdx] + h - boxH;
    }
    const visible = (i) => !fixed || (tops[i] + itemHeight(items[i]) > state.scroll && tops[i] < state.scroll + boxH);
    const place = (el, i) => (fixed ? el.absolute().left(0).right(0).top(tops[i] - state.scroll).h(itemHeight(items[i])) : el);

    return v_flex().id(id).h(boxH).min_h(0).flex_none()
      .when(Boolean(width), (el) => el.w(width))
      .when(fixed, (el) => el.overflow_hidden().on_scroll_wheel((e, cx) => {
        state.scroll = Math.max(0, Math.min(state.scroll - e.delta.y, maxScroll));
        cx.notify();
      }))
      .children(items.map((it, i) => (visible(i) ? place(renderItem(it, i, i === selIdx), i) : null)).filter(Boolean));
  }

  return { query: () => state.query, selected: () => state.sel, items, pickAt, frame, renderInput, render };
}
