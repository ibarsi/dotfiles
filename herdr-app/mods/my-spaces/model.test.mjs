// node --test herdr-app/mods/my-spaces/model.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { prStatus, hasComments, segments, agentKey, argoGlyph, liveDeploy, summarize, parseKeyLines } from "./model.js";

const commit = (committedDate, messageHeadline = "fix") => ({ commit: { committedDate, messageHeadline } });
const review = (login, submittedAt) => ({ author: login === null ? null : { login }, submittedAt });
const pr = (overrides = {}, reviews = [], commits = [commit("2026-01-02T00:00:00Z")]) => ({
  mergeable: "MERGEABLE",
  mergeQueueEntry: null,
  reviewDecision: null,
  author: { login: "me" },
  reviews: { nodes: reviews },
  commits: { nodes: commits },
  ...overrides,
});
const later = "2026-01-03T00:00:00Z", earlier = "2026-01-01T00:00:00Z";

test("queue beats conflict and approval", () => {
  assert.equal(prStatus(pr({ mergeQueueEntry: { state: "QUEUED" }, mergeable: "CONFLICTING", reviewDecision: "APPROVED" })), "");
});

test("conflict shows alongside comments, each in their own column", () => {
  assert.equal(prStatus(pr({ mergeable: "CONFLICTING", reviewDecision: "APPROVED" }, [review("bob", later)])), "↯");
  assert.equal(hasComments(pr({ mergeable: "CONFLICTING" }, [review("bob", later)])), true);
});

test("conflict still shows when there are no comments", () => {
  assert.equal(prStatus(pr({ mergeable: "CONFLICTING", reviewDecision: "APPROVED" })), "↯");
});

test("approval hides comments", () => {
  assert.equal(prStatus(pr({ reviewDecision: "APPROVED" }, [review("bob", later)])), "✓");
  assert.equal(hasComments(pr({ reviewDecision: "APPROVED" }, [review("bob", later)])), false);
});

test("changes requested shows comment icon", () => {
  assert.equal(hasComments(pr({ reviewDecision: "CHANGES_REQUESTED" })), true);
});

test("review after last push", () => {
  assert.equal(hasComments(pr({}, [review("bob", later)])), true);
  assert.equal(hasComments(pr({}, [review("bob", earlier)])), false);
});

test("merge commits don't count as a push", () => {
  const commits = [commit("2026-01-02T00:00:00Z"), commit("2026-01-04T00:00:00Z", "Merge branch 'main'")];
  assert.equal(hasComments(pr({}, [review("bob", later)], commits)), true);
});

test("own reviews don't count", () => {
  assert.equal(hasComments(pr({}, [review("me", later)])), false);
});

test("no commits and null author", () => {
  assert.equal(hasComments(pr({}, [review(null, later)], [])), true);
});

test("segments sorts agents by urgency and keeps the 4 most urgent", () => {
  assert.deepEqual(segments(["idle", "blocked", "working"]), ["blocked", "working", "idle"]);
  assert.deepEqual(segments(["idle", "idle", "working", "done", "idle", "blocked"]), ["blocked", "done", "working", "idle"]);
  assert.deepEqual(segments(["weird", "idle"]), ["idle", "weird"]);
  assert.deepEqual(segments([]), []);
});

test("agentKey changes when any agent's status or count changes", () => {
  const a = [{ space: "s1", status: "blocked" }, { space: "s1", status: "working" }];
  assert.equal(agentKey(a), agentKey([...a]));
  assert.notEqual(agentKey(a), agentKey([a[0], { space: "s1", status: "idle" }]));
  assert.notEqual(agentKey(a), agentKey([...a, { space: "s1", status: "working" }]));
  assert.notEqual(agentKey(a), agentKey([a[0], { space: "s2", status: "working" }]));
});

test("argoGlyph maps ArgoCD's sync/health onto GitHub's 4 deploy states", () => {
  assert.equal(argoGlyph({ health: "Healthy", sync: "Synced" }), "▲");
  assert.equal(argoGlyph({ health: "Progressing", sync: "Synced" }), "△");
  assert.equal(argoGlyph({ health: "Healthy", sync: "OutOfSync" }), "△");
  assert.equal(argoGlyph({ health: "Degraded", sync: "Synced" }), "▼");
  assert.equal(argoGlyph({ health: "Suspended", sync: "Synced" }), "॥");
  assert.equal(argoGlyph({ health: "Missing", sync: "Unknown" }), "॥");
  assert.equal(argoGlyph({ health: "Unknown", sync: "Unknown" }), null);
  assert.equal(argoGlyph(undefined), null);
});

test("liveDeploy keeps a paused GitHub deploy, otherwise takes the worst live app", () => {
  const ok = { health: "Healthy", sync: "Synced" };
  assert.equal(liveDeploy("॥", [ok]), "॥");
  assert.equal(liveDeploy("▼", [ok, ok]), "▲");
  assert.equal(liveDeploy("▲", [ok, { health: "Degraded", sync: "Synced" }]), "▼");
  assert.equal(liveDeploy("▲", [ok, { health: "Progressing", sync: "Synced" }]), "△");
  assert.equal(liveDeploy("△", [ok, { health: "Healthy", sync: "Unknown" }]), "△");
  assert.equal(liveDeploy("△", []), "△");
});

test("summarize prefers an open PR and maps CI and deploy states", () => {
  const repo = {
    nameWithOwner: "org/repo",
    pullRequests: {
      nodes: [
        { ...pr({ number: 1, url: "u1", state: "MERGED", isDraft: false, head: { nodes: [] } }) },
        {
          ...pr({
            number: 2,
            url: "u2",
            state: "OPEN",
            isDraft: false,
            reviewDecision: "APPROVED",
            head: { nodes: [{ commit: { statusCheckRollup: { state: "SUCCESS" } } }] },
          }),
        },
      ],
    },
    deployments: { nodes: [{ latestStatus: { state: "SUCCESS" } }] },
  };
  assert.deepEqual(summarize(repo, "org/repo"), {
    repo: "org/repo",
    num: 2,
    url: "u2",
    ci: "passed",
    open: true,
    status: "✓",
    comments: false,
    deploy: "▲",
  });
  assert.equal(summarize({ pullRequests: { nodes: [] } }, "org/repo"), null);
});

test("summarize matches the source fork and returns the base repository", () => {
  const repo = {
    nameWithOwner: "org/repo",
    pullRequests: {
      nodes: ["other/repo", "me/repo"].map((nameWithOwner, index) => pr({
        number: index + 1,
        state: "OPEN",
        head: { nodes: [] },
        headRepository: { nameWithOwner },
        isCrossRepository: true,
      })),
    },
  };
  const result = summarize(repo, "Me/Repo");
  assert.equal(result.num, 2);
  assert.equal(result.repo, "org/repo");
  assert.equal(summarize(repo, "org/repo"), null);
});

test("parseKeyLines maps branches, source repos and base repos to places", () => {
  const list = [["p1", "/a"], ["p2", "/b"], ["p3", "/c"]];
  const stdout = [
    "1 feat/x git@github.com:me/repo.git https://github.com/org/repo -",
    "2 main https://github.com/org/other - -",
    "3 main git@github.com:me/repo.git https://github.com/org/repo git@github.com:ORG/REPO.git",
    "bad",
  ].join("\n");
  assert.deepEqual(parseKeyLines(stdout, list), {
    p1: ["me/repo", "feat/x", "me/repo", "org/repo"],
    p2: ["org/other", "main", "org/other"],
    p3: ["ORG/REPO", "main", "me/repo", "org/repo"],
  });
});
