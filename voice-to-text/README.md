# voice-to-text

Automation for dictation tooling: a daily refresh of the dictation engine's
custom vocabulary, sourced from a project glossary markdown file.

Both platforms read the same `GLOSSARY_MARKDOWN_PATH` variable, set in the
gitignored `system/.extra` since the path is project-specific, and both
extract the same thing: the bolded Term column of a markdown glossary table
(`| **Term** | definition | ... |`), ignoring bold used for emphasis
elsewhere in the doc.

`install.sh` branches on `uname` and sets up whichever side applies.

## macOS - TypeWhisper

- `generate-typewhisper-dictionary.sh` writes a TypeWhisper
  settings-backup-shaped JSON to
  `~/Library/Application Support/typewhisper-dictionary-sync/` and imports it
  into a running TypeWhisper instance via the `typewhisper` CLI if it's on
  `PATH`.

- `com.ibarsi.typewhisper-dictionary-sync.plist` runs that script every day
  at 7:00 AM via launchd. Change `StartCalendarInterval` to adjust the time.

- Re-running is safe: TypeWhisper dedupes dictionary entries by
  `(type, original)`, so nothing is duplicated or overwritten.

Logs: `~/Library/Logs/typewhisper-dictionary-sync.log`.

**Known gap:** the import is additive only — renaming or removing a term in
the glossary doesn't clean up the old entry in TypeWhisper. Harmless (it's
just extra vocabulary bias, not a wrong correction) but worth knowing.

## Omarchy - VoxType

VoxType runs the parakeet engine, which has no decoder-side vocabulary bias
(`whisper.initial_prompt` is whisper-only). So terms are applied *after*
transcription, by **`[text.replacements]`** in `~/.config/voxtype/config.toml`
— deterministic casing, hyphen and acronym fixes, at zero latency.

`generate-voxtype-vocabulary.sh` writes that block, and also dumps the plain
term list to `~/.config/voxtype/glossary.txt` for the (currently disabled) LLM
pass described below.

### Running on the CPU

VoxType runs its CPU build (`/usr/lib/voxtype/voxtype-onnx-avx512`), not the CUDA build that `/usr/bin/voxtype`
starts. The CUDA build kept 4.3 GiB of VRAM even when idle. The [local model](../llama/README.md) needs about
29 GiB of the 32 GiB card, so the two cannot share the GPU. On this CPU the parakeet model loads in about 2 s,
and dictation stays fast.

`voxtype-cpu.conf` is a systemd drop-in that replaces the service's `ExecStart`. The installer links it to
`~/.config/systemd/user/voxtype.service.d/cpu.conf`. To go back to the GPU, remove that link, then run
`systemctl --user daemon-reload && systemctl --user restart voxtype`.

### The LLM pass — built, tested, currently OFF

`voxtype-glossary-correct.sh` is a `output.post_process.command` script that
pipes the transcription through a local `llama-server` with the glossary in
the system prompt, correcting terms with the sentence in view
(`"the account accrues interest"` → `"the Product accrues interest"`, while
`"my bank account"` is left alone).

It works, but **it is not wired up**, because no suitable local model is
installed. The only one available, `muse-glimmer`, is a custom 28B
architecture that reasons unconditionally — it emits `reasoning_content`
before `content` and cannot be told to stop (`enable_thinking: false`,
`reasoning_budget: 0` and a prefilled `<think></think>` were all ignored).
In practice that meant:

- 2891 generated tokens in reply to a 126-character sentence
- a 10s stall, then a timeout fallback to the raw transcription
- capping `max_tokens` fixed the stall but truncated the reply mid-thought,
  so the pass never corrected anything

To revisit, install a small **non-reasoning** instruct model — Qwen3-4B-
Instruct-2507 or Qwen2.5-7B-Instruct are good fits; note plain `Qwen3-4B` is
hybrid-reasoning and reproduces the bug. Then:

```bash
voxtype config set output.post_process.command \
  ~/dotfiles/voice-to-text/voxtype-glossary-correct.sh
export VOXTYPE_LLM_MODEL=<preset-name>   # in system/.extra
systemctl --user restart voxtype
```

Watch out for VRAM: `muse-glimmer` is configured with a 512k context and
leaves ~600 MiB free on a 32 GB card, so its `ctx-size` needs lowering first.

`voxtype config unset output.post_process.command` does **not** work — it
leaves an empty `[output.post_process]` table, which VoxType rejects as
`missing field 'command'`. Delete the whole two-line section instead.

`voxtype-vocabulary-sync.timer` runs it daily at 07:00 (`Persistent=true`, so
a run missed while the machine was off fires at next login). Adjust with
`OnCalendar`.

Logs: `journalctl --user -u voxtype-vocabulary-sync`.

### What gets a replacement entry

Replacements are case-insensitive substitutions with no sense of context, so
only fixes derivable from the term's own spelling are emitted — never a change
of word choice. The "Aliases to avoid" column is deliberately **not** mapped:
`"account" = "Product"` would rewrite every "account" you ever dictate.

A hyphenated compound gets **three** keys, because that's how many ways the
engine can render one and a lookup table has no fuzzy matching to fall back
on — with a variant missing, the fix lands at random. Both misses below were
found on real audio, not in the test suite:

| Rendering | Key | |
| --------- | --- | - |
| spaced | `"sub ledger"` | the derived spoken form |
| hyphenated | `"sub-ledger"` | the term itself, lowercased |
| run-together | `"subledger"` | |

Watch for a run-together form that lands on a real word (`Co-Op` → `coop`);
that needs a `DENYLIST` entry.

Phonetic mishearings (`omaci` → `Omarchy`, `hyperlind` → `Hyprland`) can't be
derived from spelling. Add those by hand above the generated markers.

| Term | Entry | Why |
| ---- | ----- | --- |
| `Ledger Transfer` | `"ledger transfer"` | multi-word |
| `Sub-Ledger` | `"sub ledger"` `"sub-ledger"` `"subledger"` | hyphen, heard three ways |
| `FedNow` | `"fed now"` + `"fednow"` | CamelCase compound |
| `ACH` | `"ach"` | acronym |
| `Card` | *(skipped)* | bare English word — would capitalise ordinary prose |
| `BIN` | *(skipped)* | acronym that's also an English word; see `DENYLIST` |

Hand-written entries in `[text.replacements]` outside the generated markers
are preserved, and win over a generated entry with the same key — a duplicate
key would be a TOML parse error and would take the whole config down.

Unlike the macOS side, this regenerates rather than appends, so **removing a
term from the glossary removes it here too.**

### Overrides

| Variable | Default |
| -------- | ------- |
| `GLOSSARY_MARKDOWN_PATH` | *(required, from `system/.extra`)* |
| `VOXTYPE_CONFIG` | `~/.config/voxtype/config.toml` |
| `VOXTYPE_GLOSSARY` | `~/.config/voxtype/glossary.txt` |
| `VOXTYPE_VOCABULARY_DENYLIST` | `bin pan swift` |
| `VOXTYPE_LLM_ENDPOINT` | `http://127.0.0.1:1234/v1/chat/completions` |
| `VOXTYPE_LLM_MODEL` | `muse-glimmer` |
| `VOXTYPE_LLM_TIMEOUT_SECS` | `10` |

The `VOXTYPE_LLM_*` variables only matter if the LLM pass is re-enabled. It
fails open: no glossary, no `llama-server`, a timeout, a refusal, or a
suspiciously long reply all fall back to the raw transcription. The
replacements table still applies in that case, since it runs inside VoxType.

### Tests

```bash
bash voice-to-text/test-generate-voxtype-vocabulary.sh
```

Runs the generator against a throwaway glossary and config, covering the TOML
splice, the term filter and idempotency. Does not touch the real config or
restart the daemon.

#### Checking that a replacement actually fired

The suite covers what the generator *writes*, not what VoxType *does* with it.
To confirm a term is being substituted on real audio, dictate a short sentence
containing it and read the journal:

```bash
journalctl --user -u voxtype --since "-5 min" -o cat | sed -E 's/\x1b\[[0-9;]*m//g'
```

Both the `Transcription completed` and `Transcribed:` lines are logged
**before** the replacements run, so they always show the raw engine output —
diffing them proves nothing. The receipt is the character count on the last
line:

```
Transcribed: "We settle that over Fed now. ... "   <- 103 characters
Text pasted via clipboard + ctrl+v (102 chars)     <- 102, so a substitution ran
```

Pick a probe the engine can't produce on its own. `fed now` → `FedNow` is a
good one; an acronym like `sar` → `SAR` is not, because parakeet often
uppercases those unprompted and the test can't distinguish the two.

Verified this way on VoxType 1.0.1: matching is **case-insensitive and
word-bounded**, so short acronym keys (`ach`, `cif`, `sar`) do not fire inside
`approach`, `specific` or `Caesar`.

## Installation and configuration privacy

Both platform bootstraps run `bash voice-to-text/install.sh`. The installer seeds `~/.config/voxtype/config.toml` from the tracked template only when absent and keeps it a real, machine-local file so generated private glossary terms never write through a symlink into the public repo. It also registers the `voxtype-local` Git clean filter. On macOS it loads/kickstarts the launchd job; on Linux it enables the user timer and attempts an initial sync.

[Local overrides](../system/README.md#local-environment-conventions) · [Local inference server](../llama/README.md) · [Repository index](../README.md)
