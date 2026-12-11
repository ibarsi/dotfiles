window.DOTFILES_DOCS_DATA = {
  "git_revision": "25d5c95f7202ac85cd9db2a987f8723ad0574a81",
  "source_hash": "98eff045c223",
  "stats": {
    "aliases": 47,
    "functions": 20,
    "git": 29,
    "features": 24,
    "tasks": 20,
    "bootstrap_links": 15,
    "brews": 37,
    "casks": 27,
    "platforms": 20
  },
  "aliases": [
    {
      "name": "..",
      "command": "cd ..",
      "group": "Easier navigation",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "...",
      "command": "cd ../..",
      "group": "Easier navigation",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "agye",
      "command": "agy -p",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "agyr",
      "command": "agy --continue",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "agyreview",
      "command": "agy -i \"/review\"",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "agyro",
      "command": "agy --mode plan --sandbox --dangerously-skip-permissions -p",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "agyyolo",
      "command": "agy --dangerously-skip-permissions",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "aiup",
      "command": "brew upgrade claude-code@latest codex grok-build && mise upgrade npm:codeburn && herdr-update",
      "group": "General",
      "source": "zsh/aliases.zsh",
      "source_kind": "zsh alias"
    },
    {
      "name": "cat",
      "command": "bat",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cc",
      "command": "claude",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cce",
      "command": "claude -p",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ccjudge",
      "command": "CLAUDE_CODE_PROMPT_CACHE_TTL=1h CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000 claude --dangerously-skip-permissions",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ccr",
      "command": "claude --continue",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ccreview",
      "command": "claude \"/review\"",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ccro",
      "command": "claude -p --permission-mode plan",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ccyolo",
      "command": "claude --dangerously-skip-permissions",
      "group": "Claude Code CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cdd",
      "command": "cd ~/Desktop",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cdl",
      "command": "cd ~/Downloads",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cdp",
      "command": "cd ~/Projects",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cx",
      "command": "codex",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cxe",
      "command": "codex exec",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cxr",
      "command": "codex resume --last",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cxreview",
      "command": "codex \"/review\"",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cxro",
      "command": "codex exec --sandbox read-only --skip-git-repo-check --ephemeral",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "cxyolo",
      "command": "codex --dangerously-bypass-approvals-and-sandbox",
      "group": "Codex CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "fzs",
      "command": "rg --line-number --no-heading --color=always \"\" | fzf --ansi --delimiter \":\" --preview \"bat --color=always --highlight-line {2} {1}\" --preview-window \"+{2}-5\" --bind \"enter:become($(command -v nvim || echo vim) +{2} {1})\"",
      "group": "fzf content search",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "gm",
      "command": "gitmoji",
      "group": "Gitmoji",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "grep",
      "command": "grep --color=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "herdr-update",
      "command": "\"$DOTFILES/herdr-app/herdr-update\"",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ip",
      "command": "curl -s https://ifconfig.me/ip",
      "group": "IP addresses",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "k",
      "command": "kubectl",
      "group": "Kubernetes",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "kctx",
      "command": "kubectl config current-context",
      "group": "Kubernetes",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "kns",
      "command": "kubectl config set-context --current --namespace",
      "group": "Kubernetes",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "kuc",
      "command": "kubectl config use-context",
      "group": "Kubernetes",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "l",
      "command": "eza -lF --icons=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "l",
      "command": "command ls -lF --color=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "l",
      "command": "command ls -lFG",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "la",
      "command": "eza -laF --icons=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "la",
      "command": "command ls -laF --color=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "la",
      "command": "command ls -laFG",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ls",
      "command": "eza --icons=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ls",
      "command": "command ls --color=auto",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "ls",
      "command": "command ls -G",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "piyolo",
      "command": "PI_SUBAGENT_INHERIT=1 mise run pi -- --approve",
      "group": "Agy CLI",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "reload",
      "command": "exec \"${SHELL:-/bin/sh}\" -l",
      "group": "IP addresses",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "sshx",
      "command": "TERM=xterm-256color ssh",
      "group": "SSH compatibility",
      "source": "system/.aliases",
      "source_kind": "system alias"
    },
    {
      "name": "sudo",
      "command": "sudo ",
      "group": "Shortcuts",
      "source": "system/.aliases",
      "source_kind": "system alias"
    }
  ],
  "functions": [
    {
      "name": "ddpm-reset",
      "summary": "Reapply DCI-P3 on the Dell S3225QC after a reconnect.",
      "usage": "",
      "source": "zsh/aliases.zsh",
      "source_kind": "zsh function"
    },
    {
      "name": "dotdocs",
      "summary": "Serve the dotfiles docs site from anywhere and open it in the browser",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "ff",
      "summary": "Fuzzy-find file and open in Zed",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "flushdns",
      "summary": "Clear the local DNS cache using the resolver available on the current OS.",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "fpf",
      "summary": "Forward listening TCP ports on an SSH host to the same local ports. With ports given, forward those; otherwise fuzzy-pick (TAB = multi-select). Blocks until Ctrl-C, or with -b backgrounds once the forwards are up (stop with: pkill -f 'L <port>').",
      "usage": "fpf [-b] <ssh-host> [port...]",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "fs",
      "summary": "Determine size of a file or total size of a directory",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "fwt",
      "summary": "Fuzzy-pick a git worktree from the current repo and cd into it",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "fwtr",
      "summary": "Fuzzy-pick a git worktree and remove it",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "glow",
      "summary": "Run Glow with the repo-managed config and Catppuccin Glamour style by default, wrapping at the terminal width up to 120 columns. A -w passed by the caller comes later on the command line and wins.",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "hcc",
      "summary": "List the herdr spaces closed on a day (default today), oldest first. herdr keeps no close history, so this infers it from hc terminals whose space is gone from the herdr-app layout doc; a space closed with no terminals, or one whose finished terminals were removed, will not show. Usage: hcc [YYYY-MM-DD]",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "killport",
      "summary": "Kill process by port",
      "usage": "killport <port>",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "kpf",
      "summary": "Auto-reconnecting kubectl port-forward.",
      "usage": "kpf [--context <ctx>] [-n <ns>] <resource> <port> [port...]",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "lip",
      "summary": "Print the primary LAN IPv4 address without assuming a macOS interface name.",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "md",
      "summary": "Render Markdown with Glow. With no argument, open README.md when present; otherwise launch Glow's current-directory browser.",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "mkd",
      "summary": "Create a new directory and enter it",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "tre",
      "summary": "`tre` is a shorthand for `tree` with hidden files and color enabled, ignoring the `.git` directory, listing directories first. The output gets piped into `less` with options to preserve color, unless the output is small enough for one screen.",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "upall",
      "summary": "Upgrade Homebrew, mise tools, herdr-core and GitHub CLI extensions, then Apple updates on macOS.",
      "usage": "upall [--restart]",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "wtclean",
      "summary": "Remove worktrees of the current repo that are neither on a branch with one of your open PRs nor where a live hc terminal is. Never uses --force, so dirty worktrees are refused. Branches are kept. Usage: wtclean [-n|--dry-run]",
      "usage": "wtclean [-n|--dry-run]",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "wtnew",
      "summary": "Create a new worktree in ~/worktrees/<repo>/<branch> and cd into it",
      "usage": "wtnew <branch> [base]",
      "source": "system/.functions",
      "source_kind": "system function"
    },
    {
      "name": "wtpath",
      "summary": "Print the conventional path for a repo worktree under ~/worktrees/<repo>/<name>",
      "usage": "",
      "source": "system/.functions",
      "source_kind": "system function"
    }
  ],
  "git": [
    {
      "name": "fwt",
      "command": "fwt",
      "summary": "Fuzzy-pick a git worktree from the current repo and cd into it",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "fwtr",
      "command": "fwtr",
      "summary": "Fuzzy-pick a git worktree and remove it",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "upall",
      "command": "upall [--restart]",
      "summary": "Upgrade Homebrew, mise tools, herdr-core and GitHub CLI extensions, then Apple updates on macOS.",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "wtclean",
      "command": "wtclean [-n|--dry-run]",
      "summary": "Remove worktrees of the current repo that are neither on a branch with one of your open PRs nor where a live hc terminal is. Never uses --force, so dirty worktrees are refused. Branches are kept. Usage: wtclean [-n|--dry-run]",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "wtnew",
      "command": "wtnew <branch> [base]",
      "summary": "Create a new worktree in ~/worktrees/<repo>/<branch> and cd into it",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "wtpath",
      "command": "wtpath",
      "summary": "Print the conventional path for a repo worktree under ~/worktrees/<repo>/<name>",
      "kind": "function",
      "source": "system/.functions"
    },
    {
      "name": "b",
      "command": "!git rev-parse --abbrev-ref HEAD",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "bds",
      "command": "!\"f() { git diff --stat ${1:-main}...HEAD; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "bparent",
      "command": "!\"f() { git log ${1:-main}..HEAD --oneline | tail -1 | cut -d\\\" \\\" -f1 | xargs -I{} git log --oneline -1 {}^; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "branches",
      "command": "branch -a",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "c",
      "command": "clone --recursive",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "co",
      "command": "checkout",
      "summary": "Shorthand for checkout",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "d",
      "command": "!\"git diff-index --quiet HEAD -- || clear; git diff --patch-with-stat\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "di",
      "command": "!\"d() { git diff --patch-with-stat HEAD~$1; }; git diff-index --quiet HEAD -- || clear; d\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "fa",
      "command": "!\"f() { git log --pretty=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)' --decorate --author=$1; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base Find commits by commit message Find commits by author",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "fm",
      "command": "!\"f() { git log --pretty=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)' --decorate --grep=$1; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base Find commits by commit message",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "fo",
      "command": "!git fetch origin",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "go",
      "command": "!\"f() { git checkout -b \\\"$1\\\" 2> /dev/null || git checkout \\\"$1\\\"; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "incoming",
      "command": "!\"f() { b=\\\"${1:-HEAD}\\\"; u=$(git rev-parse --abbrev-ref \\\"${b}@{upstream}\\\" 2>/dev/null) || { echo \\\"no upstream for ${b}\\\" >&2; return 1; }; git fetch -q \\\"${u%%/*}\\\"; git log --no-merges --decorate --pretty=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)' \\\"${b}..${b}@{upstream}\\\"; echo; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch).",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "l",
      "command": "log --graph --abbrev-commit --decorate --format=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)'",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "m",
      "command": "merge",
      "summary": "Shorthand for checkout Shorthand for merge",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "oreb",
      "command": "!\"f() { git rebase origin/${1:-$(git symbolic-ref --short HEAD)}; }; f\"",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1)",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "pub",
      "command": "!git push -u origin $(git b)",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base Find commits by commit message Find commits by author Push current branch to origin and set upstream",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "rh",
      "command": "!git reset --hard origin/$(git symbolic-ref --short HEAD)",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "s",
      "command": "status -s",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "tags",
      "command": "tag -l",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "unpub",
      "command": "!git push origin :$(git b)",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base Find commits by commit message Find commits by author Push current branch to origin and set upstream Delete current branch from origin",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "wtl",
      "command": "worktree list",
      "summary": "Shorthand for checkout Shorthand for merge View abbreviated SHA, description, and history graph of the latest 20 commits View the current working tree status using the short format Show the diff between the latest commit and the current state Show the diff between the state `$number` revisions ago and the current state Show per-file and total added/removed line stats for the current branch from $1 Clone a repository including all submodules Print current branch name Fetch origin Show commits incoming from a branch's upstream (default: current branch). Hard reset the current branch to its origin branch Switch to a branch, creating it if necessary Show verbose output about tags or branches Rebase current branch onto origin's matching branch (or $1) Print the parent commit of the oldest commit on the current branch not found in the given base Find commits by commit message Find commits by author Push current branch to origin and set upstream Delete current branch from origin Git worktree helpers",
      "kind": "git alias",
      "source": "git/aliases.gitconfig"
    },
    {
      "name": "gm",
      "command": "gitmoji",
      "summary": "system alias from Gitmoji",
      "kind": "system alias",
      "source": "system/.aliases"
    }
  ],
  "features": [
    {
      "slug": "topics",
      "title": "Topic-based organization",
      "summary": "Splits configuration into independent topic directories so any tool's setup can be added, edited, or removed without touching the rest.",
      "details": [
        "bootstrap.sh installs every topic by globbing */install.sh, so adding a topic needs no bootstrap edit."
      ],
      "source": "bootstrap.sh"
    },
    {
      "slug": "bootstrap",
      "title": "Bootstrap workflow",
      "summary": "Installs Homebrew dependencies, creates config symlinks, applies themes, and runs macOS setup.",
      "details": [
        "Installs Homebrew when missing and reuses the repo root for path-safe runs.",
        "Uses Brewfile as the package source of truth.",
        "Installs the theme, sets zsh as the default shell, and applies macOS defaults."
      ],
      "source": "bootstrap.sh"
    },
    {
      "slug": "omarchy-bootstrap",
      "title": "Omarchy bootstrap",
      "summary": "Adds shared Bash, Git/delta, GitHub aliases/extensions, Gitmoji, tmux, llama, Starship, VoxType, and Herdr app configuration on Linux without applying macOS defaults.",
      "details": [
        "Runs ten topic setup steps; platform and operational details live in omarchy/README.md.",
        "Preserves Omarchy's existing Bash, Git, and tmux configuration.",
        "Refuses to run outside Linux and does not manage system packages."
      ],
      "source": "bootstrap-omarchy.sh"
    },
    {
      "slug": "shell",
      "title": "Modular Zsh shell",
      "summary": "Loads shared paths, Zsh modules, system aliases/functions, plugin integrations, and shell quality-of-life defaults.",
      "details": [
        "Sources topic files from the repo instead of duplicating config into the home directory.",
        "Enables history sharing, cached completion, case-insensitive globbing, and tool init for zoxide, starship, and mise.",
        "Loads Codex shell completion when available."
      ],
      "source": "zsh/.zshrc"
    },
    {
      "slug": "bash",
      "title": "Additive Bash shell",
      "summary": "Integrates the shared shell layer with an existing Bash startup file without replacing host-managed configuration.",
      "details": [
        "Bootstrap links the Bash fragment under ~/.config/ibarsi-dotfiles/bashrc and adds a marked source block to ~/.bashrc only when missing.",
        "Loads shared paths, exports, aliases, functions, zoxide, Starship, and mise for interactive Bash shells.",
        "Keeps Omarchy's existing ~/.bashrc content and defaults intact."
      ],
      "source": "bash/bashrc"
    },
    {
      "slug": "plugins",
      "title": "Zsh power-ups",
      "summary": "Catppuccin Mocha syntax highlighting and history-backed autosuggestions, plus fzf shell integration, through Homebrew-managed paths.",
      "details": [
        "Loads zsh-autosuggestions with history-first suggestions, Shift-Tab acceptance, and Tab expansion/completion.",
        "Loads the Catppuccin Mocha zsh-syntax-highlighting styles before the plugin.",
        "Sources Homebrew fzf completion and key bindings, with Ctrl-R history search defaults."
      ],
      "source": "zsh/plugins.zsh"
    },
    {
      "slug": "theme",
      "title": "Catppuccin theme setup",
      "summary": "Installs the repository-managed shell prompt, terminal, and app theming assets.",
      "details": [
        "Bootstraps the theme during setup when the installer script is present.",
        "Links and downloads Catppuccin assets for supported terminal and CLI tools."
      ],
      "source": "theme/install.sh"
    },
    {
      "slug": "cli-tools",
      "title": "Modern CLI tools",
      "summary": "Integrates eza, bat, glow, fzf, zoxide, and starship for a modern terminal experience.",
      "details": [
        "Installed via Brewfile and wired into system/.aliases and system/.functions."
      ],
      "source": "Brewfile"
    },
    {
      "slug": "fzf",
      "title": "FZF workflows",
      "summary": "File search, ripgrep jump-to-file, SSH port forwarding, and git worktree navigation helpers.",
      "details": [
        "ff, fzs, fpf, fwt, fwtr."
      ],
      "source": "system/.functions"
    },
    {
      "slug": "tmux",
      "title": "tmux workflow",
      "summary": "Catppuccin-styled tmux with AI-friendly pane/window ergonomics and Claude quiet-window notifications.",
      "details": [
        "Sources Omarchy's own tmux base first when present, layering on top instead of replacing it."
      ],
      "source": "tmux/.tmux.conf"
    },
    {
      "slug": "git-aliases",
      "title": "Portable Git aliases",
      "summary": "Shares Git aliases through an include file without replacing a host-managed Git configuration.",
      "details": [
        "macOS uses the include from the repository-managed global Git config.",
        "On Linux, git/install-aliases.sh links aliases and stack defaults as global includes, with optional delta.",
        "Existing user identity, signing, and host-specific Git settings remain in the host configuration."
      ],
      "source": "git/aliases.gitconfig"
    },
    {
      "slug": "git-log",
      "title": "Advanced Git log",
      "summary": "A `git l` alias renders a compact, colorized log graph for quick history review.",
      "details": [
        "Graph log with abbreviated hashes, relative dates, decorations, and author info."
      ],
      "source": "git/aliases.gitconfig"
    },
    {
      "slug": "gh-extensions",
      "title": "GitHub CLI extensions",
      "summary": "Installs manifest-managed extensions including gh-stack on both platforms and upgrades all installed extensions through upall.",
      "details": [
        "gh/install.sh imports aliases and installs missing entries from gh/extensions.txt.",
        "upall installs missing manifest entries and runs gh extension upgrade --all before Apple updates.",
        "Shared Git defaults enable rerere and select origin as the push remote; repositories can override these locally."
      ],
      "source": "gh/extensions.txt"
    },
    {
      "slug": "gitmoji",
      "title": "Gitmoji subject format",
      "summary": "Global gitmoji-cli defaults keep the emoji and type in the commit subject line instead of pushing it into the body.",
      "details": [
        "Produces subjects like `\u2728 (feat): Title`."
      ],
      "source": "gitmoji/config.json"
    },
    {
      "slug": "ssh-signing",
      "title": "SSH commit signing",
      "summary": "Git signs commits with ~/.ssh/id_ed25519.pub via gpg.format=ssh.",
      "details": [
        "Avoids managing a separate GPG key just for commit signing."
      ],
      "source": "git/.gitconfig"
    },
    {
      "slug": "sshx",
      "title": "SSH compatibility helper",
      "summary": "sshx forces TERM=xterm-256color for hosts that break on Ghostty's xterm-ghostty terminal type.",
      "details": [
        "Mainly useful for older appliances and NAS shells with broken line-editing over SSH."
      ],
      "source": "system/.aliases"
    },
    {
      "slug": "ghostty",
      "title": "Ghostty terminal config",
      "summary": "Ships a managed Ghostty configuration with Catppuccin styling, keybindings, and shell integration defaults.",
      "details": [
        "Symlinked into ~/.config/ghostty/config during bootstrap."
      ],
      "source": "ghostty/config"
    },
    {
      "slug": "zed",
      "title": "Zed editor config",
      "summary": "Stores editor settings and keybindings in-repo and links them into ~/.config/zed.",
      "details": [
        "Bootstrap links both settings.json and keymap.json."
      ],
      "source": "zed/settings.json"
    },
    {
      "slug": "k9s",
      "title": "k9s defaults",
      "summary": "Bootstrap links a repo-managed k9s config using the Catppuccin Mocha skin, a 1000-line log tail, and wrapped log lines by default.",
      "details": [
        "Symlinked to ~/Library/Application Support/k9s/config.yaml."
      ],
      "source": "k9s/config.yaml"
    },
    {
      "slug": "obsidian",
      "title": "Obsidian theme notes",
      "summary": "Obsidian stays in Brewfile; the Catppuccin docs include the manual CLI commands if you want Obsidian to match.",
      "details": [
        "This repo does not automate Obsidian's CLI setup or theme activation."
      ],
      "source": "theme/README.md"
    },
    {
      "slug": "mise",
      "title": "Mise integration",
      "summary": "Layers global settings through conf.d and provides project tools/tasks for reproducible shell workflows.",
      "details": [
        "auto_install, env_cache, and a catppuccin color theme are set as best-practice defaults."
      ],
      "source": "mise.toml"
    },
    {
      "slug": "validation",
      "title": "Validation scripts",
      "summary": "Provides deterministic checks for AI tooling and bootstrap results.",
      "details": [
        "doctor-ai checks binaries, config files, and env vars.",
        "bootstrap-verify checks expected post-bootstrap files and symlinks."
      ],
      "source": "scripts/doctor-ai.sh"
    },
    {
      "slug": "docs-site",
      "title": "Generated reference site",
      "summary": "A searchable docs app under docs/ inventories aliases, functions, git shortcuts, mise tasks, bootstrap links, features, and the platform support matrix from source files.",
      "details": [
        "mise run docs-check fails the build whenever the generated data or the README platform matrix drifts from source."
      ],
      "source": "scripts/generate-docs.py"
    },
    {
      "slug": "precommit",
      "title": "Deterministic guardrails",
      "summary": "Optional pre-commit hooks for shell lint/format, merge hygiene, and secret scanning.",
      "details": [
        "shellcheck, shfmt, gitleaks, plus merge-conflict and trailing-whitespace checks."
      ],
      "source": ".pre-commit-config.yaml"
    }
  ],
  "tasks": [
    {
      "name": "ai-doctor",
      "description": "Check AI toolchain binaries/config/env",
      "run": [
        "./scripts/doctor-ai.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "bootstrap-verify",
      "description": "Verify expected post-bootstrap config links/files",
      "run": [
        "./scripts/bootstrap-verify.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "check",
      "description": "Run core validation for this repo",
      "run": [
        "mise run lint-shell",
        "mise run fmt-check",
        "mise run docs-check",
        "bash -n bootstrap.sh",
        "bash -n bootstrap-omarchy.sh",
        "bash -n bash/bashrc",
        "bash -n bash/install.sh",
        "bash -n k9s/install.sh",
        "bash -n codeburn/install.sh",
        "bash -n macos/.macos",
        "bash -n theme/install.sh theme/install-starship.sh theme/install-btop.sh",
        "bash -n glow/install.sh",
        "bash -n gh/*.sh git/install*.sh",
        "bash -n scripts/doctor-ai.sh",
        "bash -n scripts/bootstrap-verify.sh",
        "bash -n system/.aliases",
        "bash -n system/.exports",
        "bash -n system/.functions",
        "bash -n system/.path"
      ],
      "source": "mise.toml"
    },
    {
      "name": "docs-build",
      "description": "Regenerate the docs site data from repo sources",
      "run": [
        "python3 ./scripts/generate-docs.py"
      ],
      "source": "mise.toml"
    },
    {
      "name": "docs-check",
      "description": "Check topic documentation, local links, and generated data",
      "run": [
        "python3 -m unittest discover -s scripts -p test_check_docs.py",
        "python3 ./scripts/check-docs.py"
      ],
      "source": "mise.toml"
    },
    {
      "name": "docs-serve",
      "description": "Serve the docs site locally with mise-managed Python",
      "run": [
        "python3 -m http.server 4173 --directory docs"
      ],
      "source": "mise.toml"
    },
    {
      "name": "doctor",
      "description": "Run mise diagnostics",
      "run": [
        "mise doctor"
      ],
      "source": "mise.toml"
    },
    {
      "name": "fmt-check",
      "description": "Check shell formatting without writing",
      "run": [
        "shfmt -d bootstrap.sh bootstrap-omarchy.sh bash/*.sh gh/*.sh git/install*.sh k9s/install.sh codeburn/install.sh macos/.macos theme/install.sh theme/install-starship.sh theme/install-btop.sh glow/install.sh zsh/.zshrc zsh/*.zsh scripts/*.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "fmt-shell",
      "description": "Format shell scripts in this repo",
      "run": [
        "shfmt -w bootstrap.sh bootstrap-omarchy.sh bash/*.sh gh/*.sh git/install*.sh k9s/install.sh codeburn/install.sh macos/.macos theme/install.sh theme/install-starship.sh theme/install-btop.sh glow/install.sh zsh/.zshrc zsh/*.zsh scripts/*.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "herdr-new-mod",
      "description": "Scaffold a new herdr-app panel or popup mod",
      "run": [
        "bash herdr-app/new-mod.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "herdr-settings-check",
      "description": "Check herdr-app settings.macos.json and settings.linux.json match apart from zoom, font_size and font_weight",
      "run": [
        "diff -u --label settings.macos.json --label settings.linux.json <(jq -S 'del(.zoom, .font_size, .font_weight)' herdr-app/settings.macos.json) <(jq -S 'del(.zoom, .font_size, .font_weight)' herdr-app/settings.linux.json) || { echo 'herdr-app settings differ beyond zoom, font_size and font_weight. Copy the change to the other file, or if the drift is intentional commit with SKIP=herdr-settings-sync.' >&2; exit 1; }"
      ],
      "source": "mise.toml"
    },
    {
      "name": "herdr-sync",
      "description": "Copy imported herdr-app/lib files into each mod's _lib folder",
      "run": [
        "node herdr-app/sync-lib.mjs"
      ],
      "source": "mise.toml"
    },
    {
      "name": "herdr-sync-check",
      "description": "Check that herdr-app/_lib copies and mods.json are in sync",
      "run": [
        "node herdr-app/sync-lib.mjs --check"
      ],
      "source": "mise.toml"
    },
    {
      "name": "herdr-test",
      "description": "Check herdr-app sync, run node tests, and check mod loading",
      "run": [
        ""
      ],
      "source": "mise.toml"
    },
    {
      "name": "lint-shell",
      "description": "Lint shell scripts in this repo",
      "run": [
        "shellcheck bootstrap.sh bootstrap-omarchy.sh bash/*.sh gh/*.sh git/install*.sh k9s/install.sh codeburn/install.sh macos/.macos theme/install.sh theme/install-starship.sh theme/install-btop.sh glow/install.sh system/.aliases system/.exports system/.functions system/.path zsh/.zshrc zsh/*.zsh zsh/*.theme scripts/*.sh"
      ],
      "source": "mise.toml"
    },
    {
      "name": "mise-install",
      "description": "Install tools from mise.toml",
      "run": [
        "mise install"
      ],
      "source": "mise.toml"
    },
    {
      "name": "precommit-install",
      "description": "Install git pre-commit hooks",
      "run": [
        "pre-commit install"
      ],
      "source": "mise.toml"
    },
    {
      "name": "precommit-run",
      "description": "Run pre-commit hooks across all files",
      "run": [
        "pre-commit run --all-files"
      ],
      "source": "mise.toml"
    },
    {
      "name": "secrets-scan",
      "description": "Run gitleaks against repository",
      "run": [
        "gitleaks detect --source . --verbose"
      ],
      "source": "mise.toml"
    },
    {
      "name": "verify",
      "description": "Run AI doctor + bootstrap verification",
      "run": [],
      "source": "mise.toml"
    }
  ],
  "bootstrap_links": [
    {
      "source_path": "ghostty/config",
      "target_path": "~/.config/ghostty/config",
      "source": "ghostty/install.sh"
    },
    {
      "source_path": "glow/catppuccin-mocha.json",
      "target_path": "~/.config/glow/catppuccin-mocha.json",
      "source": "glow/install.sh"
    },
    {
      "source_path": "glow/glow.yml",
      "target_path": "~/.config/glow/glow.yml",
      "source": "glow/install.sh"
    },
    {
      "source_path": "herdr-app/$src",
      "target_path": "~/.config/herdr-app/$f",
      "source": "herdr-app/install.sh"
    },
    {
      "source_path": "mise/config.toml",
      "target_path": "~/.config/mise/conf.d/00-dotfiles.toml",
      "source": "mise/install.sh"
    },
    {
      "source_path": "tmux/.tmux.conf",
      "target_path": "~/.config/tmux/tmux.conf",
      "source": "tmux/install.sh"
    },
    {
      "source_path": "zed/keymap.json",
      "target_path": "~/.config/zed/keymap.json",
      "source": "zed/install.sh"
    },
    {
      "source_path": "zed/settings.json",
      "target_path": "~/.config/zed/settings.json",
      "source": "zed/install.sh"
    },
    {
      "source_path": "system/.curlrc",
      "target_path": "~/.curlrc",
      "source": "system/install.sh"
    },
    {
      "source_path": "system/.editorconfig",
      "target_path": "~/.editorconfig",
      "source": "system/install.sh"
    },
    {
      "source_path": "git/.gitattributes",
      "target_path": "~/.gitattributes",
      "source": "git/install.sh"
    },
    {
      "source_path": "git/.gitconfig",
      "target_path": "~/.gitconfig",
      "source": "git/install.sh"
    },
    {
      "source_path": "git/.gitignore",
      "target_path": "~/.gitignore",
      "source": "git/install.sh"
    },
    {
      "source_path": "vim/.vimrc",
      "target_path": "~/.vimrc",
      "source": "vim/install.sh"
    },
    {
      "source_path": "zsh/.zshrc",
      "target_path": "~/.zshrc",
      "source": "zsh/install.sh"
    }
  ],
  "packages": {
    "taps": [],
    "brews": [
      "coreutils",
      "moreutils",
      "findutils",
      "gnu-sed",
      "wget",
      "vim",
      "grep",
      "openssh",
      "ack",
      "tree",
      "gnupg",
      "git-lfs",
      "git-delta",
      "gh",
      "tmux",
      "commitizen",
      "pre-commit\"       # Deterministic pre-commit checks",
      "gitleaks\"         # Secret scanning for commits/PRs",
      "cloudflared",
      "jq",
      "oath-toolkit",
      "fzf\"              # Interactive fuzzy selector (pick from lists)",
      "fd\"               # Fast file discovery (complements fzf; not a replacement)",
      "zoxide\"           # Better 'cd",
      "bat\"              # Better 'cat",
      "eza\"              # Better 'ls",
      "btop\"             # Interactive resource monitor",
      "argocd\"           # ArgoCD CLI (gh bd stage drill-down)",
      "mise\"             # Universal version manager",
      "starship\"         # Fast, minimal shell prompt",
      "zsh-autosuggestions",
      "zsh-syntax-highlighting",
      "k9s\"              # Kubernetes cluster TUI",
      "doggo\"            # Modern DNS client (dig replacement for daily use)",
      "mtr\"              # Traceroute + ping in one view",
      "iperf3\"           # Throughput testing",
      "teamookla/speedtest/speedtest\" # Ookla network speed testing"
    ],
    "casks": [
      "ghostty\"           # GPU-accelerated terminal (replaces iTerm2)",
      "terminal-browser",
      "karabiner-elements\" # App-scoped keyboard shortcut remapping",
      "codex\"             # OpenAI Codex CLI",
      "1password-cli",
      "1password",
      "discord",
      "docker-desktop",
      "grandperspective",
      "lulu",
      "nordvpn",
      "obsidian",
      "raindropio",
      "tradingview",
      "brave-browser",
      "google-chrome",
      "zed",
      "slack",
      "spotify",
      "bruno",
      "rectangle\"        # Window manager",
      "signal",
      "wireshark-app\"    # GUI packet analysis",
      "raycast\"          # Productivity launcher",
      "claude-code@latest\" # Claude Code CLI (Anthropic)",
      "typewhisper/tap/typewhisper",
      "font-fira-code-nerd-font\" # Nerd font for icons (eza/starship)"
    ]
  },
  "platforms": [
    {
      "topic": "bash",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "codeburn",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "gh",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "ghostty",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "git",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "partial",
        "detail": "aliases + stack defaults + optional delta"
      }
    },
    {
      "topic": "gitmoji",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "glow",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "herdr-app",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "k9s",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "karabiner",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "llama",
      "macos": {
        "state": "absent",
        "detail": "Linux only"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "macos",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "mise",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "system",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "theme",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "partial",
        "detail": "Starship only"
      }
    },
    {
      "topic": "tmux",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "vim",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "voice-to-text",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "full"
      }
    },
    {
      "topic": "zed",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    },
    {
      "topic": "zsh",
      "macos": {
        "state": "full"
      },
      "omarchy": {
        "state": "absent"
      }
    }
  ]
};
