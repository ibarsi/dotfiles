# llama

A local OpenAI-compatible model endpoint on `127.0.0.1:1234` for coding agents such as Pi. It serves
[Inkling 2 Mini](https://huggingface.co/thinkingmachines/Inkling-2-Mini) on the Omen's RTX 5090. The first request
starts the model, and the model leaves the GPU after 15 minutes without a request.

Until 2026-12-05 this endpoint served Muse-Glimmer through llama.cpp. That configuration is archived in
[`muse/`](muse/README.md), with the steps to restore it.

## What runs

| Part | What it is |
|------|------------|
| Model | Inkling 2 Mini from Thinking Machines: 26.4B parameters, a mixture of experts with about 3.4B active per token, Apache-2.0. Its middle 12 layers run three times for each token. |
| Weights | The official checkpoint, with NVFP4 experts and MXFP8 in the last 4 layers (19 GB), in `~/models/hf/Inkling-2-Mini`. |
| Engine | [TensorFold](https://github.com/jschmied/TensorFold), an inference engine with kernels for this model, built by [MiaAI-Lab's RTX 5090 recipe](https://github.com/MiaAI-Lab/Inkling-2-Mini-RTX-5090-TensorFold). It runs in the Docker container `inkling2-mini-tf`. |
| Drafter | [DFlash2](https://huggingface.co/incoai/Inkling-2-Mini-DFlash2), a 0.49B model for speculative decoding, in `~/models/hf/Inkling-2-Mini-DFlash2`. |

The model does not run on llama.cpp. llama.cpp (and Ollama) can serve a 4-bit GGUF of Inkling, but they have no
drafter for this model. TensorFold serves the official FP4/FP8 checkpoint directly on the Blackwell tensor cores.

Measured on this machine: 229 tok/s decode (352 tok/s on code), a first-token time of about 50 ms, and a cold
start of about 40 s.

## Speculative decoding

Each decode step of a large model reads all of its active weights from VRAM, so the step time depends on memory
bandwidth, not on compute. Speculative decoding uses that spare compute:

1. The drafter, which is small and fast, proposes the next 7 tokens.
2. Inkling checks all 7 in one pass. That pass costs about the same as one normal step.
3. Inkling keeps the proposed tokens up to the first one it disagrees with, and adds its own token there.

The output is the same as without the drafter: the recipe's `tools/exact.py` compares drafted replies with
undrafted ones byte for byte. Only the speed changes. Code gains the most (about 3.5x) because it is
predictable. Prose gains about 2x.

## Files

| File | Installed to | Purpose |
|------|--------------|---------|
| `inkling/inkling.socket` | `~/.config/systemd/user/` (link) | Listens on `127.0.0.1:1234` and starts the proxy on the first connection. |
| `inkling/inkling-proxy.service` | same | `systemd-socket-proxyd` forwards to the container on `127.0.0.1:8888`. It exits after 15 minutes without a connection. |
| `inkling/inkling.service` | same | Starts and stops the container through `inkling-server`. `StopWhenUnneeded` stops it when the proxy exits. |
| `inkling/inkling-server` | not installed | Clones the recipe at a pinned commit into `~/src`, sets the serving options and runs the recipe's `start.sh` or `stop.sh`. |
| `inkling/inkling.env` | not installed | The settings: the context window and the adapter flag. |

`install.sh` links the units from `inkling/` and enables the socket. It needs no root. `bootstrap-omarchy.sh` calls it.

## How a request flows

1. A client, for example Pi, connects to `127.0.0.1:1234`.
2. If the model is not running, systemd starts `inkling.service`. The connection waits about 40 s while the
   weights load and the recipe's smoke test passes.
3. The proxy forwards the connection to TensorFold on port 8888.
4. After 15 minutes with no connection, the proxy exits, `inkling.service` stops, and the GPU memory is free.

The socket starts at boot, before login, because lingering is on for this user (`loginctl enable-linger`). The
first request after a reboot loads the model.

## Settings (`inkling/inkling.env`)

| Setting | Default | Meaning |
|---------|---------|---------|
| `INKLING_CONTEXT` | `131072` | Tokens in each context window. Keep the `contextWindow` of the `inkling` provider in `~/.pi/agent/models.json` equal to it. |
| `INKLING_PARALLEL` | `2` | Requests served at the same time. Each one reserves a full window of VRAM. |
| `INKLING_ADAPTER` | `0` | `1` serves the checkpoint with the pi adapter merged in. |

To apply a change, run `systemctl --user stop inkling`. The next request starts the model with the new settings.

`inkling-server` also sets these recipe options: no vision (`VISION=0`) and loopback only.

## VRAM budget

With two 131072-token windows the container uses about 29.5 GiB of the 32 GiB card (30.2 GiB in use, measured):

- 24.9 GiB for the weights, the drafter and the engine.
- 2.5 GiB for each context window (fp8 KV cache), 5 GiB in all.
- 1 GiB for the prompt cache, which lets a follow-up turn skip the conversation it has already read. With one
  window (`INKLING_PARALLEL=1`) it is 3.2 GiB.
- 1 GiB kept free.

So nothing else large can use the GPU while the model runs. voxtype runs on the CPU for this reason, with a
drop-in in `~/.config/systemd/user/voxtype.service.d/cpu.conf`.

If other GPU work needs about 4 GiB, set `INKLING_CONTEXT=98304`. That window loads, but leaves no VRAM for the
prompt cache, so each turn reads the whole conversation again (about 3 s at 50k tokens). With `65536`, the
prompt cache gets 0.6 GiB.

## The optional pi adapter

[`harness-hub/Inkling-2-Mini-pi-adapted`](https://huggingface.co/harness-hub/Inkling-2-Mini-pi-adapted)
(Apache-2.0) is a LoRA adapter for Inkling as the model behind Pi. Reinforcement learning trained it on 1,431 bug-fix
and security tasks in Pi. It changes only the attention projections, so it changes how the model works, not
what it knows. Its main effect is less thinking: fewer tool calls, fewer output tokens, and fewer replies cut
off by the token limit at high effort. It is trained for reasoning effort `high`.

It is off by default. In a plan-execution eval on this machine (19 coding tasks, each graded by tests that the
model did not see), base Inkling at medium effort did as well or better, and was faster:

| Configuration | Full plans | Short plans | Hard plans | Median time per task |
|---------------|-----------:|------------:|-----------:|---------------------:|
| Muse-Glimmer, medium | 8/8 | 6/8 | 2/3 | 110 s |
| Inkling base, medium | 8/8 | 7/8 | 3/3 | 63 s |
| Inkling with the adapter, high | 8/8 | 7/8 | 2/3 | 78 s |

TensorFold has no LoRA support, so the adapter is merged into a copy of the checkpoint:
`~/models/hf/Inkling-2-Mini-pi-merged`. Its shard has the SHA-256 `f93e4760…` that `inkling-server` checks. To use it:

1. Set `INKLING_ADAPTER=1` in `inkling/inkling.env`.
2. Run `systemctl --user stop inkling`.
3. In Pi, select reasoning effort `high`.

How the merged copy was made, if it needs to be made again:

1. Download `vllm/adapter_config.json` and `vllm/adapter_model.safetensors` from the adapter repo at revision
   `ecc7355e29ca08cd7dae8ffea342c3e757c242f3` into `~/models/hf/inkling-pi-adapted/vllm`.
2. Make a reflink copy of the base checkpoint: `cp -r --reflink=always`. The copy takes no extra disk on btrfs.
3. For each of the 96 adapter targets (`wq_du`, `wk_dv`, `wv_dv`, `wo_ud` in the 24 layers), compute
   `W + (alpha / r) * B @ A` in FP32 with `alpha / r = 2`. Round it once to BF16 and write it over the tensor's
   bytes in the copy. The tensors keep their shape and dtype, so the file layout does not change.

BF16 cannot hold most of the very small updates, so the merge is lossy. Check the effect in use before you
depend on it.

## Using it from Pi

The `inkling` provider in `~/.pi/agent/models.json` points at `http://127.0.0.1:1234/v1`, model
`Inkling-2-Mini`, with `supportsReasoningEffort` on. Select it with `pi --model inkling/Inkling-2-Mini`. Use
medium effort for coding: high thinks too long, and low is too shallow.

## Operations

```bash
systemctl --user status inkling.socket inkling-proxy.service inkling.service
journalctl --user -u inkling.service -f          # start log, including the recipe's output
docker logs -f inkling2-mini-tf                  # engine log, prompt cache statistics
systemctl --user stop inkling                    # free the GPU now; the next request starts it again
systemctl --user disable --now inkling.socket    # turn the endpoint off
curl -s http://127.0.0.1:8888/metrics            # live decode and prefill rates, while it runs
```

## Known problems

- **A request that finds every stream busy is refused, not queued.** The server has two streams
  (`INKLING_PARALLEL=2`), enough for a main agent and one sub-agent. A third request at the same time fails.
  Two streams leave only 1 GiB for the prompt cache. If other GPU work needs VRAM, set `INKLING_PARALLEL=1`
  (3.2 GiB of cache) or lower `INKLING_CONTEXT`.
- **A start that fails is retried by each new connection.** If the model cannot load, for example because other
  GPU work took the VRAM, every request starts a 30 s attempt. Read `journalctl --user -u inkling.service`.
- **The recipe's last step fails on Arch.** `start.sh` ends with a banner that runs `hostname -I`, which Arch's
  `hostname` rejects (exit 64) after the server is up. `inkling-server` accepts the start when `/health` answers.
- **The model always thinks.** Even at reasoning effort `none` it reasons briefly. Give requests a generous
  `max_tokens`.
- **The recipe needs 8 GiB of free host RAM while it loads.** If other processes leave less, the load stops.
- **The prompt cache holds about 150k tokens.** Past that, every turn reads the whole conversation again.

## Security

The socket and the container bind `127.0.0.1` only, and the server has no API key. The recipe defaults to
`0.0.0.0`, so `inkling-server` sets `HOST=127.0.0.1` itself and ignores a `HOST` or `PORT` from the shell. Do
not change the bind address without adding `TENSORFOLD_API_KEY`.

[Omarchy bootstrap](../omarchy/README.md) · [Repository index](../README.md)
