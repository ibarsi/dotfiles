// Pure render functions for the Deploys panel.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { TEXT, Panel, PanelHeader, Badge, IconButton, Row, Chevron, Link, Message, Busy } from "./_lib/ui.js";
import { isFailed } from "./model/parse.js";
import { LOCAL_CONTEXT } from "./model/local.js";

const REFRESH_ICON = "mods/deploys/_lib/icons/refresh.svg";

const CodeBlock = (text, t) => div().flex_none().p(8).rounded(6).bg(t.canvas).text_size(TEXT.small)
  .font_family("monospace").text_color(t.muted).whitespace_normal().child(text);
const INVESTIGATE_ICON = "mods/deploys/investigate.svg";

const statusColor = (status, t) =>
  status === "Healthy" || status === "Ready" ? t.ansi2 : status === "Torn down" ? t.dim : t.ansi1;

function stageDetail(state, key, t) {
  const content = v_flex().flex_none().pl(22).pr(4).py(2).gap(4);
  if (state.stageLoading[key]) return content.child(Message("Loading…"));
  if (state.stageError[key]) return content.child(Message(state.stageError[key], true));
  if (state.stageLogs[key] !== undefined) return content.child(CodeBlock(state.stageLogs[key], t));
  return content;
}

function podRow(state, sourceName, tg, pod, t, handlers) {
  const key = `${sourceName}:${tg.name}:pod:${pod.name}`;
  const open = state.openStages.has(key);
  const canInvestigate = tg.pods.context === LOCAL_CONTEXT || Boolean(state.target?.pr);
  return v_flex().id(`deploy-pod-${key}`)
    .child(Row({ id: `deploy-pod-toggle-${key}`, onClick: (cx) => handlers.onToggleStage(key, { ...tg.pods, pod: pod.name, container: pod.container }, cx) })
      .child(Chevron(open))
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).text_color(t.foreground).child(pod.name))
      .child(div().text_size(TEXT.caption).text_color(t.ansi1).child(pod.restarts ? `${pod.reason} · ${pod.restarts}×` : pod.reason))
      .when(canInvestigate, (el) => el.child(IconButton({
        id: `deploy-investigate-pod-${key}`,
        icon: INVESTIGATE_ICON,
        label: "Investigate with Claude (sonnet)",
        color: t.accent ?? t.ansi4,
        onClick: () => handlers.onInvestigatePod(tg, pod),
      }))))
    .when(open, (el) => el.child(stageDetail(state, key, t)));
}

function podsBlock(state, sourceName, tg, t, handlers) {
  const p = tg.pods;
  const bad = Boolean(p.error) || p.problems?.length > 0;
  const summary = p.error ?? (!p.total ? "No pods" : p.problems.length ? `${p.problems.length} of ${p.total} unhealthy` : `${p.total} healthy`);
  return v_flex().id(`deploy-pods-${sourceName}-${tg.name}`).pt(6)
    .child(h_flex().px(2).pb(2).gap(6).items_center()
      .child(div().text_size(TEXT.caption).text_color(t.muted).child("Pods"))
      .child(div().text_size(TEXT.caption).text_color(bad ? t.ansi1 : t.dim).child(`· ${summary}`)))
    .children((p.problems ?? []).map((pod) => podRow(state, sourceName, tg, pod, t, handlers)));
}

function stageRow(state, sourceName, tg, stage, t, handlers) {
  const key = `${sourceName}:${tg.name}:${stage.name}`;
  const open = state.openStages.has(key);
  const canInvestigate = isFailed(stage.status) && (stage.local || state.target?.pr);
  return v_flex().id(`deploy-stage-${key}`)
    .child(Row({ id: `deploy-stage-toggle-${key}`, onClick: (cx) => handlers.onToggleStage(key, stage, cx) })
      .child(Chevron(open))
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).text_color(t.foreground).child(stage.name))
      .child(div().text_size(TEXT.caption).text_color(statusColor(stage.status, t)).child(stage.status))
      .when(canInvestigate, (el) => el.child(IconButton({
        id: `deploy-investigate-${key}`,
        icon: INVESTIGATE_ICON,
        label: "Investigate with Claude (sonnet)",
        color: t.accent ?? t.ansi4,
        onClick: () => handlers.onInvestigateStage(stage),
      }))))
    .when(open, (el) => el.child(stageDetail(state, key, t)));
}

function targetBlock(state, sourceName, tg, t, handlers) {
  return v_flex().id(`deploy-target-${sourceName}-${tg.name}`).gap(1).py(4)
    .child(h_flex().px(2).pb(2).gap(8).items_center()
      .child(div().font_semibold().text_size(TEXT.small).child(tg.name))
      .child(Badge(tg.status, statusColor(tg.status, t)))
      .when(Boolean(tg.waves), (el) => el.child(div().text_size(TEXT.caption).text_color(t.dim).child(tg.waves)))
      .child(div().flex_1())
      .when(tg.links.length > 0, (el) => el.child(h_flex().gap(10)
        .children(tg.links.map((l) => Link({
          id: `deploy-link-${tg.name}-${l.label}`,
          label: l.label,
          onClick: (cx) => handlers.onOpenUrl(cx, l.url),
        }))))))
    .children((tg.issues ?? []).map((i) => div().px(2).pb(2).text_size(TEXT.caption).text_color(t.ansi3).child(`⚠ ${i}`)))
    .children(tg.stages.map((s) => stageRow(state, sourceName, tg, s, t, handlers)))
    .when(Boolean(tg.pods), (el) => el.child(podsBlock(state, sourceName, tg, t, handlers)));
}

function sourceSection(state, source, t, handlers) {
  return v_flex().id(`deploy-source-${source.name}`).gap(1).py(4)
    .child(h_flex().px(2).gap(6).items_center()
      .child(div().font_semibold().text_size(TEXT.small).text_color(t.muted).child(source.name))
      .child(div().text_size(TEXT.caption).text_color(t.dim).child(`· ${source.summary}`)))
    .children(source.targets.map((tg) => targetBlock(state, source.name, tg, t, handlers)));
}

export function renderDeploys(state, t, handlers) {
  const target = state.target;
  const root = Panel("deploys")
    .child(PanelHeader()
      .child(div().font_semibold().child(target?.pr ? `Deploys · #${target.pr}` : "Deploys"))
      .child(div().flex_1())
      .child(IconButton({
        id: "deploys-refresh",
        icon: REFRESH_ICON,
        label: "Refresh",
        spinning: state.loading,
        disabled: !target,
        onClick: handlers.onRefresh,
      })));

  const body = v_flex().id("deploys-body").flex_1().min_h(0).overflow_y_scrollbar().p(8).gap(2);
  if (!target) {
    body.child(Message(state.error ?? "No repo detected for this space"));
  } else {
    if (state.loading && !state.sources) body.child(Busy("Loading deploy status…"));
    if (state.error) body.child(Message(state.error, true));
    if (state.sources && !state.sources.length && !state.error) body.child(Message("Not deployed anywhere"));
    state.sources?.forEach((source, i) => {
      if (i > 0) body.child(div().flex_none().mt(4).mb(6).border_t(1).border_color(t.border));
      body.child(sourceSection(state, source, t, handlers));
    });
  }

  if (state.argocd?.loggedIn === false) {
    body.child(h_flex().mt(6).pt(8).px(2).gap(8).items_center().border_t(1).border_color(t.border)
      .child(div().text_size(13).text_color(t.ansi3).child("⚠"))
      .child(div().flex_1().text_size(TEXT.small).text_color(t.dim).child("Not logged in to ArgoCD"))
      .child(Link({ id: "deploys-login", label: state.loggingIn ? "Logging in…" : "Log in", onClick: handlers.onLogin })));
  }

  return root.child(body);
}
