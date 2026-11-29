// GENERATED from herdr-app/lib/popup-list.js. Edit the source, then run mise run herdr-sync.
// Shared filterable popup list: InputState, keyboard navigation, and scrolled rows.
// ponytail: overflow_y_scrollbar() does not cap popup height here, so this uses
// the stock picker's manual scroll-offset layout instead of v_virtual_list.
import { Input, InputState, v_flex } from "gpui-base";
import { checking } from "herdr";
import { clampSelection, moveSelection } from "./select.js";

export function createPopupList({ placeholder = "Filter…", rows, onPick, onClose, cx }) {
  const state = {
    query: "",
    sel: 0,
    scroll: 0,
  };

  const input = InputState.new({ placeholder });
  input.on("change", (_e, cx) => {
    state.query = input.value();
    state.sel = 0;
    cx.notify();
  });
  input.on("submit", (_e, cx) => {
    const list = rows();
    const idx = clampSelection(state.sel, list.length);
    if (list[idx]) onPick(list[idx], cx);
  });
  input.focus();
  if (!checking()) cx.timer.after(600, () => input.focus());

  function key(e, cx) {
    if (e.key === "escape") {
      onClose?.();
      return;
    }
    const list = rows();
    if (e.key === "down") state.sel = moveSelection(state.sel, 1, list.length);
    else if (e.key === "up") state.sel = moveSelection(state.sel, -1, list.length);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  function renderInput(t, { textSize = 13 } = {}) {
    return Input.new(input).flex_1().min_w(0).h_full().text_size(textSize).text_color(t.foreground);
  }

  function render({ id, t, items, itemHeight, maxHeight, emptyHeight = maxHeight, emptyText = "No matches", width, renderItem, isSelected }) {
    const tops = [];
    let y = 0;
    for (const it of items) {
      tops.push(y);
      y += itemHeight(it);
    }
    const total = y;
    const boxH = items.length ? Math.max(1, Math.min(maxHeight, total)) : emptyHeight;
    if (!items.length) {
      let empty = v_flex().h(boxH).flex_none().items_center().justify_center().text_color(t.dim).child(emptyText);
      if (width) empty = empty.w(width);
      return empty;
    }
    const fixed = total > boxH;
    const maxScroll = Math.max(0, total - boxH);
    state.scroll = Math.max(0, Math.min(state.scroll, maxScroll));
    const selIdx = items.findIndex((it, i) => isSelected(it, i, state.sel));
    if (selIdx >= 0) {
      const h = itemHeight(items[selIdx]);
      if (tops[selIdx] < state.scroll) state.scroll = tops[selIdx];
      if (tops[selIdx] + h > state.scroll + boxH) state.scroll = tops[selIdx] + h - boxH;
    }
    const visible = (i) => !fixed || (tops[i] + itemHeight(items[i]) > state.scroll && tops[i] < state.scroll + boxH);
    const place = (el, i) => {
      if (!fixed) return el;
      const h = itemHeight(items[i]);
      return el.absolute().left(0).right(0).top(tops[i] - state.scroll).h(h);
    };

    let list = v_flex().id(id).h(boxH).min_h(0).flex_none();
    if (width) list = list.w(width);
    return list
      .when(fixed, (el) =>
        el.overflow_hidden().on_scroll_wheel((e, cx) => {
          state.scroll = Math.max(0, Math.min(state.scroll - e.delta.y, maxScroll));
          cx.notify();
        }),
      )
      .children(items.map((it, i) => (visible(i) ? place(renderItem(it, i), i) : null)).filter(Boolean));
  }

  return { input, state, key, renderInput, render };
}
