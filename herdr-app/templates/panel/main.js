// __TITLE__ panel: state, polling, and event wiring.
import { View } from "gpui-kit";
import { checking, theme } from "herdr";
import { createPoller, spaceInfo } from "./_lib/panel.js";
import { summarize } from "./model.js";
import { renderPanel } from "./view.js";

const FETCH_EVERY = 60000;

export default class PanelMod extends View {
  init(_props, cx) {
    this.data = null;
    this.error = null;
    // Fetches on open, when the active space's repo or branch changes, and every minute while shown.
    this.poller = createPoller({
      modId: "__NAME__",
      every: FETCH_EVERY,
      key: () => {
        const info = spaceInfo();
        return info ? `${info.repo}@${info.branch}` : null;
      },
      onReset: (key) => {
        this.data = null;
        this.error = key ? null : "No repo detected for this space";
      },
      fetch: async (_cx, _key, isCurrent) => {
        const data = summarize(spaceInfo()); // replace with an await on exec/loginExec
        if (!isCurrent()) return;
        this.data = data;
        this.error = null;
      },
    });
    if (!checking()) {
      this.poller.tick(cx);
      cx.timer.every(1000, (cx) => this.poller.tick(cx));
    }
  }

  render() {
    return renderPanel(
      { title: "__TITLE__", data: this.data, error: this.error, loading: this.poller.state.loading },
      theme(),
      { onRefresh: (cx) => this.poller.refresh(cx) },
    );
  }
}
