# Prospective deployment comparison • 17 December 2026

**The locked reader recovered 429 additional exact references. The hybrid simulation saved 152 action equivalents across 1,120 tasks.** The relative reduction of 0.81% [0.56, 1.09] falls short of the 3% gate. The approved configuration remains unchanged.

The selection was locked at aada4fa and approved in Issue 1. [Amendment d654095](TM2-AMENDMENT.md) was committed and verified remotely before this evaluator opened the archive. It replaced the planned targeted/control comparison with the selected deployed 2B versus public unadapted 2B. This is a prospective deployment comparison, separate from development selection. It cannot isolate the rewriting intervention, training recipe or conversion effects.

## Primary result

| Simulation | Total effort | OwnWords savings, paired 95% interval |
|---|---:|---:|
| Base hybrid |18,740.50|0.811% [0.558, 1.089]|
| Local only |18,780.25|1.021% [0.739, 1.326]|
| Literal |18,828.00|1.272% [0.507, 2.089]|
| OwnWords hybrid |18,588.50|reference|

Perfect rejection, one asynchronous call, 500 ms per action, 0.25 actions per inspected word including repeats. A neural proposal must arrive while useful and still match the evolving prefix. Input setup and common confirmation are excluded. Literal repair starts with the same marked position and cue. No personal phrase history. Values are simulated action equivalents. Time measurements below are observed inference latency only.

The initial path cost 16,148 in both hybrids, 86.17% of base effort, versus 15,399 literal. Both arms use the same local initials offer and full typing fallback. Inspection therefore adds work on this path. Neural initial outputs are scored separately. End-to-end savings cannot be inferred from the much larger completion improvement.

## All tasks

Each pair is base / OwnWords. Legal means passing structural checks. Exact requires the reference text after terminal line break removal. Both include all attempts in their denominators. Legal does not imply useful, displayed or intended.

| Task | Exact | Legal | Median ms | p95 ms | Timeouts | Simulated cost | Savings, 95% interval |
|---|---:|---:|---:|---:|---:|---:|---:|
| Initials (280) |1 / 9|4 / 66|503 / 790|939 / 1364|1 / 0|16148 / 16148|0% [0, 0]|
| Marked (280) |103 / 205|146 / 262|734.5 / 772|3002 / 1347|15 / 0|1077 / 1029|4.46% [2.36, 6.67]|
| Prefix (280) |100 / 226|150 / 258|723.5 / 758|3006 / 1306|17 / 0|908.25 / 884|2.67% [1.01, 4.42]|
| Completion (280) |14 / 207|67 / 262|299.5 / 314|514 / 557|0 / 0|607.25 / 527.5|13.13% [8.89, 17.53]|
| Total |218 / 647|367 / 848|565.5 / 696|1482 / 1298|33 / 0|18740.5 / 18588.5|0.81% [0.56, 1.09]|

Exact improvement was 38.30 percentage points [35.09, 41.52]. OwnWords had a slower median and lower overall p95. Aborted requests include cancellation overhead and count as misses. Neither arm had length stops. Initial recovery remains poor at 9/280.

| Stratum (560 each) | Exact | Legal | Median ms | p95 ms | Timeouts | Cost |
|---|---:|---:|---:|---:|---:|---:|
| Different second |109 / 319|186 / 430|554 / 700|1341 / 1293|13 / 0|9496 / 9437.5|
| Same two |109 / 328|181 / 418|573.5 / 689.5|1636 / 1298|20 / 0|9244.5 / 9151|

[Aggregate results](tm2-results.json) include every domain, unrounded intervals to five decimals, log digests and thresholds. Overall timeout rates 2.95% and 0% pass the 5% aggregate limit. Base marked and prefix rates individually exceed 5%. Both retention point differences exceed −1 pp. The lower effort bound exceeds zero and local cost is higher. Neither 3% nor the broader 10% target passed. Replay asserted legal offers and contained no communication action. Human outcomes, elapsed-time gates, separately tuned keyboard superiority and subgroup safety remain unverified. Secondary task intervals are descriptive without multiplicity correction.

## Reproduce

Python 3.12 with NumPy, Node 24, Windows b13171 Intel Arc Vulkan0, one slot, 4 threads, context 2048, 25/25 layers offloaded. Same host session, sequential base then incumbent. Greedy seed 11, 96 tokens, no thinking or prompt cache, two warmups per arm, 3 s timeout. Other release work including network transfers overlapped collection. No latency randomization or separate human timing study.

Start at repository root with the locked archive and local layout from evaluation/SELECTION.md. Place historical training data at ~/Documents/OwnWords-SFT-upload/train.jsonl. The collector pins its hash and those of the three later curricula. Preserve logs in .local/ow2/tm2. Use a fresh directory for independent collection. The runner resumes only a matching saved prefix. Avoid executing a second run for selection.

    python -B second_pass/ownwords/v2/evaluation/tm2-unpack.py PATH_TO_LOCKED_ZIP
    node second_pass/ownwords/v2/evaluation/tm2.cjs
    node second_pass/ownwords/v2/evaluation/tm2.cjs --execute
    node second_pass/ownwords/v2/evaluation/tm2-score.cjs
    python -B second_pass/ownwords/v2/evaluation/tm2-report.py report.json

10,000 paired percentile bootstrap draws resample all four tasks together in 280 dialogue clusters, Python Random 19412. Ratios use pooled totals. No cases dropped. Four curricula yielded zero normalized prompt or complete-reply collisions. Earlier group and prior material checks are in [the lock audit](tm2-locked-fixture-audit.json). The archive and both members matched. The prior audit records a stale embedded selector digest and the corrected notebook lineage. No raw redownload or new selection was performed. Frozen prompts were sent verbatim. In 68 dialogues (272 prompts), speaker labels differed from the editor's alternation convention. Other text matched reconstruction after removing role labels. Semantic and pretraining overlap remain unknown. Exact replay requires access to the archived inputs. Raw dialogues and response logs are excluded from public releases.

Taskmaster-2 by Bill Byrne, Karthik Krishnamoorthi, Saravanan Ganesh, Amit Dubey, Kyu-Young Kim and Andy Cedilnik, Google LLC, [source](https://github.com/google-research-datasets/Taskmaster/tree/d92cb6af3005f1dc09c39e75e7daf4a04905e00b) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). OwnWords transformed role-play dialogue into simulated editing tasks.
