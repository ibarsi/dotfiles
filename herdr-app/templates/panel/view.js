// Pure render functions for the __TITLE__ panel: (state, t, handlers) in, element out.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { Busy, IconButton, Message, Panel, PanelHeader } from "./_lib/ui.js";

function body(state) {
  if (state.loading && !state.data) return Busy("Loading…");
  if (state.error) return Message(state.error, true);
  return Message(state.data ?? "Nothing to show");
}

export function renderPanel(state, _t, handlers) {
  return Panel("__NAME__")
    .child(PanelHeader()
      .child(div().font_semibold().child(state.title))
      .child(div().flex_1())
      .child(IconButton({
        id: "__NAME__-refresh",
        icon: "mods/__NAME__/_lib/icons/refresh.svg",
        label: "Refresh",
        spinning: state.loading,
        onClick: handlers.onRefresh,
      })))
    .child(v_flex().id("__NAME__-body").flex_1().min_h(0).overflow_y_scrollbar().child(body(state)));
}
