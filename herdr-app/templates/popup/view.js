// Pure render functions for the __TITLE__ popup.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { plural } from "./_lib/format.js";

const POPUP_W = 440;
const POPUP_H = 420;
const LIST_H = 300;
const ROW_H = 34;

export function renderPopup(state, t, handlers) {
  const { rows, sel, list, handle } = state;

  const renderRow = (r, i) =>
    h_flex()
      .id(`__NAME__-row-${r.id}`)
      .h(ROW_H)
      .px(8)
      .items_center()
      .rounded(6)
      .cursor_pointer()
      .when(i === sel, (el) => el.bg(t.hover))
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => handlers.onPickIndex(i, r, cx))
      .child(div().truncate().text_size(12).text_color(t.foreground).child(r.label));

  return v_flex()
    .id("__NAME__")
    .track_focus(handle)
    .w(POPUP_W)
    .h(POPUP_H)
    .p(10)
    .gap(8)
    .bg(t.popover)
    .text_size(12)
    .on_key_down(handlers.onKeyDown)
    .child(
      h_flex()
        .h(24)
        .items_center()
        .child(div().flex_1().text_size(13).font_semibold().text_color(t.foreground).child("__TITLE__"))
        .child(div().id("__NAME__-close").px(6).text_color(t.dim).cursor_pointer().on_click(handlers.onClose).child("×")),
    )
    .child(
      h_flex()
        .h(30)
        .px(8)
        .items_center()
        .rounded(6)
        .border_1()
        .border_color(t.accent)
        .bg(t.background)
        .child(list.renderInput(t, { textSize: 12 })),
    )
    .child(
      list.render({
        id: "__NAME__-list",
        t,
        items: rows,
        itemHeight: () => ROW_H,
        maxHeight: LIST_H,
        emptyHeight: LIST_H,
        emptyText: "No items",
        isSelected: (_it, i, selIdx) => i === selIdx,
        renderItem: renderRow,
      }),
    )
    .child(
      h_flex()
        .flex_none()
        .pt(6)
        .border_t(1)
        .border_color(t.border)
        .text_size(10)
        .text_color(t.dim)
        .child(div().flex_1().child("↵ Open    esc Close"))
        .child(div().flex_none().child(plural(rows.length, "item"))),
    );
}
