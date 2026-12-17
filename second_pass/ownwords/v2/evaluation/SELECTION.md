# Deployment decision • 17 December 2026

[Configuration lock](../release/selection.json) · [full aggregate evidence](final-results.json) · [protocol](FOUR_WAY.md)

Retain the deployed 2B Q4_K_M, whole-reply repair and neural priority at eligible boundaries. Require validation, stable selection and explicit writer confirmation. Local suggestions and literal input remain available. Coordination approval is pending. The RC1 package remains intact. No prospective evaluation or public submission is authorized here.

## Selection evidence

Taskmaster-1 development replay, one repair in each of 200 previously examined groups. Screened for normalized training prompts and whole replies across the four curricula. Related dialogue exposure remains possible. The model sees only the request. Correct means exact reference text. Eligibility also requires a valid, useful edit within the request budget. A reference mismatch can still be plausible. Never communicate a proposal automatically.

| Checkpoint / output | Exact | Eligible exact | Eligible wrong | Median / p95 ms | Direct | Scan | Paired eligible difference pp | Paired direct savings % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| RC1 reply |125|105|30|631.5 / 1018|862.25|815|reference|reference|
| Word specialist word |83|83|104|350 / 415|875|889.5|−18 to −4.5|−4.027 to 0.641|
| Reply specialist reply |118|99|31|558.5 / 892|856.25|817.5|−8 to 2|−0.712 to 2.004|
| Mixed reply |114|98|29|616.5 / 998|868.5|821.25|−8.5 to 1.5|−1.94 to 0.142|
| Mixed word (secondary) |75|75|97|323 / 376|873.75|889.25|−22 to −8.5|−3.874 to 0.851|

Intervals are paired 95% group bootstrap ranges, 3,000 draws, conditional on recorded request latencies. The direct simulation uses 500 ms per action and charges 0.25 per inspection. Scan uses 2,500 ms and a 1,250 ms scan setting. Lower costs are better. Literal direct cost was 1,101 and local-only 896.75. RC1 saves 3.847% [1.813, 6.186] over local under perfect rejection. These are simulated actions with no human timing or fatigue evidence.

No challenger clears either the −2 pp recovery lower limit or the positive effort lower bound. The reply specialist gained 10 eligible hits but lost 16. Its six-unit direct advantage is uncertain and reverses under scanning. Replacement supervision solved the incumbent's strict word-format failure but exposed many wrong proposals. Word precision among eligible suggestions was 83/187 against RC1's 105/135. Mixed-format training did not close that gap. No alternate parser, best-per-request switching or provider scores entered selection.

| Synthetic diagnostics | Eligible repair /48 | Initial exact /24 | Completion exact /24 | Timely useful completion /24 |
|---|---:|---:|---:|---:|
| RC1 |18|2|5|3|
| Word |11|0|2|1|
| Reply |16|0|1|1|
| Mixed reply |11|0|4|3|

Both initial hits became invalid across all challengers. Of RC1's three timely completions, word preserved fresh-14, reply preserved fresh-10 and mixed preserved both. None preserved fresh-15. Mixed recovered another timely completion elsewhere. The report lists all seven incumbent exact successes including the late and ineligible ones. Small synthetic probes support regression checks only.

The 251 validation repairs include 236 incumbent training prompts and all 251 incumbent training replies. Within the new arms alone, primary eligible recoveries were 180 reply, 139 word and 165 mixed. Do not use that slice for the incumbent comparison. The original rank-64 multitask curriculum differs from the rank-16 specialist runs in size, tasks and training conditions. This study cannot attribute an incumbent difference solely to output format or Adaptive Data. Taskmaster-2 remains sealed.

## Direct comparison after lock

| Q4_K_M full reply | Exact | Eligible exact | Eligible wrong | Median / p95 ms | Direct | Scan |
|---|---:|---:|---:|---:|---:|---:|
| Public Qwen3.5-2B |37|35|26|608.5 / 1578|883.5|877.25|
| Deployed RC1 |125|105|30|631.5 / 1018|862.25|815|
| Same adapter rebuilt |123|104|33|657.5 / 1086|861|815|

RC1 gained 76 eligible recoveries and lost six relative to base, +35 pp [27.5, 42]. Simulated direct savings were 2.405% [0.558, 4.595]. Base had one timeout and seven length stops. Eligible errors increased by four despite the improved precision. At 250 and 1,000 ms per action the deployed costs were 878.5 and 850 versus base 889.75 and 882.25. Every model must retain confirmation and rejection controls.

Byte comparison against the base shows all four local conversions match metadata and 188/284 tensor regions exactly, differing only in the 96 projected weights. Deployed RC1 shares metadata and layout but differs in 106 additional tensor regions including normalization values. Differences in conversion arithmetic are plausible. The provider revision is unknown. The same-pipeline sensitivity check isolates this concern. Rebuilt versus base gained 75 and lost six, +34.5 pp [27, 41.5], with 2.547% direct savings [0.784, 4.689]. Rebuild versus RC1 lost two and gained one. Keep the already tested deployed artifact.

## Reproduction

Use [the earlier instructions](FOUR_WAY.md) for the two development inputs, archive checks, incumbent logs and runtime. Run the following from repository root on Windows with Node 24, Python 3.12, bsdtar and trusted offline assets. The four user-supplied Downloads archives are assigned by filename and checked by digest against the release reports. Archive bytes do not independently attest provider run identity. The completion ledger is 10d7286.

Place the Qwen/Qwen3.5-2B single safetensor shard, config.json and other snapshot files at .local/ow2/upstream using revision 15852e8c16360a2fea060d615a32b45270f8a8fc. Provider base revision unspecified. In .local/ow2/final use llama.cpp b12360 converter including conversion and gguf-py, and its Windows CPU x64 binaries in quantizer (ZIP SHA-256 eae1726047e0eaa707b1302929d196c999b96c2f243b21aea6e93bcebacc4e17). Install CPU Torch 2.16.0, Transformers 5.4.0, NumPy 2.2.6, safetensors, sentencepiece and protobuf with dependencies. Set HF_HUB_OFFLINE=1, OMP_NUM_THREADS=4 and OPENBLAS_NUM_THREADS=1. No network calls needed during conversion or inference.

    python -B second_pass/ownwords/v2/evaluation/build-gguf.py word reply mixed base original
    python -B second_pass/ownwords/v2/evaluation/check-gguf.py word reply mixed original incumbent
    node second_pass/ownwords/v2/evaluation/four-way.test.cjs .local/ow2/format1
    node second_pass/ownwords/v2/evaluation/run-arc.cjs word reply mixed base original
    node second_pass/ownwords/v2/evaluation/final-score.cjs choice.json
    node second_pass/ownwords/v2/evaluation/final-score.cjs all.json --base --original

The local builder adds scale × B × A computed in float32 to half-precision base tensors after casting the delta to half, converts to f16 GGUF without MTP, then quantizes Q4_K_M. Base uses identical tokenization with no adapter. Original denotes a sensitivity run of the original adapter through this same pipeline. Incumbent always means the deployed RC1 bytes. Each new server is loopback-only on 18785, with a shared template, b13171, Vulkan0, 25/25 layers offloaded, one slot, four threads, context 2048, reasoning disabled. Two warmups per suite, fixed order and protocol. RC1 measurements came from the prior run. Runtime logging for startup verification, host load and session order can affect wall time. Timings are single observations. No repeated-run latency inference.

Use fresh private output paths. Logs contain development text and stay local. The final scorer pins historical log hashes for exact audit. For independent runs with fresh timing logs use compare-four.cjs as in FOUR_WAY.md and append base and original logs. Do not overwrite archived results. The selection hash covers the four-arm choice.json only. Additional arms were scored separately after lock. Repeated timings will change file hashes.
