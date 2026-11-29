// Pure render functions for the Reopen popup.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { plural, relTime } from "./_lib/format.js";

const POPUP_W = 400;
const POPUP_H = 500;
const LIST_H = 360;
const ROW_H = 44;
const ICONS = { claude: "icons/claude.svg", codex: "icons/codex.svg", agy: "icons/antigravity.svg" };
const machineLabel = (m) => m ?? "This Mac";

export function renderReopen(state, t, handlers) {
  const { rows, errors, loading, rowError, sel, list, handle, now } = state;

  const renderRow = (r, i) => {
    const err = rowError.get(`${r.machine}/${r.id}`);
    const place = r.space ? r.space.name : "No space";
    const where = r.where && !r.where.startsWith(`${place} /`) ? ` (was ${r.where})` : "";
    return h_flex()
      .id(`reopen-${r.machine}-${r.id}`)
      .h(ROW_H)
      .px(8)
      .gap(8)
      .items_center()
      .rounded(6)
      .cursor_pointer()
      .when(i === sel, (el) => el.bg(t.hover))
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => handlers.onPickIndex(i, r, cx))
      .child(image(ICONS[r.tool]).size(14).flex_none())
      .child(
        v_flex()
          .flex_1()
          .min_w(0)
          .gap(1)
          .child(div().truncate().text_size(12).text_color(t.foreground).child(r.title))
          .child(
            div()
              .truncate()
              .text_size(10)
              .text_color(err ? t.blocked : t.dim)
              .child(err ?? `${place}${where} · ${machineLabel(r.machine)} · ${relTime(r.stoppedAt, now)}`),
          ),
      );
  };

  const status = loading.size
    ? `Reading ${[...loading].map(machineLabel).join(", ")}…`
    : errors.map((e) => `${machineLabel(e.machine)}: ${e.error}`).join(" · ");

  return v_flex()
    .id("reopen")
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
        .child(div().flex_1().text_size(13).font_semibold().text_color(t.foreground).child("Reopen agents"))
        .child(div().id("reopen-close").px(6).text_color(t.dim).cursor_pointer().on_click(handlers.onClose).child("×")),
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
        id: "reopen-list",
        t,
        items: rows,
        itemHeight: () => ROW_H,
        maxHeight: LIST_H,
        emptyHeight: LIST_H,
        emptyText: loading.size ? "Reading sessions…" : "Nothing to reopen",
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
        .child(div().flex_1().truncate().child(status || "↵ Resume    esc Close"))
        .child(div().flex_none().child(plural(rows.length, "session"))),
    );
}
