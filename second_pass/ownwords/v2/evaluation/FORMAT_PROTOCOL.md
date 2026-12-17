# Repair format evaluation | protocol 1

Status on 16 December 2026. Harness and mock checks only. No trained word, reply-control or mixed checkpoint result is claimed. Route any model training or spend through the main project coordination chat. This protocol uses only the pre-existing train-derived format split. Do not supply prospective benchmark files.

## Independent reconstruction

Use Node 24.19 from second_pass/ownwords/v2. No npm dependencies. Choose an empty output path outside tracked source. Generate the split once. If already generated, use that directory without rebuilding in place.

    node training/paired-format.cjs --check
    node training/paired-format.cjs ../../../.local/ow2/format1
    node evaluation/format-eval.test.cjs ../../../.local/ow2/format1
    node evaluation/format-eval.cjs plan ../../../.local/ow2/format1 plan.json

The generator verifies the source and complete SHA-256 manifest. The evaluator verifies both validation files, group lineage for both splits, underlying source metadata, prompt reconstruction and exact replacement round trips. There are 251 validation repairs across 74 conversations and 2,416 training rows per arm across 658 different groups. There are 144 marked and 107 prefix validation cases. Evaluation is conditional on strict compatibility and enough remaining work. The incumbent adapter may already know these dialogues. This split is only for clean-base matched training, never a claim of unseen generalization for the incumbent.

The 502 plan entries contain a case/format key, rendered user prompt and its SHA-256. Prompts necessarily include draft, cue and dialogue. Only these prompts go to the endpoint. The command can run from the same computer as scoring. To isolate the inference operator, give them just the plan and a trusted runner, withholding the dataset and keys. The provided collect command reconstructs the plan locally and never passes gold to the request function. The tests generate artificial perfect responses to exercise all six cells, negative protocol tests and a local HTTP mock. These are plumbing checks.

## Training handoff and collection

1. The coordinator owns the launch decision. If approved, use the exact train-word, train-reply and train-mixed files specified by training/paired-format-manifest.json. Never upload lineage or validation as training rows. Keep source order, one clean base revision, tokenizer/template, optimizer, updates, recipe, checkpoint-selection policy and seeds matched. See ../ADAPTIVE_INFERENCE.md for the proposed recipe. Do not tune on these validation results and then call them confirmatory. The current mixed training tests one format per source in balanced proportions.
2. Keep a signed or independently checked mapping of run ID, training digest, base revision, tokenizer/template, export digest, quantization, runtime flags, device and seed. Match artifact precision and runtime. Collect one seed at a time. The harness records the expected training hash and actual local model file digest. It cannot prove a provider trained on those bytes or a server loaded that file. Verify bindings and command lines before scoring. Reject shared artifacts. Never submit these logs to public hubs without a rights and privacy review.
3. Example for comparable GGUF exports on this Arc host. Use a dedicated loopback server, one model at a time. Substitute approved local filenames and aliases. Use an empty log path for every run. Wait for server readiness, then use another shell. Stop the server before changing models. Rotate model order across repetitions. If weights are adapters only, complete a validated matched conversion first.

    llama-server.exe -m reply.gguf --chat-template-file chat_template.jinja --alias ow-reply --host 127.0.0.1 --port 18783 -c 2048 -np 1 -t 4 -ngl 99 --device Vulkan0 --reasoning off --reasoning-budget 0 --no-webui --log-disable

    node evaluation/format-eval.cjs collect ../../../.local/ow2/format1 reply-log.json reply reply.gguf 18783 ow-reply
    node evaluation/format-eval.cjs collect ../../../.local/ow2/format1 word-log.json word word.gguf 18783 ow-word
    node evaluation/format-eval.cjs collect ../../../.local/ow2/format1 mixed-log.json mixed mixed.gguf 18783 ow-mixed
    node evaluation/format-eval.cjs score ../../../.local/ow2/format1 scores.json reply-log.json word-log.json mixed-log.json

All six model × output-format cells use identical ordering per checkpoint, alternating which format comes first by source row. Greedy seed 11, max 96 tokens, cache disabled, two warmup requests excluded, 3 s request timeout. A timeout counts as a miss. HTTP errors or mismatched aliases abort collection. Length stops, tool calls, reasoning, invalid formats, bans, extra edits or altered punctuation cannot produce accepted candidates. Terminal CR/LF only may be removed. Word mode deterministically reconstructs the draft. Reply mode uses the common validator, then the stricter UI gate. Logs are private development material. Use identical device settings and avoid concurrent workloads.

4. Report the six cells, all timeouts and failures, separate marked and prefix rates, medians, p95 and the paired comparisons in scores.json. Primary comparisons are word/word vs reply/reply and mixed in each format vs its corresponding specialist. Cross-format tests diagnose instruction transfer. Compare mixed word vs full control for deployment. One model cannot substitute for the three independently trained arms. Repeat across approved seeds and retain each result.

## Interpretation

Legal is a structurally permitted proposal. Exact is case- and punctuation-sensitive whole-reference equality. Eligible exact additionally requires exact visible prefix case, at least two untyped characters and a response by 3 s. Report counts over all cases. The paired arrays are percentile intervals from 3,000 paired conversation resamples, seed 106. Positive eligibleDeltaPP and directSavingsPct favor the challenger. Negative meanLatencyDeltaMs favors it. Lost and gained count paired changes in eligible recovery. No independent seed uncertainty is included.

repair-metrics.cjs simulates an initial mark, one action per literal character or accepted suggestion, .25 per inspection, perfect rejection and one launch. Direct entry allows 500 ms/action with a 120 ms publication window. Scanning uses 2500 ms/action with an 875 ms window. Only direct mode permits late insertion into an empty frame. Current local count offers are recomputed per visible append. Full review, mistakes, switching between groups and motor variability remain unmeasured. Only the simulated writer uses a reference suffix. Do not infer human speed or safety.

Retain the current production rule until a challenger passes the previously proposed two-percentage-point noninferiority margin in eligible recovery for both formats, shows a positive paired effort interval on an independent deployment trace and passes all interaction safeguards. Prefer a lower p95 or documented tail mitigation. An inconclusive interval means keep the incumbent. This protocol is not a training authorization.
