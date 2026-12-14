# Resource ledger and decision rules

**Observed, 13 December 2026.** The authenticated Adaption connector was already installed. The [redacted snapshot](evidence/platform.json) records 17 training bases, 10 hosted choices, zero datasets/runs/stacks and **1,250 available credits**. The Invent call had estimate=true, returned no ID, and quoted 10 credits for that 100-row English request. Bonus attribution, expiry, transfer rights, post-launch prices and training eligibility are unconfirmed. No credits used. No platform object was created.

## Proposed internal ceilings, subject to approval

| Envelope | Credits | Decision |
|---|---:|---|
| Adaptive Data canary, verified rewrites and Visualize | 150 | Quote the exact adaptation plus any separately billed analysis before every launch |
| Main AutoScientist | 650 | One iteration, no unreviewed automatic expansion, check order total |
| Rebalanced or equal-size control run | 250 | Only after export works and a dev decision justifies the expense |
| Inference comparisons | 25 | Separate cap covering counted tokens and any add-ons |
| Uncommitted reserve | 175 | Preserve for failures or a better-supported model after explicit reallocation |
| Total | 1,250 | Caps are neither quotes nor authorization |

If the second run is infeasible, preserve the verified main run and report pipeline-level evidence. If the main run exceeds the cap, compare legitimate lower-cost recipes, reduce optional work and present an explicit reallocation for approval. Never assume the published grants for the summer competition. Recheck available balance before each job. Give one operator control of the ledger.

For 600 calls × 600 uncached input and 48 billed output tokens, the snapshot's Gemma 4 31B rate gives 0.36 × 0.09 + 0.0288 × 0.34 = 0.042192 credits. Hosted Qwen 3.5 397B gives 0.36 × 0.55 + 0.0288 × 3.5 = 0.2988. Examples exclude other tools, retries, additional reasoning tokens and possible minimums. They are different models from the proposed export. See [sources and caveats](ADAPTION_CAPABILITIES.md). No chargeable inference was used.

## Model selection

- **First diligence on Qwen3.5 2B and 4B.** A 2B Q4 CPU probe is feasible here. Its limitations are measured only in that mode. Check an unquantized base and/or identically quantized training and evaluation pair. The live catalog supports LoRA and full for both. Verify 2B minimum, recipe and release path. Static docs give 1,000 rows for 4B. Use 4B if the stronger dev result, export and quote warrant it. Prefer 2B when it reaches comparable quality with lower measured cost and latency. No architecture was selected solely by size.
- **9B and beyond.** Use 9B if 2B/4B lack semantic capacity on the preflight and there is adequate reload hardware and a quote. For 27B, 35B-A3B, 31B or 120B test hosted or available checkpoints as separate comparators if authorized. Some have higher data floors or different licenses. Sparse activation does not eliminate total storage. An inaccessible release weakens the entry. A general-model victory on the pilot increases the value of a compact reader that can run under local control.
- **Training setup.** Obtain recommend_autoscientist_hyperparameters on the ready, verified data. Compare a starting LoRA rank 16, alpha 32, dropout .05, learning rate .0001, cosine, .05 warmup, two epochs, train_on_inputs false and batch max against the recommendation. These are proposed starting choices, untested. Use the recommendation unless dev diagnostics or reproducibility requirements support overrides. Check actual template and loss masking. Log all resolved choices and random seed if exposed. One iteration isolates the initial export and cost. With an approved multi-iteration budget let AutoScientist tune on internal data, then independently evaluate. Never select on the sealed test. Avoid DPO unless the documented 12,000-pair floor and validation workload are met.

## Hardware, time and failure

This Windows machine reported a Core Ultra 7 155H, 22 available logical processors, Intel Arc graphics, approximately 15.5 GiB system RAM, roughly 2.3 GiB free during inspection and about 717 GiB free disk. No demonstrated NVIDIA runtime. The CPU Q4 experiment used a 1,280,835,840-byte local model and a verified Windows llama.cpp build. They remain under ignored .local for replay. A BF16 checkpoint needs roughly 2 bytes per parameter before activations, caches, adapters or merge overhead. A nominal 4B model alone is about 8 GB. Plan a separate sufficiently provisioned environment for merge/reload if needed. Do not provision paid resources automatically.

No training duration or queue guarantee was verified. Measure queue, first progress, completion, export, local throughput and hub upload throughput separately. Wall-time estimate = queue + training + export + scoring calls × measured seconds per request / measured concurrency + verification and upload. Example: 600 requests at 3.15 seconds each occupy about 32 minutes sequentially per arm on the pilot setup. Three such arms are about 95 minutes, excluding boot, long prompts and variance. Benchmark the actual candidate. Allocate buffer before December 17.

Keep a private ledger keyed by stage, parent hashes, normalized request, revision, quote units, approved cap, idempotency key, actual debit, job ID and times. Poll dataset status with backoff from 5–10 seconds and training from 30–60 seconds. On ambiguous timeout inspect active jobs first. Never retry a paid submission blindly. After failure, preserve errors, last good artifacts, paid amount and the newly proposed quote. Explicit approval is required before spending, chargeable runs, purchases, credential creation, publishing or external messages.
