// Pure render functions and mod-specific visual blocks for Code Burn.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme } from "herdr";
import { plural, relTime } from "./_lib/format.js";
import { Busy, IconButton, Link, Message, Panel, PanelHeader, TEXT } from "./_lib/ui.js";
import {
  RANGES,
  accuracyNotes,
  agents,
  buildSpaces,
  dailyWork,
  mergeCurrent,
  mergeDeviceRepos,
  mergeLiveSessions,
  modelBreakdown,
  money,
  monthName,
  projectMonth,
  providerOfModel,
  shortDate,
  splitSpend,
  stripPersonal,
  tokens,
} from "./model.js";

const REFRESH_ICON = "mods/codeburn/_lib/icons/refresh.svg";
const STALE_AFTER = 180000;

export function Chip({ id, label, on, onClick }) {
  const t = theme();
  return div().id(id).flex_none().h(22).px(10).rounded(11).cursor_pointer()
    .bg(on ? t.selected : t.raised).text_color(on ? t.foreground : t.muted)
    .text_size(TEXT.small).flex().items_center().justify_center()
    .hover((s) => s.bg(on ? t.accent : t.selected).text_color(t.foreground))
    .on_click((_e, cx) => onClick(cx)).child(label);
}

export function Section(title, right) {
  const t = theme();
  const row = h_flex().flex_none().gap(6).items_center()
    .child(div().font_semibold().text_size(TEXT.small).text_color(t.muted).child(title));
  if (right) row.child(div().flex_1()).child(right);
  return row;
}

export function Bar(fraction, color) {
  const t = theme();
  const pct = Math.max(0, Math.min(1, fraction || 0));
  return h_flex().h(4).w_full().flex_none().rounded(2).overflow_hidden().bg(t.raised)
    .child(div().h_full().flex_grow(pct).flex_shrink(0).rounded(2).bg(color ?? t.accent))
    .child(div().h_full().flex_grow(1 - pct).flex_shrink(0));
}

export function rankColor(key, t) {
  return { red: t.ansi1, peach: t.peach, yellow: t.ansi3, green: t.ansi2, teal: t.ansi6, sky: t.sky, sapphire: t.sapphire, lavender: t.lavender, mauve: t.mauve, pink: t.ansi5 }[key] ?? t.raised;
}

export function Swatch(colorKey) {
  const t = theme();
  return div().flex_none().size(8).rounded(2).bg(rankColor(colorKey, t));
}

export function StackedBar(segments) {
  const t = theme();
  const bar = h_flex().h(8).w_full().flex_none().rounded(3).overflow_hidden().bg(t.raised);
  for (const s of segments) bar.child(div().h_full().flex_grow(Math.max(0, s.percent)).flex_shrink(0).bg(rankColor(s.color, t)));
  const shown = segments.reduce((sum, s) => sum + s.percent, 0);
  if (shown < 100) bar.child(div().h_full().flex_grow(100 - shown).flex_shrink(0));
  return bar;
}

export function Spark(series) {
  const t = theme();
  const max = Math.max(0.01, ...series);
  return h_flex().h(24).flex_none().gap(2).items_end()
    .children(series.map((v, i) => div().id(`codeburn-spark-${i}`).flex_1()
      .h(Math.max(2, Math.round((v / max) * 24))).rounded(1).bg(t.ansi2)));
}

export function Stat(label, value) {
  const t = theme();
  return v_flex().flex_1().min_w(0).gap(1)
    .child(div().text_size(TEXT.caption).text_color(t.dim).child(label))
    .child(div().text_size(TEXT.small).text_color(t.foreground).child(value));
}

export function Approx(notes) {
  if (!notes || !notes.length) return null;
  const t = theme();
  return div().flex_none().text_size(TEXT.small).text_color(t.dim).tooltip(notes.join("\n")).child("≈");
}

function agentRow(a, t) {
  return h_flex().id(`codeburn-agent-${a.id}`).pl(32).pr(8).min_h(20).gap(8).items_center()
    .child(div().w(80).truncate().text_size(TEXT.caption).text_color(t.muted).child(a.model ?? "-"))
    .child(div().w(50).child(Bar(a.fill, t.accent)))
    .child(div().w(30).text_size(TEXT.caption).text_color(t.dim).child(`${Math.round(a.fill * 100)}%`))
    .child(div().flex_1().text_size(TEXT.caption).text_color(t.dim).child(a.idle ? `idle ${Math.floor(a.idleSeconds / 60)}m` : `${money(a.rate)}/h`))
    .child(div().text_size(TEXT.caption).text_color(t.dim).child(`sess ${money(a.sessionCost)}`));
}

function spaceBlock(state, row, activeId, rangeCost, t, handlers) {
  const open = (row.id === activeId) !== state.flipped.has(row.id);
  const workingCount = row.agents.filter((a) => !a.idle).length;
  const idleCount = row.agents.filter((a) => a.idle).length;
  const marker = row.agents.length ? "*".repeat(workingCount) + "o".repeat(idleCount) : "-";
  return v_flex().id(`codeburn-space-${row.id}`).flex_none()
    .child(h_flex().id(`codeburn-space-row-${row.id}`).min_h(26).gap(8).items_center().cursor_pointer()
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => handlers.onToggleSpace(row.id, cx))
      .child(div().w(14).text_size(TEXT.small).text_color(row.active ? t.foreground : t.dim).child(row.active ? ">" : ""))
      .child(div().w(18).text_size(TEXT.caption).text_color(t.working).child(marker))
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).child(`${row.repo}${row.branch ? "  " + row.branch : ""}`))
      .when(row.shared, (el) => el.child(div().text_size(TEXT.caption).text_color(t.dim).child("repo")))
      .when(row.rate > 0, (el) => el.child(div().text_size(TEXT.caption).text_color(t.dim).child(`${money(row.rate)}/h`)))
      .child(div().w(36).text_right().text_size(TEXT.caption).text_color(t.dim).child(`${Math.round((row.cost / rangeCost) * 100)}%`))
      .child(div().w(70).text_right().text_size(TEXT.small).text_color(t.foreground).child(money(row.cost))))
    .when(open && row.agents.length > 0, (el) => el.children(row.agents.map((a) => agentRow(a, t))));
}

function quietToggle(quiet, t, verb, handlers) {
  return h_flex().id("codeburn-quiet-toggle").min_h(24).gap(8).items_center().cursor_pointer()
    .hover((s) => s.bg(t.hover)).on_click((_e, cx) => handlers.onToggleQuiet(cx))
    .child(div().flex_1().text_size(TEXT.caption).text_color(t.dim).child(`+ ${plural(quiet.count, "quiet space")}  ${money(quiet.cost)}`))
    .child(Link({ id: "codeburn-quiet-link", label: `[${verb}]`, onClick: handlers.onToggleQuiet }));
}

function quietBlock(state, quiet, rangeCost, t, handlers) {
  if (state.showQuiet) {
    return v_flex().id("codeburn-quiet").flex_none()
      .children(quiet.rows.map((row) => spaceBlock(state, row, null, rangeCost, t, handlers)))
      .child(quietToggle(quiet, t, "hide", handlers));
  }
  return quietToggle(quiet, t, "show", handlers);
}

export function renderCodeBurn(state, t, handlers) {
  const root = Panel("codeburn")
    .child(PanelHeader()
      .child(div().font_semibold().child("Code Burn"))
      .child(div().flex_1())
      .child(div().text_size(TEXT.caption).text_color(t.dim).child(
        state.lastFetch ? (state.loading ? "refreshing…" : relTime(state.lastFetch)) : "",
      ))
      .child(IconButton({
        id: "codeburn-refresh",
        icon: REFRESH_ICON,
        label: "Refresh",
        spinning: state.loading,
        onClick: handlers.onRefresh,
      })));

  const chips = h_flex().id("codeburn-chips").flex_none().px(14).py(8).gap(6)
    .children(RANGES.map((r) => Chip({
      id: `codeburn-chip-${r.period}`,
      label: r.label,
      on: state.period === r.period,
      onClick: (cx) => handlers.onSetPeriod(r.period, cx),
    })));

  if (!state.range && !state.error) return root.child(chips).child(Busy("Loading…"));

  if (state.error) {
    return root.child(chips).child(v_flex().flex_1().min_h(0).items_center().justify_center().gap(8)
      .child(Message(state.error, true))
      .child(Link({ id: "codeburn-retry", label: "Retry", onClick: handlers.onRefresh })));
  }

  const monthDevices = state.month?.combinedDevices ?? [];
  const rangeDevices = state.range?.combinedDevices ?? [];
  const current = mergeCurrent(stripPersonal(rangeDevices));

  const split = splitSpend(monthDevices);
  const daily = dailyWork(monthDevices, 30);
  const projected = projectMonth(split.work);
  const now = new Date();
  const monthLabel = monthName(now).toUpperCase();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const monthUnpriced = mergeCurrent(monthDevices).unpricedModels;
  const headlineNotes = accuracyNotes({ providers: split.providers, unpriced: monthUnpriced, unclassified: daily.unclassified });

  const liveSessions = mergeLiveSessions(rangeDevices);
  const agentsList = agents(liveSessions, state.slim ?? { sessions: [], recent: [] });
  const repos = mergeDeviceRepos(state.slim, rangeDevices);
  const spacesResult = buildSpaces({
    targets: state.targets,
    activeId: state.activeId,
    byBranch: current.byBranch ?? [],
    agents: agentsList,
    repos,
    rangeCost: current.cost ?? 0,
  });

  const body = v_flex().id("codeburn-body").flex_1().min_h(0).overflow_y_scrollbar().px(14).pb(12).gap(10)
    .when(state.lastFetch && Date.now() - state.lastFetch > STALE_AFTER, (el) => el.opacity(0.6));

  body.child(v_flex().flex_none().gap(4)
    .child(Section(`VERTEX · ${monthLabel}`, Approx(headlineNotes)))
    .child(h_flex().items_baseline().gap(8)
      .child(div().font_semibold().text_size(18).child(money(split.work)))
      .child(div().text_size(TEXT.small).text_color(t.dim).child(`projected ${money(projected)} by ${shortDate(monthEnd)}`)))
    .child(Spark(daily.series)));

  const rangeCost = current.cost || 0.01;
  body.child(v_flex().flex_none().gap(4)
    .child(Section(
      `SPACES · ${spacesResult.rows.length + spacesResult.quiet.count + (spacesResult.other ? 1 : 0)}`,
      div().text_size(TEXT.caption).text_color(t.dim).child(`${spacesResult.live} agents live · ${money(spacesResult.rate)}/h`),
    ))
    .children(spacesResult.rows.map((row) => spaceBlock(state, row, state.activeId, rangeCost, t, handlers)))
    .when(spacesResult.quiet.count > 0, (el) => el.child(quietBlock(state, spacesResult.quiet, rangeCost, t, handlers)))
    .when(Boolean(spacesResult.other), (el) => el.child(spaceBlock(state, spacesResult.other, state.activeId, rangeCost, t, handlers))));

  body.child(v_flex().flex_none().gap(6)
    .child(h_flex().gap(12)
      .child(Stat("Total tokens", tokens((current.inputTokens ?? 0) + (current.outputTokens ?? 0) + (current.cacheReadTokens ?? 0) + (current.cacheWriteTokens ?? 0))))
      .child(Stat("Input", tokens(current.inputTokens)))
      .child(Stat("Output", tokens(current.outputTokens))))
    .child(h_flex().gap(12)
      .child(Stat("Cache read", tokens(current.cacheReadTokens)))
      .child(Stat("Requests", String(current.calls ?? 0)))
      .child(Stat("Cost", money(current.cost))))
    .child(h_flex().gap(8).items_center()
      .child(div().flex_1().child(Bar((current.cacheHitPercent ?? 0) / 100, t.ansi2)))
      .child(div().text_size(TEXT.caption).text_color(t.dim).child(`${(current.cacheHitPercent ?? 0).toFixed(1)}%`))));

  const breakdown = modelBreakdown(current.topModels ?? [], current.cost ?? 0);
  const models = (current.topModels ?? []).slice(0, 10);
  const other = breakdown.find((b) => b.color === null);
  body.child(v_flex().flex_none().gap(4)
    .child(Section("MODELS"))
    .child(StackedBar(breakdown))
    .children(models.map((m, i) => {
      const approx = Approx(accuracyNotes({ providers: new Set([providerOfModel(m.name)]), unpriced: [], unclassified: 0 }));
      return h_flex().flex_none().gap(6).items_center().py(2)
        .child(Swatch(breakdown[i]?.color))
        .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).child(m.name))
        .when(Boolean(approx), (el) => el.child(approx))
        .child(div().w(50).text_size(TEXT.caption).text_color(t.dim).child(String(m.calls ?? 0)))
        .child(div().w(70).text_size(TEXT.caption).text_color(t.dim).child(tokens((m.inputTokens ?? 0) + (m.outputTokens ?? 0) + (m.cacheReadTokens ?? 0) + (m.cacheWriteTokens ?? 0))))
        .child(div().w(70).text_size(TEXT.caption).text_color(t.foreground).child(money(m.cost)))
        .child(div().w(36).text_right().text_size(TEXT.caption).text_color(t.dim).child(`${Math.round(breakdown[i]?.percent ?? 0)}%`));
    }))
    .when(Boolean(other), (el) => el.child(h_flex().flex_none().gap(6).items_center().py(2)
      .child(Swatch(null))
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).text_color(t.dim).child("Other"))
      .child(div().w(70).text_size(TEXT.caption).text_color(t.dim).child(money(other?.cost)))
      .child(div().w(36).text_right().text_size(TEXT.caption).text_color(t.dim).child(`${Math.round(other?.percent ?? 0)}%`)))));

  const projects = current.topProjects ?? [];
  body.child(v_flex().flex_none().gap(2)
    .child(Section("PROJECTS"))
    .children(projects.map((p) => h_flex().flex_none().gap(6).items_center().py(2)
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.small).child(p.name))
      .child(div().w(50).text_size(TEXT.caption).text_color(t.dim).child(String(p.sessions ?? 0)))
      .child(div().w(70).text_size(TEXT.caption).text_color(t.foreground).child(money(p.cost))))));

  const footer = h_flex().flex_none().px(14).h(28).items_center().border_t(1).border_color(t.border)
    .child(div().text_size(TEXT.caption).text_color(t.dim).child(`${plural(rangeDevices.length || 1, "device")} · via codeburn`));

  return root.child(chips).child(body).child(footer);
}
