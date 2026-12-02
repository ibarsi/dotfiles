// PR Reviews panel: state, polling, GitHub calls, and agent launch wiring.
import { View } from "gpui-kit";
import { agents, checking, panes, run, theme } from "herdr";
import { launchAgent } from "./_lib/agents.js";
import { loginExec, openUrl } from "./_lib/exec.js";
import { activeSpace, createPoller, spaceInfo } from "./_lib/panel.js";
import { QUERY, agentsOnPR, isBot, shapePR, who } from "./model.js";
import { renderPanel } from "./view/panel.js";

const FETCH_EVERY = 60000;
const NOTICE_MS = 5000;
const BOT_ARGV = ["agy", "--dangerously-skip-permissions", "-i"]; // agyyolo; agy takes its first prompt only via -i
const HUMAN_ARGV = ["claude", "--dangerously-skip-permissions", "--model", "opus"]; // ccjudge --model opus
// /review-judge is a judge session: the 1h prompt cache and 200k compact window of the ccjudge alias
// (dotfiles system/.aliases). Keep the values in step with it. /pr-babysit runs on agy, so it takes none.
const JUDGE_ENV = { CLAUDE_CODE_PROMPT_CACHE_TTL: "1h", CLAUDE_CODE_AUTO_COMPACT_WINDOW: "200000" };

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
    this.mutating = false;
    this.notice = null;
    this.noticeSince = 0;
    this.openMenu = null;
    this.menuIndex = 0;
    this.closedGroups = new Set();
    this.menuFocus = cx.focus_handle();
    this.resetPR();

    // Keeps filters and open entries when the panel is shown again; a new PR resets them.
    this.poller = createPoller({
      modId: "pr-reviews",
      every: FETCH_EVERY,
      key: () => {
        const tg = spaceInfo();
        return tg ? `${tg.repo}@${tg.pr}` : null;
      },
      onReset: (k) => {
        this.resetPR();
        this.error = k ? null : "No repo detected for this space";
      },
      fetch: async (_cx, _key, isCurrent) => {
        const target = spaceInfo();
        if (!target?.pr) {
          this.error = "No open PR for this branch";
          return;
        }
        try {
          const pr = await fetchPR(target.repo, target.pr);
          if (!isCurrent()) return;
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

  setNotice(text) {
    this.notice = text;
    this.noticeSince = Date.now();
  }

  requestReviewAgain(login, cx) {
    if (this.mutating || !this.pr) return;
    const spaceId = activeSpace()?.id;
    this.mutating = true;
    this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        await requestReviewAgainApi(this.pr.repository, this.pr.number, login);
        if (activeSpace()?.id !== spaceId) return;
        this.setNotice(`Asked ${login} to review again.`);
        this.poller.refresh(cx);
      } catch (e) {
        if (activeSpace()?.id === spaceId) this.error = e.message;
      } finally {
        this.mutating = false;
        cx.notify();
      }
    });
  }

  // No picker: a person's review gets /review-judge <id>; a bot's gets /pr-babysit for the whole PR.
  addressReview(entry) {
    const bot = isBot(who(entry));
    const argv = bot ? [...BOT_ARGV, "/pr-babysit"] : [...HUMAN_ARGV, `/review-judge ${entry.id}`];
    launchAgent({ cwd: spaceInfo()?.cwd, argv, env: bot ? {} : JUDGE_ENV });
  }

  render() {
    const state = {
      target: spaceInfo(),
      pr: this.pr,
      loading: this.poller.state.loading,
      error: this.error,
      notice: this.notice,
      section: this.section,
      prAgents: this.pr ? agentsOnPR({ agents: agents(), panes: panes(), pr: this.pr, space: activeSpace()?.id }) : [],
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
    const flip = (map, id, cx) => {
      map[id] = !map[id];
      cx.notify();
    };
    const handlers = {
      onRefresh: (cx) => this.poller.refresh(cx),
      onSection: (id, cx) => {
        this.section = id;
        cx.notify();
      },
      onOpenUrl: (cx, url) => openUrl(cx, url),
      onToggleGroup: (key, cx) => {
        if (!this.closedGroups.delete(key)) this.closedGroups.add(key);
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
        this.setNotice("Comment link copied.");
        cx.notify();
      },
      onToggleEntry: (id, cx) => flip(this.entryOpen, id, cx),
      onToggleDrawer: (id, cx) => flip(this.drawerOpen, id, cx),
      onAddressReview: (entry) => this.addressReview(entry),
    };
    return renderPanel(state, theme(), handlers);
  }
}
