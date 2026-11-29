// Code Burn panel: state, polling, and codeburn command wiring.
import { View } from "gpui-kit";
import { checking, exec, shared, spaces, theme } from "herdr";
import { dateKey } from "./_lib/format.js";
import { createPoller, isShown } from "./_lib/panel.js";
import { EXPORT_JQ, PERSONAL, rangeFrom } from "./model.js";
import { renderCodeBurn } from "./view.js";

const FETCH_EVERY = 60000;

// codeburn (codeburn/README.md) is installed through mise as a global npm
// package. Herdr's own process doesn't source the shell profile that puts
// mise on PATH — `herdr.exec("codeburn", ...)` fails with ENOENT even though
// a terminal finds it fine — so PATH is extended by hand with mise's own bin
// dir. The shim at ~/.local/share/mise/shims/codeburn isn't reliable across
// machines either: Omen's mise has no global version pinned for it ("No
// version is set for shim: codeburn") even though the shim file exists,
// while `mise exec npm:codeburn -- codeburn ...` resolves the installed
// version directly regardless of any shim/version-pin state. Verified
// against both machines directly over SSH before relying on it here.
const PATH_PREFIX = 'PATH="$HOME/.local/bin:$PATH"';
const RUN = "mise exec npm:codeburn -- codeburn";
const STATUS_SH = `${PATH_PREFIX}; ${RUN} status --format menubar-json --scope combined --combined-details --no-optimize --period "$1"`;
const LOCAL_STATUS_SH = `${PATH_PREFIX}; ${RUN} status --format menubar-json --no-optimize --period "$1"`;
const EXPORT_SH = `${PATH_PREFIX}
f=$(mktemp -t codeburn).json
trap 'rm -f "$f"' EXIT
${RUN} export --format json --from "$1" --to "$2" -o "$f" >/dev/null && jq -c --argjson personal "$3" --arg cutoff "$4" "$5" "$f"`;

function firstLine(s) {
  return (s ?? "").trim().split("\n")[0] || null;
}

export default class CodeBurn extends View {
  init(_props, cx) {
    this.period = "today";
    this.range = null;
    this.month = null;
    this.slim = null;
    this.error = null;
    this.loading = false;
    this.lastFetch = 0;
    this.flipped = new Set();
    this.showQuiet = false;
    this.poller = createPoller({
      modId: "codeburn",
      shown: () => isShown("codeburn"),
      every: FETCH_EVERY,
      key: () => this.period,
      onLoadingChange: (v) => {
        this.loading = v;
      },
      fetch: async (_cx, period, isCurrent) => {
        await this.fetchPeriod(period, isCurrent);
      },
    });
    if (!checking()) {
      this.poller.tick(cx);
      cx.timer.every(1000, (cx) => this.poller.tick(cx));
    }
  }

  setPeriod(period, cx) {
    if (period === this.period) return;
    this.period = period;
    this.poller.refresh(cx);
  }

  toggleSpace(id, cx) {
    if (this.flipped.has(id)) this.flipped.delete(id);
    else this.flipped.add(id);
    cx.notify();
  }

  async fetchPeriod(period, isCurrent) {
    const today = new Date();
    const from = rangeFrom(period, today);
    const to = dateKey(today);
    const cutoff = new Date(Date.now() - 10 * 60000).toISOString();
    const [rangeR, monthR] = await Promise.all([
      exec("sh", ["-c", STATUS_SH, "sh", period], { timeout: 30000 }).catch((e) => ({ code: 1, stderr: String(e) })),
      period === "month"
        ? Promise.resolve(null)
        : exec("sh", ["-c", STATUS_SH, "sh", "month"], { timeout: 30000 }).catch((e) => ({ code: 1, stderr: String(e) })),
    ]);
    if (!isCurrent()) return;
    if (rangeR.code !== 0) {
      this.error = firstLine(rangeR.stderr) ?? "codeburn unavailable";
      this.lastFetch = Date.now();
      return;
    }
    let range;
    try {
      range = JSON.parse(rangeR.stdout);
    } catch {
      this.error = "codeburn status: unreadable output";
      this.lastFetch = Date.now();
      return;
    }
    this.error = null;

    const remoteDevices = (range.combinedDevices ?? []).filter((d) => !d.local);
    const localDeviceName = range.combinedDevices?.find((d) => d.local)?.name ?? "";
    const personalProviders = PERSONAL.filter((p) => p.device.test(localDeviceName)).map((p) => p.provider);
    const [remoteResults, exportR, remoteExportResults] = await Promise.all([
      Promise.all(remoteDevices.map(async (d) => {
        try {
          const r = await exec("sh", ["-c", LOCAL_STATUS_SH, "sh", period], { on: d.name, timeout: 30000 });
          return r.code === 0 ? JSON.parse(r.stdout) : null;
        } catch {
          return null;
        }
      })),
      exec("sh", ["-c", EXPORT_SH, "sh", from, to, JSON.stringify(personalProviders), cutoff, EXPORT_JQ], { timeout: 30000 })
        .catch((e) => ({ code: 1, stderr: String(e) })),
      Promise.all(remoteDevices.map(async (d) => {
        const devicePersonal = PERSONAL.filter((p) => p.device.test(d.name)).map((p) => p.provider);
        try {
          const r = await exec("sh", ["-c", EXPORT_SH, "sh", to, to, JSON.stringify(devicePersonal), cutoff, EXPORT_JQ], {
            on: d.name,
            timeout: 30000,
          });
          return r.code === 0 ? JSON.parse(r.stdout) : null;
        } catch {
          return null;
        }
      })),
    ]);

    range.combinedDevices = (range.combinedDevices ?? []).map((d) => {
      if (d.local) return d;
      const fresh = remoteResults[remoteDevices.indexOf(d)];
      if (!fresh) return d;
      return { ...d, payload: { ...d.payload, current: fresh.current ?? d.payload?.current, liveSessions: fresh.liveSessions ?? d.payload?.liveSessions } };
    });

    if (!isCurrent()) return;
    this.range = range;
    if (period === "month") this.month = this.range;
    else if (monthR?.code === 0) {
      try { this.month = JSON.parse(monthR.stdout); } catch { /* keep previous month figure */ }
    }
    if (exportR.code === 0 && exportR.stdout.trim()) {
      try {
        const localSlim = JSON.parse(exportR.stdout);
        const remoteSlims = remoteExportResults.filter(Boolean);
        this.slim = {
          projects: localSlim.projects ?? [],
          sessions: [...localSlim.sessions, ...remoteSlims.flatMap((s) => s.sessions)],
          recent: [...localSlim.recent, ...remoteSlims.flatMap((s) => s.recent)],
        };
      } catch { /* keep previous slim data */ }
    }
    this.lastFetch = Date.now();
  }

  render() {
    return renderCodeBurn(
      {
        period: this.period,
        range: this.range,
        month: this.month,
        slim: this.slim,
        error: this.error,
        loading: this.loading,
        lastFetch: this.lastFetch,
        flipped: this.flipped,
        showQuiet: this.showQuiet,
        targets: shared("spaces.info"),
        activeId: spaces().find((s) => s.active)?.id,
      },
      theme(),
      {
        onRefresh: (cx) => this.poller.refresh(cx),
        onSetPeriod: (p, cx) => this.setPeriod(p, cx),
        onToggleSpace: (id, cx) => this.toggleSpace(id, cx),
        onToggleQuiet: (cx) => { this.showQuiet = !this.showQuiet; cx.notify(); },
      },
    );
  }
}
