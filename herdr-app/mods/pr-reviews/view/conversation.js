// Pure render functions for the PR Reviews Comments tab.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { plural, relTime } from "../_lib/format.js";
import { Chevron, IconButton, Message, TEXT, alpha } from "../_lib/ui.js";
import { authorsOf, conversationEntries, isBot, lastLines, parseDiffHunk, who } from "../model.js";
import { Markdown, MenuButton, Select, TextButton, codeFont } from "./widgets.js";

const HUNK_LINES = 6;
const COPY_ICON = "mods/pr-reviews/copy.svg";
const AGENT_ICON = "mods/pr-reviews/agent.svg";

function diffLine({ kind, number, text }, t) {
  if (kind === "@") return div().w_full().px(8).h(18).flex_none().truncate().bg(t.raised).text_color(t.dim).text_size(10).font_family(codeFont()).child(text);
  const addBg = alpha(t.ansi2, "18");
  const delBg = alpha(t.ansi1, "18");
  return h_flex().w_full().h(18).flex_none().gap(8)
    .when(kind === "+" && Boolean(addBg), (e) => e.bg(addBg))
    .when(kind === "-" && Boolean(delBg), (e) => e.bg(delBg))
    .child(div().w(28).flex_none().text_right().text_color(t.dim).text_size(10).font_family(codeFont()).child(number === undefined ? "" : String(number)))
    .child(div().flex_1().min_w(0).truncate().font_family(codeFont()).text_size(10).child(text));
}

export function renderFilters(state, t, handlers) {
  const authors = ["", ...authorsOf(state.pr)];
  const choices = authors.map((a) => ({ id: a || "all", label: a || "All authors" }));
  const value = state.author || "all";
  const enabled = choices.filter((c) => !c.disabled);
  return h_flex().id("pr-comment-filters").flex_none().px(14).py(8).gap(6).flex_wrap().items_center().border_b(1).border_color(t.border)
    .child(Select({
      id: "pr-author",
      accessibilityLabel: "Filter by author",
      width: 220,
      trigger: MenuButton({ id: "pr-author-trigger", label: `Author: ${state.author || "All"}` }),
      choices,
      value,
      open: state.openMenu === "pr-author",
      index: state.menuIndex ?? 0,
      focus: state.menuFocus,
      onOpenChange: (open, cx) => handlers.onMenuOpen("pr-author", open, Math.max(0, enabled.findIndex((c) => c.id === value)), cx),
      onMove: handlers.onMenuMove,
      onChoose: (choice, cx) => handlers.onSelectAuthor(choice.id === "all" ? "" : choice.id, cx),
    }))
    .child(TextButton({
      id: "pr-unresolved",
      label: "Unresolved",
      active: Boolean(state.unresolved),
      onClick: handlers.onToggleUnresolved,
    }));
}

function commentBlock(comment, t, handlers) {
  return v_flex().gap(4).min_w(0)
    .child(h_flex().gap(6).items_center()
      .child(div().flex_none().font_medium().text_size(TEXT.small).text_color(t.foreground).child(who(comment)))
      .child(div().flex_1().min_w(0).truncate().text_size(TEXT.caption).text_color(t.dim).child(relTime(comment.createdAt ?? comment.submittedAt)))
      .when(Boolean(comment.url), (el) => el.child(IconButton({
        id: `pr-copy-${comment.id}`,
        icon: COPY_ICON,
        label: "Copy link",
        small: true,
        onClick: (cx) => handlers.onCopyLink(comment.url, cx),
      }))))
    .child(Markdown(`pr-comment-${comment.id}`, comment.body || "No comment text."));
}

function entryBlock(entry, state, t, handlers, { indent = false, divided = false } = {}) {
  const thread = entry.thread;
  const isReview = entry.threads !== undefined;
  const comments = thread ? thread.comments : [entry];
  const open = state.entryOpen[entry.id] ?? false;
  const block = v_flex().id(`conversation-${entry.id}`).flex_none().min_w(0)
    .when(divided, (el) => el.mt(4).border_t(1).border_color(t.border))
    .child(h_flex().id(`pr-entry-toggle-${entry.id}`).h(32).px(indent ? 16 : 8).gap(6).min_w(0).items_center().cursor_pointer()
      .text_size(TEXT.caption).text_color(thread && !thread.isResolved ? t.ansi3 : t.dim)
      .on_click((_e, cx) => handlers.onToggleEntry(entry.id, cx))
      .child(Chevron(open)).child(div().flex_none().child(entry.kind))
      .when(Boolean(thread), (el) => el.child(div().flex_1().min_w(0).truncate().text_color(t.accent ?? t.ansi4).font_family(codeFont()).tooltip(`${thread.path}:${thread.line ?? ""}`).child(`${thread.path}:${thread.line ?? ""}`)))
      .when(!thread, (el) => el.child(div().flex_1()))
      .when(!open, (el) => el.child(div().flex_none().max_w(140).truncate().text_color(t.dim).child(who(comments[0]))))
      .child(div().flex_none().text_color(t.dim).child(relTime(entry.at)))
      .when(isReview, (el) => el.child(IconButton({
        id: `pr-review-agent-${entry.id}`,
        icon: AGENT_ICON,
        small: true,
        color: t.accent ?? t.ansi4,
        label: `Address with agent (${isBot(who(entry)) ? "/pr-babysit" : "/review-judge"})`,
        onClick: () => handlers.onAddressReview(entry),
      }))));
  if (open) {
    const content = v_flex().px(indent ? 16 : 8).pb(10).gap(10).min_w(0);
    const hunk = thread?.comments[0]?.diffHunk;
    if (hunk) content.children(parseDiffHunk(lastLines(hunk, HUNK_LINES)).map((row) => diffLine(row, t)));
    content.children(comments.map((c) => commentBlock(c, t, handlers)));
    if (entry.threads?.length) content.child(drawer(entry, state, t, handlers));
    block.child(content);
  }
  return block;
}

function drawer(entry, state, t, handlers) {
  const open = state.drawerOpen[entry.id] ?? false;
  const label = plural(entry.threads.length, "inline comment");
  const box = v_flex().gap(0).min_w(0)
    .child(h_flex().id(`pr-drawer-${entry.id}`).h(26).gap(6).items_center().cursor_pointer()
      .text_size(TEXT.caption).text_color(t.dim).hover((s) => s.text_color(t.foreground))
      .on_click((_e, cx) => handlers.onToggleDrawer(entry.id, cx))
      .child(Chevron(open)).child(div().child(label)));
  if (open) box.children(entry.threads.map((nested) => entryBlock(nested, state, t, handlers, { indent: true })));
  return box;
}

// The Comments tab's children, newest first.
export function renderConversation(state, t, handlers) {
  const entries = conversationEntries(state.pr, { author: state.author, unresolved: state.unresolved });
  if (!entries.length) return [Message(state.author || state.unresolved ? "No comments match these filters." : "No comments yet.")];
  return entries.map((entry, i) => entryBlock(entry, state, t, handlers, { divided: i > 0 }));
}
