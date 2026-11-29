// PR Reviews-specific UI widgets. Shared building blocks live in ../_lib/ui.js.
import { div } from "gpui-kit";
import { h_flex, v_flex, Popover, TextView } from "gpui-base";
import { settings, theme } from "herdr";
import { Badge, Chevron, TEXT } from "../_lib/ui.js";

export const codeFont = () => settings().font_family ?? "JetBrains Mono";

export function TextButton({ id, label, active = false, disabled = false, onClick }) {
  const t = theme();
  return h_flex().id(id).h(22).flex_none().px(6).gap(4).items_center().rounded(4).text_size(TEXT.caption)
    .text_color(active ? t.foreground : t.dim).when(active, (el) => el.bg(t.selected))
    .when(!disabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => { cx.stop_propagation(); onClick(cx); }))
    .child(label);
}

export function MenuButton({ id, label }) {
  const t = theme();
  return h_flex().id(id).h(26).flex_none().px(8).gap(5).items_center().rounded(6).border_1().border_color(t.border)
    .text_size(TEXT.small).cursor_pointer().accessibility_label(label).hover((s) => s.bg(t.hover))
    .child(label).child(div().text_size(10).text_color(t.dim).child("▾"));
}

export function GroupHeader({ id, label, count, action, collapsed = false, divided = false, onClick }) {
  const t = theme();
  return h_flex().id(id).h(30).flex_none().px(8).gap(6).items_center().text_size(TEXT.caption).text_color(t.muted)
    .when(divided, (el) => el.mt(6).pt(2).h(34).border_t(1).border_color(t.border))
    .when(Boolean(onClick), (el) => el.cursor_pointer().hover((s) => s.text_color(t.foreground)).on_click((_e, cx) => onClick(cx)).child(Chevron(!collapsed)))
    .child(div().flex_none().font_medium().child(label))
    .when(count !== undefined && count !== null, (el) => el.child(Badge(count)))
    .child(div().flex_1()).when(Boolean(action), (el) => el.child(action));
}

export function Stat({ id, value, label, color, detail, onClick }) {
  const t = theme();
  return h_flex().id(id).flex_none().gap(4).items_center().text_size(TEXT.small).tooltip(detail)
    .when(Boolean(onClick), (el) => el.cursor_pointer().hover((s) => s.underline()).on_click((_e, cx) => onClick(cx)))
    .child(div().text_color(t.dim).child(label)).child(div().font_medium().text_color(color).child(value));
}

export const Markdown = (id, text) =>
  TextView.markdown(id, text).text_size(TEXT.body).w_full().min_w(0).scrollable(false).selectable(true);

function MenuBody({ id, width, focus, children, onKey }) {
  const t = theme();
  return v_flex().id(`${id}-menu`).w(width).max_h(300).overflow_y_scrollbar().p(5).gap(1).rounded(7)
    .border_1().border_color(t.border).bg(t.popover).text_color(t.foreground).track_focus(focus).on_key_down(onKey).children(children);
}

export function Select({ id, trigger, choices, value, open, index, focus, width = 200, anchor = "top_right", accessibilityLabel, onOpenChange, onMove, onChoose }) {
  const t = theme();
  const enabled = choices.filter((c) => !c.disabled);
  const onKey = (event, cx) => {
    if (event.key === "escape") { cx.stop_propagation(); onOpenChange(false, cx); }
    else if ((event.key === "up" || event.key === "down") && enabled.length) { cx.stop_propagation(); onMove((index + (event.key === "down" ? 1 : enabled.length - 1)) % enabled.length, cx); }
    else if (event.key === "enter" && enabled[index]) { cx.stop_propagation(); onChoose(enabled[index], cx); }
  };
  const highlighted = enabled[index]?.id;
  const options = choices.flatMap((choice) => [
    ...(choice.divided ? [div().h(1).my(4).flex_none().bg(t.border)] : []),
    v_flex().id(`${id}-option-${choice.id}`).flex_none().min_h(31).px(8).py(5).gap(1).justify_center().rounded(7)
      .text_size(TEXT.tab).text_color(choice.disabled ? t.dim : t.foreground).role("list_box_option").aria_selected(choice.id === value)
      .when(choice.id === highlighted, (el) => el.bg(t.selected))
      .when(!choice.disabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click((_e, cx) => onChoose(choice, cx)))
      .child(div().truncate().child(choice.label))
      .when(Boolean(choice.detail), (el) => el.child(div().truncate().text_size(TEXT.caption).text_color(t.dim).child(choice.detail))),
  ]);
  return Popover.new(id).accessibility_label(accessibilityLabel).open(open).anchor(anchor).track_focus(focus)
    .on_open_change((v, cx) => onOpenChange(v, cx)).trigger(trigger)
    .when(open, (el) => el.content(MenuBody({ id, width, focus, children: options, onKey })));
}
