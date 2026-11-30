// The PR Reviews panel frame: header, empty and loading states, sub-tabs and the active tab.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { Busy, IconButton, Message, Panel, PanelHeader, TEXT } from "../_lib/ui.js";
import { renderConversation, renderFilters } from "./conversation.js";
import { REFRESH_ICON, renderAbout, renderOverview } from "./overview.js";

const SECTIONS = [["overview", "Overview"], ["conversation", "Comments"]];

// ponytail: a hand-built tab strip; gpui-base Tabs draws its own style, which does not match the panel.
function subTab(id, label, active, t, onClick) {
  return div().id(`pr-${id}`).h(32).flex_none().mb(-1).gap(6).items_center()
    .border_b(2).border_color(active ? t.foreground : t.background)
    .text_size(TEXT.small).text_color(active ? t.foreground : t.muted).cursor_pointer()
    .hover((s) => s.text_color(t.foreground)).on_click((_e, cx) => onClick(cx)).child(label);
}

const bodyWith = (...children) => v_flex().id("pr-reviews-body").flex_1().min_h(0).overflow_y_scrollbar().children(children);

export function renderPanel(state, t, handlers) {
  const { target, pr, loading, error, notice, section } = state;
  const root = Panel("pr-reviews").child(
    PanelHeader()
      .child(div().font_semibold().child(target?.pr ? `PR Reviews · #${target.pr}` : "PR Reviews"))
      .child(div().flex_1())
      .child(IconButton({
        id: "pr-reviews-refresh",
        icon: REFRESH_ICON,
        label: "Refresh",
        spinning: loading,
        disabled: !target,
        onClick: handlers.onRefresh,
      })),
  );

  if (!target?.pr) return root.child(bodyWith(Message(error ?? "No open PR for this branch")));
  if (loading && !pr) return root.child(bodyWith(Busy("Loading…")));
  if (!pr) return root.child(bodyWith(Message(error ?? "PR not found", Boolean(error))));

  return root
    .child(renderAbout(state, t, handlers))
    .when(Boolean(error), (el) => el.child(Message(error, true)))
    .when(Boolean(notice), (el) => el.child(Message(notice)))
    .child(h_flex().id("pr-detail-tabs").flex_none().px(14).pt(8).gap(16).items_center().border_b(1).border_color(t.border)
      .children(SECTIONS.map(([id, label]) => subTab(id, label, section === id, t, (cx) => handlers.onSection(id, cx)))))
    .when(section === "conversation", (el) => el.child(renderFilters(state, t, handlers)))
    .child(v_flex().id(`pr-detail-${section}`).flex_1().min_w(0).min_h(0).overflow_y_scrollbar().p(6)
      .children(section === "conversation" ? renderConversation(state, t, handlers) : renderOverview(state, t, handlers)));
}
