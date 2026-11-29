// Pure render functions for the __TITLE__ panel.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { Busy, IconButton, Message, Panel, PanelHeader } from "./_lib/ui.js";

export function renderPanel(state, _t, handlers) {
  const root = Panel("__NAME__").child(
    PanelHeader()
      .child(div().font_semibold().child(state.title))
      .child(div().flex_1())
      .child(
        IconButton({
          id: "__NAME__-refresh",
          icon: "mods/__NAME__/_lib/icons/refresh.svg",
          label: "Refresh",
          spinning: state.loading,
          disabled: !state.info,
          onClick: handlers.onRefresh,
        }),
      ),
  );

  const body = v_flex().id("__NAME__-body").flex_1().min_h(0).overflow_y_scrollbar().p(8).gap(4);
  if (!state.info) body.child(Message("No repo detected for this space"));
  else if (state.loading && !state.data) body.child(Busy("Loading…"));
  else if (state.error) body.child(Message(state.error, true));
  else if (state.data) body.child(Message(state.data));

  return root.child(body);
}
