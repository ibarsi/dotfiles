// PR Reviews panel: state, polling, GitHub calls, and agent launch wiring.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, panes, run, spaces, theme } from "herdr";
import { launchAgent } from "./_lib/agents.js";
import { loginExec, openUrl } from "./_lib/exec.js";
import { createPoller, isShown, spaceInfo } from "./_lib/panel.js";
import { Busy, IconButton, Message, Panel, PanelHeader, TEXT } from "./_lib/ui.js";
import { QUERY, agentsOnPR, isBot, shapePR, who } from "./model.js";
import { renderConversation, renderFilters } from "./view/conversation.js";
import { renderAbout, renderOverview } from "./view/overview.js";

const FETCH_EVERY = 60000;
const NOTICE_MS = 5000;
const REFRESH_ICON = "mods/pr-reviews/_lib/icons/refresh.svg";
const BOT_ARGV = ["agy", "--dangerously-skip-permissions", "-i"];
const HUMAN_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "opus"];

const gh = (args, opts) => loginExec("gh", args, opts);

async function fetchPR(repo, number) {
  const [owner, name] = repo.split("/");
  const r = await gh(
    ["api", "graphql", "-f", `owner=${owner}`, "-f", `name=${name}`, "-F", `number=${number}`, "-f", `query=${QUERY}`],
    { timeout: 30000 },
  );
  if (r.code !== 0) throw new Error(r.stderr || "Could not reach GitHub");
  return shapePR(JSON.parse(r.stdout).data, repo);
}

async function requestReviewAgainApi(repo, number, login) {
  const r = await gh(
    ["api", `repos/${repo}/pulls/${number}/requested_reviewers`, "--method", "POST", "-f", `reviewers[]=${login}`],
    { timeout: 15000 },
  );
  if (r.code !== 0) throw new Error(r.stderr || "Could not request another review");
}

export default class PrReviews extends View {
  init(_props, cx) {
    this.pr = null;
    this.error = null;
    this.loading = false;
    this.mutating = false;
    this.notice = null;
    this.noticeSince = 0;
    this.openMenu = null;
    this.menuIndex = 0;
    this.closedGroups = new Set();
    this.entryOpen = {};
    this.drawerOpen = {};
    this.author = "";
    this.unresolved = false;
    this.section = "overview";
    this.menuFocus = cx.focus_handle();

    this.poller = createPoller({
      modId: "pr-reviews",
      shown: () => isShown("pr-reviews"),
      every: FETCH_EVERY,
      key: () => {
        const tg = spaceInfo();
        return tg ? `${tg.repo}@${tg.pr}` : null;
      },
      onReset: (k) => {
        this.resetPR();
        this.error = k ? null : "No repo detected for this space";
      },
      onLoadingChange: (v) => {
        this.loading = v;
      },
      fetch: async (_cx, _key, isCurrent) => {
        const target = spaceInfo();
        if (!target) return;
        if (!target.pr) {
          this.pr = null;
          this.error = "No open PR for this branch";
          return;
        }
        try {
          const pr = await fetchPR(target.repo, target.pr);
          if (!isCurrent() || JSON.stringify(spaceInfo()) !== JSON.stringify(target)) return;
          this.pr = pr;
          this.error = pr ? null : "PR not found";
        } catch (e) {
          if (isCurrent()) this.error = e.message || "Could not reach GitHub";
        }
      },
    });

    if (!checking()) {
      this.poller.tick(cx);
      cx.timer.every(1000, (cx) => {
        this.poller.tick(cx);
        if (this.notice && Date.now() - this.noticeSince > NOTICE_MS) {
          this.notice = null;
          cx.notify();
        }
      });
    }
  }

  resetPR() {
    this.pr = null;
    this.entryOpen = {};
    this.drawerOpen = {};
    this.author = "";
    this.unresolved = false;
    this.section = "overview";
  }

  requestReviewAgain(login, cx) {
    if (this.mutating || !this.pr) return;
    const spaceId = spaces().find((s) => s.active)?.id ?? null;
    this.mutating = true;
    this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        await requestReviewAgainApi(this.pr.repository, this.pr.number, login);
        if (spaces().find((s) => s.active)?.id !== spaceId) return;
        this.notice = `Asked ${login} to review again.`;
        this.noticeSince = Date.now();
        this.poller.refresh(cx);
      } catch (e) {
        if (spaces().find((s) => s.active)?.id === spaceId) this.error = e.message;
      } finally {
        this.mutating = false;
        cx.notify();
      }
    });
  }

  addressReview(entry) {
    const target = spaceInfo();
    const space = spaces().find((s) => s.active);
    if (!target || !space) return;
    const argv = isBot(who(entry)) ? [...BOT_ARGV, "/pr-babysit"] : [...HUMAN_ARGV, `/review-judge ${entry.id}`];
    launchAgent({ spaceId: space.id, cwd: target.cwd, argv });
  }

  render() {
    const t = theme();
    const target = spaceInfo();
    const activeSpace = spaces().find((s) => s.active) ?? null;
    const prAgents = this.pr ? agentsOnPR({ agents: agents(), panes: panes(), pr: this.pr, space: activeSpace?.id }) : [];

    const root = Panel("pr-reviews").child(
      PanelHeader()
        .child(div().font_semibold().child(target?.pr ? `PR Reviews · #${target.pr}` : "PR Reviews"))
        .child(div().flex_1())
        .child(IconButton({
          id: "pr-reviews-refresh",
          icon: REFRESH_ICON,
          label: "Refresh",
          spinning: this.loading,
          disabled: !target,
          onClick: (cx) => this.poller.refresh(cx),
        })),
    );

    const body = v_flex().id("pr-reviews-body").flex_1().min_h(0).overflow_y_scrollbar().p(0);
    if (!target?.pr) {
      body.p(8).child(Message(this.error ?? "No open PR for this branch"));
      return root.child(body);
    }
    if (this.loading && !this.pr) {
      body.child(Busy("Loading…"));
      return root.child(body);
    }
    if (!this.pr) {
      body.p(8).child(Message(this.error ?? "PR not found", Boolean(this.error)));
      return root.child(body);
    }

    const state = {
      pr: this.pr,
      prAgents,
      mutating: this.mutating,
      closedGroups: this.closedGroups,
      entryOpen: this.entryOpen,
      drawerOpen: this.drawerOpen,
      author: this.author,
      unresolved: this.unresolved,
      openMenu: this.openMenu,
      menuIndex: this.menuIndex,
      menuFocus: this.menuFocus,
    };

    const handlers = {
      onOpenUrl: (cx, url) => openUrl(cx, url),
      onToggleGroup: (key, cx) => {
        if (this.closedGroups.has(key)) this.closedGroups.delete(key);
        else this.closedGroups.add(key);
        cx.notify();
      },
      onFocusAgent: (agent) => run("agent.focus", { terminal: agent.address }),
      onRequestReviewAgain: (login, cx) => this.requestReviewAgain(login, cx),
      onMenuOpen: (id, open, idx, cx) => {
        this.openMenu = open ? id : null;
        this.menuIndex = idx;
        cx.notify();
      },
      onMenuMove: (idx, cx) => {
        this.menuIndex = idx;
        cx.notify();
      },
      onSelectAuthor: (author, cx) => {
        this.openMenu = null;
        this.author = author;
        cx.notify();
      },
      onToggleUnresolved: (cx) => {
        this.unresolved = !this.unresolved;
        cx.notify();
      },
      onCopyLink: (url, cx) => {
        cx.write_to_clipboard(url);
        this.notice = "Comment link copied.";
        this.noticeSince = Date.now();
        cx.notify();
      },
      onToggleEntry: (id, cx) => {
        this.entryOpen[id] = !this.entryOpen[id];
        cx.notify();
      },
      onToggleDrawer: (id, cx) => {
        this.drawerOpen[id] = !this.drawerOpen[id];
        cx.notify();
      },
      onAddressReview: (entry) => this.addressReview(entry),
    };

    const tab = (id, label) => div().id(`pr-${id}`).h(32).flex_none().mb(-1).px(0).gap(6).items_center()
      .border_b(2).border_color(this.section === id ? t.foreground : t.background)
      .text_size(TEXT.small).text_color(this.section === id ? t.foreground : t.muted).cursor_pointer()
      .hover((s) => s.text_color(t.foreground)).on_click((_e, cx) => { this.section = id; cx.notify(); }).child(label);

    root.child(renderAbout(state, t, handlers));
    if (this.error) root.child(Message(this.error, true).px(14));
    if (this.notice) root.child(Message(this.notice).px(14));
    root.child(h_flex().id("pr-detail-tabs").flex_none().px(14).pt(8).gap(16).items_center().border_b(1).border_color(t.border)
      .child(tab("overview", "Overview")).child(tab("conversation", "Comments")));
    if (this.section === "conversation") root.child(renderFilters(state, t, handlers));
    const content = v_flex().id(`pr-detail-${this.section}`).flex_1().min_w(0).min_h(0).overflow_y_scrollbar().p(6);
    if (this.section === "conversation") renderConversation(content, state, t, handlers);
    else renderOverview(content, state, t, handlers);
    return root.child(content);
  }
}
