// Pure render functions for the Search popup.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { plural } from "./_lib/format.js";
import { machineOf } from "./_lib/spaces.js";
import { lineKind } from "./model.js";

const PREVIEW_CONTEXT = 9;
const PREVIEW_LINE_CAP = 300;
const POPUP_W = 860;
const LIST_W = 320;
const LIST_MAX_H = 440;
const EMPTY_H = 120;
const ROW_H = 46;
const HEADER_H = 29;
const MACHINE_COLORS = ["ansi3", "ansi4", "ansi5", "ansi2", "ansi1"];

function statusDot(status, t) {
  if (!status) return div().size(6).flex_none();
  return div().size(6).flex_none().rounded_full().bg(t[status] ?? t.dim);
}

function snippetRow(h, t) {
  return h_flex()
    .gap(6)
    .min_w(0)
    .items_center()
    .child(div().flex_none().px(5).py(1).rounded(4).bg(t.hover).text_size(10).text_color(t.muted).child(h.field))
    .child(
      h_flex()
        .flex_1()
        .min_w(0)
        .overflow_hidden()
        .text_size(11)
        .text_color(t.dim)
        .child(div().truncate().child(h.line.slice(0, h.at)))
        .child(div().flex_none().text_color(t.accent).font_semibold().child(h.line.slice(h.at, h.at + h.len)))
        .child(div().truncate().child(h.line.slice(h.at + h.len))),
    );
}

function resultRow(h, i, state, t, handlers) {
  const e = state.entries.find((en) => en.address === h.address);
  const on = i === state.sel;
  return h_flex()
    .id(`search-row-${h.address}`)
    .px(10)
    .h(ROW_H)
    .min_w(0)
    .items_center()
    .gap(8)
    .rounded(7)
    .cursor_pointer()
    .when(on, (el) => el.bg(t.hover))
    .hover((s) => s.bg(t.hover))
    .on_click((_e, cx) => handlers.onPickIndex(i, h, cx))
    .child(statusDot(e?.status, t))
    .child(
      v_flex()
        .flex_1()
        .min_w(0)
        .gap(1)
        .child(div().truncate().text_color(t.foreground).font_semibold().text_size(13).child(e?.title ?? h.address))
        .child(snippetRow(h, t)),
    );
}

function previewPane(sel, selEntry, boxH, t) {
  const KIND_COLOR = { add: t.done, remove: t.blocked, prompt: t.accent, error: t.blocked, ok: t.done };
  const buildLines = () => {
    if (!selEntry || !sel) return [];
    const text = selEntry.scrollback || selEntry.screen || "";
    if (!text) return [];
    const lines = text.split("\n").map((l) => (l.length > PREVIEW_LINE_CAP ? `${l.slice(0, PREVIEW_LINE_CAP)}…` : l));
    const word = sel.line.slice(sel.at, sel.at + sel.len).toLowerCase();
    const idx = word ? lines.findIndex((l) => l.toLowerCase().includes(word)) : -1;
    const from = idx >= 0 ? Math.max(0, idx - PREVIEW_CONTEXT) : 0;
    const to = idx >= 0 ? Math.min(lines.length, idx + PREVIEW_CONTEXT + 1) : Math.min(lines.length, PREVIEW_CONTEXT * 2);
    return lines.slice(from, to).map((l, k) => {
      const li = from + k;
      const color = KIND_COLOR[lineKind(l)] ?? (li === idx ? t.foreground : t.dim);
      if (li !== idx) return div().min_w(0).truncate().text_size(11).text_color(color).child(l || " ");
      const at = l.toLowerCase().indexOf(word);
      return h_flex()
        .min_w(0)
        .overflow_hidden()
        .text_size(11)
        .text_color(color)
        .child(div().truncate().child(l.slice(0, at)))
        .child(div().flex_none().px(2).rounded(3).bg(t.hover).text_color(t.foreground).child(l.slice(at, at + word.length)))
        .child(div().truncate().child(l.slice(at + word.length)));
    });
  };

  return v_flex()
    .flex_1()
    .min_w(0)
    .h(boxH)
    .overflow_hidden()
    .rounded(7)
    .border_1()
    .border_color(t.border)
    .bg(t.background)
    .p(12)
    .gap(8)
    .when(!selEntry, (el) => el.items_center().justify_center())
    .children(
      selEntry
        ? [
            div().flex_none().truncate().font_semibold().text_size(14).text_color(t.foreground).child(selEntry.title),
            v_flex().min_h(0).gap(1).children(buildLines()),
          ]
        : [div().text_color(t.dim).child("Select a result to preview it")],
    );
}

function statusLine(entryCount, t) {
  return h_flex()
    .flex_none()
    .pt(8)
    .border_t(1)
    .border_color(t.border)
    .items_center()
    .text_size(11)
    .text_color(t.dim)
    .child(div().flex_1().child("↵ Open    esc Close"))
    .child(div().child(plural(entryCount, "terminal")));
}

export function renderSearch(state, t, handlers) {
  const { allHits, hits, list, handle } = state;
  const sel = hits[state.sel] ?? null;
  const selEntry = sel ? state.entries.find((e) => e.address === sel.address) : null;

  const machines = [null, ...new Set(allHits.map((h) => machineOf(h.address)).filter(Boolean))];
  const machineColorOf = (m) => (m ? t[MACHINE_COLORS[machines.indexOf(m) % MACHINE_COLORS.length]] ?? t.accent : t.accent);
  const counts = Object.fromEntries(machines.map((m) => [m ?? "", allHits.filter((h) => machineOf(h.address) === m).length]));

  const groupHeader = (m) =>
    h_flex()
      .px(10)
      .pt(10)
      .pb(3)
      .gap(6)
      .items_center()
      .text_size(11)
      .font_semibold()
      .text_color(t.dim)
      .child(div().size(8).flex_none().rounded_full().bg(machineColorOf(m)))
      .child(m ?? "This computer")
      .child(div().text_color(t.muted).child(String(counts[m ?? ""] ?? 0)));

  const items = [];
  let lastMachine = "__none__";
  hits.forEach((h, i) => {
    const m = machineOf(h.address);
    if (m !== lastMachine) {
      items.push({ kind: "header", machine: m });
      lastMachine = m;
    }
    items.push({ kind: "row", hit: h, index: i });
  });

  const previewBoxH = items.length ? LIST_MAX_H : EMPTY_H;

  return v_flex()
    .id("search")
    .track_focus(handle)
    .w(POPUP_W)
    .min_h(0)
    .p(16)
    .gap(10)
    .bg(t.popover)
    .text_size(13)
    .on_key_down(handlers.onKeyDown)
    .child(
      h_flex()
        .h(38)
        .flex_none()
        .px(10)
        .gap(8)
        .items_center()
        .rounded(9)
        .border_1()
        .border_color(t.accent)
        .bg(t.background)
        .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
        .child(list.renderInput(t, { textSize: 13 }))
        .when(state.pending > 0, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child("searching scrollback…"))),
    )
    .child(
      h_flex()
        .min_h(0)
        .gap(12)
        .items_start()
        .child(
          list.render({
            id: "search-list",
            t,
            items,
            itemHeight: (it) => (it.kind === "header" ? HEADER_H : ROW_H),
            maxHeight: LIST_MAX_H,
            emptyHeight: EMPTY_H,
            emptyText: "No matches",
            width: LIST_W,
            isSelected: (it, _i, selIdx) => it.kind === "row" && it.index === selIdx,
            renderItem: (it) => (it.kind === "header" ? groupHeader(it.machine) : resultRow(it.hit, it.index, state, t, handlers)),
          }),
        )
        .child(previewPane(sel, selEntry, previewBoxH, t)),
    )
    .child(statusLine(state.entries.length, t));
}
