// Pure render functions for the PR Reviews Overview tab.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { IconButton, Message, Row, TEXT, alpha } from "../_lib/ui.js";
import { REVIEW_STATES, agentName, prStats, prStatus, reviewersOf, who } from "../model.js";
import { GroupHeader, Markdown, Stat, codeFont } from "./widgets.js";

const AGENT_COLORS = { working: "working", blocked: "blocked", done: "done" };
const GITHUB_ICON = "mods/pr-reviews/github.svg";
const REFRESH_ICON = "mods/pr-reviews/_lib/icons/refresh.svg";

function statsRow(pr, t) {
  const COLORS = { danger: t.ansi1, waiting: t.ansi3, good: t.ansi2, none: t.muted };
  const stats = prStats(pr);
  return h_flex().id("pr-stats").px(10).py(6).gap(8).flex_wrap().items_center().rounded(6).bg(alpha(t.raised, "80") ?? t.raised)
    .children(stats.map((stat, i) => h_flex().flex_none().gap(8).items_center()
      .child(Stat({ id: `pr-stat-${stat.key}`, value: stat.value, label: stat.label, color: COLORS[stat.tone], detail: stat.detail }))
      .when(i < stats.length - 1, (el) => el.child(div().text_color(t.dim).child("·")))));
}

export function renderAbout(state, t, handlers) {
  const pr = state.pr;
  const status = prStatus(pr);
  return v_flex().id("pr-about").flex_none().px(14).pt(10).pb(4).gap(6)
    .child(h_flex().gap(8).min_w(0).items_center()
      .child(div().flex_none().text_size(TEXT.small).font_medium().text_color(t[status.color] ?? t.dim).child(status.label))
      .child(h_flex().flex_1().min_w(0).gap(6)
        .child(div().min_w(0).font_medium().whitespace_normal().child(pr.title))
        .child(div().flex_none().text_color(t.dim).font_family(codeFont()).child(`#${pr.number}`)))
      .child(IconButton({
        id: "pr-github",
        icon: GITHUB_ICON,
        label: "Open on GitHub",
        onClick: (cx) => handlers.onOpenUrl(cx, pr.url),
      }).mr(-6)))
    .child(h_flex().gap(8).min_h(26).items_center()
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.caption).text_color(t.dim)
        .tooltip(`${pr.headRefName} → ${pr.baseRefName}`)
        .child(`${who(pr)} · ${pr.headRefName} → ${pr.baseRefName}`)))
    .child(statsRow(pr, t));
}

export function renderOverview(body, state, t, handlers) {
  const pr = state.pr;
  let groupsDrawn = 0;

  const group = ({ key, label, count, action }, fill) => {
    const open = !state.closedGroups.has(key);
    body.child(GroupHeader({
      id: `pr-group-${key}`,
      label,
      count,
      action,
      collapsed: !open,
      divided: groupsDrawn++ > 0,
      onClick: (cx) => handlers.onToggleGroup(key, cx),
    }));
    if (open) fill(body);
  };

  if (state.prAgents.length) {
    group({ key: "agents", label: "Agents", count: state.prAgents.length }, (into) => {
      for (const agent of state.prAgents) {
        into.child(Row({ id: `pr-agent-${agent.address}`, onClick: () => handlers.onFocusAgent(agent) })
          .tooltip("Go to this agent")
          .child(div().size(8).flex_none().mx(3).rounded(4).bg(t[AGENT_COLORS[agent.status] ?? "dim"]))
          .child(div().flex_1().min_w(0).truncate().child(agentName(agent)))
          .child(div().flex_none().text_size(TEXT.caption).text_color(t.dim).child(agent.status)));
      }
    });
  }

  const reviewers = reviewersOf(pr);
  const open = pr.state === "OPEN";
  group({ key: "reviewers", label: "Reviewers", count: reviewers.length }, (into) => {
    if (!reviewers.length) into.child(Message("No reviewers yet."));
    for (const reviewer of reviewers) {
      const revState = REVIEW_STATES[reviewer.state] ?? REVIEW_STATES.REQUESTED;
      into.child(Row({ id: `pr-reviewer-${reviewer.login}` })
        .child(div().w(14).flex_none().text_size(11).text_color(t[revState.color] ?? t.muted).child("●"))
        .child(div().flex_1().min_w(0).truncate().tooltip(reviewer.login).child(reviewer.login))
        .child(div().flex_none().text_size(TEXT.caption).text_color(t.dim).child(revState.label))
        .when(open && reviewer.state !== "REQUESTED", (el) => el.child(IconButton({
          id: `pr-reviewer-again-${reviewer.login}`,
          icon: REFRESH_ICON,
          label: `Ask ${reviewer.login} to review again`,
          disabled: state.mutating,
          onClick: (cx) => handlers.onRequestReviewAgain(reviewer.login, cx),
        }))));
    }
  });

  group({ key: "description", label: "Description" }, (into) => {
    into.child(div().px(8).pt(2).pb(10).min_w(0).child(Markdown(`pr-description-${pr.id}`, pr.body || "No description provided.")));
  });
}
