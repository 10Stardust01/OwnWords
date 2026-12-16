# OwnWords adaptive inference | 16 December 2026

This updates the decisions in ARBITRATION.md. The previous commit and evidence remain available. Engineering through 21f5feb was merged into research/ownwords-arbitration at 8d68524, including the independent replay, provider diagnosis and intake audit. No training, paid calls, uploads or prospective Taskmaster-2 cases were used. All numbers are exploratory. The training material comes exclusively from the existing train split.

The final fetch also brought in 8547cba at merge 3324704. The masked retry audit remains exploratory and its two independent review gates are unchanged. The format experiment uses no provider-generated examples.

## Runtime decision

Use optional **neural priority at immutable boundaries**. Start with local assistance only. The count worker runs independently. When enabled, let one validated neural result win at publication if distinct, still legal, exact-prefix compatible, within its 3 s lease and worth at least two remaining characters. Keep the existing local result on identical text. No replacement of a published offer. Continue to require explicit acceptance, exact review and a fresh confirmation. Keep the 120 ms direct and bounded scan scheduling and the original restrictions on memory, context, repair history and stale replies. The Fewer suggestions policy now avoids unnecessary neural launches, consistent with the previous price gate. Keep full-reply repair. No experimental token chooser, extra persistent history, speculative decoder or calibration table ships in the browser bundle.

### Why remove the score?

At horizon zero, U(p) = 1.25p − .25 − cm. The pairwise difference is 1.25 times the reliability gap. Price and scan multiplier cancel. All three neural posterior means exceeded local, and exceeded the absolute threshold (.25 + cm)/1.25 at the default price. Latency changed availability, never the relative ranking of two available choices. The previous gain arose from parallel dispatch and deferred reuse.

evaluation/stress.cjs fits five grouped folds with real archived base 2B, adapted 2B and adapted 4B predictions on the same 600 development cases. Coarse reliability conditions on source, repair/completion and short vs longer cue. Conditional reliability adds prefix length up to three and agreement/disagreement/solo availability as an ambiguity proxy. Shrink each finer cell toward its coarse estimate with ten pseudo-observations. Fit on initial states only. Later compatible edits are evaluated, never used to fit. True future words are available only to the simulated writer and offline scoring. The probability score is p(2 − selection cost) − .25(1 − p) − inspection cost. Selective additionally allows abstention on both sources. The stress test holds candidate generation fixed. It does not model the UI's alternate local timing tables when changing inspection costs.

| 500 ms/action, .25 inspection | Local | Priority | Coarse | Conditional | Selective | Repair launches only |
|---|---:|---:|---:|---:|---:|---:|
| Base 2B | 2277.5 | 2247.25 | 2252.25 | 2252.25 | 2323.25 | 2256.5 |
| Adapted 2B | 2277.5 | 2190 | 2190 | 2190 | 2433 | 2240 |
| Adapted 4B | 2277.5 | 2224.5 | 2224.5 | 2224.5 | 2467.5 | 2252.25 |

The two ranking rules never beat priority across 18 model/scenario combinations. The adapted 2B priority costs were 2136.5 at half latency, 2248.5 at twice latency, 1993.2 at .05 inspection and 2562.5 at 2500 ms/action with 1250 ms scan steps and selection cost 2. At inspection cost 1 the selective policy reverted to literal (2889 vs priority 2928). Simply turning suggestions off achieved the same result. Full abstention in the scan stress case was harmful because a single-action horizon undervalues long words. A 400-launch repair-only budget saved one third of dispatches but sacrificed 50 action equivalents vs 600 launches. Consider it only if a launch costs more than .25 action equivalents. These are first-launch counterfactuals with ideal rejection. No human, energy or actual switch-path benefit follows. A future calibration study needs genuine device or user strata with changing source order and sufficient samples per cell.

## Intel Arc experiments

Device and launch flags follow the previous 2B GGUF deployment. Each run rechecks model, chat template and executable against windows-vulkan.json and requires 25/25 offload on Vulkan0. One warmed process per mode, one slot, 4 threads, greedy seed 11, alternating arm order across groups. The Windows files include per-request text, processed and generated tokens, cache counts, elapsed HTTP time, process CPU seconds and peak working set. Timings include template calls for native continuation modes. Use conventional even-sample medians here and the newer engineering audit for earlier medians. The pilot uses the first eight synthetic dialogues, two repairs each. The extension uses the remaining 16 exposed synthetic dialogues. Neither is a fresh independent benchmark.

| Pilot arm | Median ms | Legal /16 | Exact /16 | Token work | Direct effort | Scan proxy |
|---|---:|---:|---:|---:|---:|---:|
| Literal | — | — | — | 0 | 112 | 112 |
| Local | — | — | — | 0 | 119.5 | 119.5 |
| Full | 511.5 | 10 | 6 | 1738 | 113.25 | 110.75 |
| Full without cache | 533 | 10 | 6 | 1738 | 113.25 | 110.75 |
| N-gram speculation | 577.5 | 10 | 6 | 1735 | 114.5 | 110.75 |
| Prompt for a word | 330 | 10 | 1 | 1421 | 119.5 | 119.5 |
| Word grammar | 354.5 | 16 | 1 | 1421 | 119.5 | 119.5 |
| Full prompt with appended format instruction | 529.5 | 0 | 0 | 2014 | 119.5 | 119.5 |
| Prefill to next locked suffix | 387 | 7 | 4 | 1699 | 113.25 | 110.75 |
| Three-token boundary check | 375.5 | 8 | 4 | 1705 | 113.25 | 110.75 |
| First-token rank | 320.5 | 12 | 5 | 1674 | 108.75 | 105 |
| Contrastive rank | 634.5 | 12 | 5 | 3138 | 110 | 105 |

Token work sums processed prompt and generated tokens. It excludes speculative verification overhead and cannot be interpreted as energy. Host peak working set varied from about 2.39 to 2.55 GB across these runs. CPU seconds are per process including startup and warmup. The 32-case extension process ran both full and rank arms (14.19 CPU seconds). The 48-case boundary check used 9.39 CPU seconds. No dedicated GPU memory or power measurement. Effort follows ARBITRATION.md with repeated .25 inspection, 500 ms direct and 2500 ms scan proxy with 1250 ms step. The device scan proxy uses one selection unit, unlike the separate stress test. Both omit true scan navigation, mistaken acceptance and recovery. Exact is complete reference agreement. Eligible exact additionally demands literal prefix case and two characters of remaining work. A lowercase hint for a capitalized name can pass full reply validation but fail the UI gate.

| Extension | Median ms | Exact /32 | Eligible exact | Direct | Scan proxy |
|---|---:|---:|---:|---:|---:|
| Literal or local | — | — | — | 206 | 206 |
| Full | 580 | 18 | 15 | 172 | 152 |
| Three-token boundary check | 367.5 | 16 | 15 | 169.5 | 152 |
| First-token rank | 312 | 18 | 17 | 168.25 | 148.25 |
| Rank restricted to training words | 312 | 9 | 8 | 198.5 | 189.75 |

The extension ranking gain over full was 2.18% [0, 5.87] in simulated direct effort, and the boundary check gained 1.45% [0, 4.92]. Intervals use 3000 paired group resamples, seed 106. Small samples, one timing per request and selection on exposed fixtures preclude a superiority claim.

### Failure diagnosis and next experiment

* Legal formatting alone is insufficient. The compact JSON prompt often copied short words from elsewhere in the draft. Adding an English instruction after the trained full-reply cue still elicited sentences. The existing model was supervised on full repairs and on word completion from left context. A replacement has additional right-context and rejection constraints. The results support a format and objective mismatch hypothesis. They cannot isolate the training cause without matched training.
* Keep the familiar prompt and prefill the assistant up to the changed word. A continuation grammar restricted to letters can fuse adjacent words when the model wants to continue the sentence. Permitting a boundary recovered 4/16, dropping to 2/16 when dialogue was removed. Prefilling a partial lexical prefix yielded 0/16. Splitting a normally merged token and changing the conditional next-token problem are confounded. The stop-on-suffix probe uses only the next visible locked text. The unconstrained first-word extraction is an offline diagnostic. Never pass arbitrary suffixes into the editor.
* The three-token variant requires an observed boundary, EOS or stop sequence, then deterministically reconstructs the original separators and locked words. Reject a length-truncated fragment. First-token ranking filters the top 12 next-token log probabilities through the strict replacement validator and chooses the highest legal candidate. A lexical-looking subword can still pass. The train-only vocabulary filter excluded valid rare words. Contrast subtracts half the no-dialogue log probability with a floor at the last returned alternative. It doubled inference work without improving exactness. For further research, verify a boundary for the top alternative before display, abstaining on partial words. Do not expose raw truncated tokens to users.
* Across changing marked and prefix requests the server reported zero cached prompt tokens. The time difference with caching disabled is not evidence of reuse. Immediately repeating the identical prompt reused 1542 tokens over 16 second calls and reduced median latency to 361.5 ms. The priming call is excluded from that upper-bound comparison. Duplicate launch suppression is preferable. Keep a warm server without adding disk KV or cross-user prompt persistence. A dedicated per-writer server should be restarted on user change.
* N-gram speculation accepted 25 of 84 draft tokens and was slower. The existing count predictor remains the useful independent speculative path. In eight paired single-slot trials replacing the marked request after 100 ms, second-request median was 1038.5 ms with abort and 1026 ms without, both 3/8 exact. The direct transport trial bypassed the broker and overlapped with other host work. The reader maps aborted obsolete requests to timeout. Cancellation prevents stale delivery and propagates disconnects. It does not guarantee GPU preemption.

Research context includes [Sun et al. on exploiting copied text in correction](https://aclanthology.org/2021.acl-long.462/), [Grammar-Aligned Decoding on the effects of token masking](https://arxiv.org/abs/2405.21047) and the [llama.cpp server interfaces](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md). Our single-slot probes differ from the published algorithms. The local logs establish behavior for this binary.

## Matched curriculum

training/paired-format.cjs verifies original source hashes and per-row lineage. Keep one marked or prefix repair, reproduce the actual full inference prompt, require byte-exact reconstruction and at least two characters beyond the visible prefix. Exclusions were 6328 other rows, 2628 failing strict round trip and 837 without sufficient work. This selects easier-to-validate, case-compatible edits and cannot estimate all-user coverage. SHA-256 group partition yields 658 train groups (1355 marked, 1061 prefix) and 74 validation groups (144 marked, 107 prefix). No validation group crosses into these new training arms. Existing adapters may have seen this material. Use the same clean base for all arms.

The separate dataset ZIP contains train-word, train-reply and train-mixed JSONL files at 2416 rows each. Same source order, dialogue, draft, rejected word and cue. Only output instruction, end label and target format vary. Mixed alternates formats within each task, one view per source. Use inference/replacement.cjs supervised(r,mode) to render the matching prompt. Validation includes both formats for all 251 held-out rows. Lineage files are for auditing only. All data are offline derivatives, outside the locked provider experiment.

Proposed comparison after separate authorization: same pinned Qwen3.5-2B base, tokenizer and template, rank-16 LoRA, alpha 32, dropout .05, learning rate 1e-4, effective batch 16, two epochs and identical sample order, seeds 11, 29 and 47 if available. These are proposed local settings, not claimed platform capabilities. Average assistant-token negative log likelihood within each example before averaging examples so verbose targets do not dominate. Track token counts and steps. Compare mixed vs each specialist on both formats with deterministic decoding and the same validator, including both raw exact and reconstructed eligible exact. Also compare against the untrained base. Freeze settings before evaluating. Check retention on existing exposed non-repair tasks. A mixed model is a hypothesis until trained. Require no invalid acceptance, at most two percentage points of loss in each format vs its specialist and positive paired effort improvement vs full on the deployment trace before promotion. If intervals are too wide, acquire new consented development interactions. No training authorized or run.

## Engineering verification

A stale display scan group survived Write another until a tick. A tick can scroll the stop control between press and release, losing the click. The historical event had no pointer trace, so its exact cause is uncertain. Reset the scanner when returning to writing. A trusted primary pointer down now stops immediately, consuming its matching click. Start still requires a click. Keyboard and switch confirmation remain separate. Fake DOM tests cover lost click, duplicate activation, F8 identity and blur. Six consecutive browser cycles at 750 ms passed with the synthetic text Offline scan check. The browser run used the in-app automation interface. ui/scan-regression.cjs provides the equivalent reusable Playwright sequence on an empty test page. Physical hardware and screen reader behavior remain unverified.

The broker now propagates premature client close through AbortSignal.any with the existing deadline. Its loopback regression verifies upstream close before response. No change to explicit review, token/origin protections or one-flight broker limits. An already-busy server can still reject new requests.

## Reproduce from second_pass/ownwords/v2

Use Node 24 and Python 3.12. Original archive names and hardware setup are in ARBITRATION.md. The two development evidence archives, binaries, template and GGUF are deliberately external. Existing evidence is never overwritten by hardware runs. Port 18785 must be free. Run each mode sequentially on Windows using the b13171 Vulkan distribution.

    node training/paired-format.cjs --check
    node training/paired-format.cjs ../../../.local/ow2/new-format
    python -B evaluation/replay-arbitration.py "$HOME/Downloads"
    python -B evaluation/replay-arbitration.py "$HOME/Downloads" --stress
    node evaluation/arc-summary.cjs
    node evaluation/arc-summary.cjs --extension
    foreach ($mode in 'normal','spec','boundary','lookup','extension','verify','cancel') {
      node evaluation/arc-study.cjs ../../../.local/ow2 "arc-new-$mode.json" $mode
      if ($LASTEXITCODE) { throw $mode }
    }
    node evaluation/arc-summary.cjs --prefix=arc-new-
    node evaluation/arc-summary.cjs --prefix=arc-new- --extension
    Get-ChildItem -Recurse -Filter *.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }

arc-summary reads recorded evaluation/arc-*.json by default. stress-results arrays contain cost, calls, exact selections, inspections and deviations from priority in that order. Raw probability lists and reply text in hardware logs come only from synthetic inputs. Do not reuse this logging configuration for personal drafts.
