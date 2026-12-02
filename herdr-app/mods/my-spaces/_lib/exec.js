// GENERATED from herdr-app/lib/exec.js. Edit the source, then run mise run herdr-sync.
// Shared command execution and URL helpers.
import { exec } from "herdr";

// Herdr's own process does not source the shell profile that puts user tools
// (gh, argocd, kubectl, claude) on PATH. Routing through a login shell resolves
// PATH as a terminal does; args travel as real argv via "$@", never interpolated.
// ponytail: a profile that prints to stdout pollutes the output; parsers read the last line or skip short lines.
const LOGIN_SCRIPT = (bin) => `exec "\${SHELL:-sh}" -lic 'exec ${bin} "$@"' sh "$@"`;

// opts.on is a machine name; a falsy value runs on this computer.
export function loginExec(bin, args = [], opts = {}) {
  return exec("sh", ["-c", LOGIN_SCRIPT(bin), "sh", ...args], { ...opts, on: opts.on || null });
}

export const sq = (s) => `'${String(s).replaceAll("'", `'\\''`)}'`;

// pane.split runs argv bare, so the pane closes when the command exits.
// Run it in interactive bash (~/.bashrc fixes PATH), which takes over after the command finishes.
// env is an object of VAR: value; it is set for the command through bash's own prefix assignment,
// which also reaches the claude shell function (an `env` word would skip it).
export const inShell = (argv, env = {}) => {
  const prefix = Object.entries(env).map(([k, v]) => `${k}=${sq(v)} `).join("");
  return ["bash", "-ic", `${prefix}${argv.map(sq).join(" ")}; exec bash`];
};

export function openUrl(cx, url) {
  if (!url) return;
  if (typeof cx?.open_url === "function") {
    cx.open_url(url);
    return;
  }
  exec("open", [url]).catch(() => exec("xdg-open", [url]).catch(() => {}));
}
