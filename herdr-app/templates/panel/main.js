// __TITLE__ panel: state, polling, and event wiring.
import { View } from "gpui-kit";
import { checking, theme } from "herdr";
import { createPoller, isShown, spaceInfo } from "./_lib/panel.js";
import { summarize } from "./model.js";
import { renderPanel } from "./view.js";

const FETCH_EVERY = 60000;

export default class PanelMod extends View {
  init(_props, cx) {
    this.data = null;
    this.error = null;
    this.loading = false;
    this.poller = createPoller({
      modId: "__NAME__",
      shown: () => isShown("__NAME__"),
      every: FETCH_EVERY,
      key: () => {
        const info = spaceInfo();
        return info ? `${info.repo}@${info.branch}` : null;
      },
      onReset: () => {
        this.data = null;
        this.error = null;
      },
      onLoadingChange: (v) => {
        this.loading = v;
      },
      fetch: async (_cx, _key, isCurrent) => {
        const info = spaceInfo();
        if (!isCurrent()) return;
        this.data = summarize(info);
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
      {
        title: "__TITLE__",
        info: spaceInfo(),
        data: this.data,
        error: this.error,
        loading: this.loading,
      },
      theme(),
      {
        onRefresh: (cx) => this.poller.refresh(cx, { reset: true }),
      },
    );
  }
}
