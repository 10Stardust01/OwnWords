# Boundary-verified ranking on Intel Arc

The median advantage over full generation survived verification. Strict ranking recovered all 18 eligible full-reply successes plus two more in 48 exposed synthetic repairs. It lost one eligible case vs unchecked ranking and its p95 exceeded both comparators. Keep production unchanged.

| 24 synthetic conversations | Exact | Eligible exact | Median ms | p95 ms | Direct cost | Scan proxy |
|---|---:|---:|---:|---:|---:|---:|
| Full reply | 24 | 18 | 552 | 650 | 282.75 | 262.75 |
| Unchecked rank | 23 | 21 | 311.5 | 367 | 277 | 253.25 |
| Strict rank | 22 | 20 | 430.5 | 829 | 279.5 | 260.25 |

Six strict calls retried. Paired 95% group bootstrap intervals vs full were [0, 10.417] percentage points for eligible recovery, [−108.625, −21.208] ms for mean latency and [0, 3.693]% for simulated direct savings. Against unchecked ranking the eligible interval was [−6.25, 0] points. These small development samples cannot establish general noninferiority, faster human communication or a dependable effort advantage. See [metrics and assumptions](FORMAT_PROTOCOL.md).

All 12 capitalized reference words in the original cues had lowercase hints. Five full replies were exact yet all 12 targets were ineligible under the case-sensitive UI rule. In 12 additional paired sensitivity cases, take the initial case from the visible rejected word if different only by case and retain the rest of the cue. Full and strict recovered five eligible cases each, unchecked four. Never silently change a writer's explicit hint. Do not pool these cases with the originals.

Rare means at most five normalized occurrences in existing train.jsonl completions, including repeated source views. Of 32 rare synthetic cases, eligible recoveries were 9 full, 11 unchecked, 11 strict. Only four original targets had multiple tokens. No arm recovered an eligible match there. Proper prefixes of the reference occurred 2, 4 and 3 times respectively across the original 48 cases. Some shorter responses are real but incorrect words. Verification proves a boundary, not intent.

| 28 train-exposed multi-token diagnostics | Eligible exact | Proper target prefixes | Median ms | p95 ms | Direct | Scan |
|---|---:|---:|---:|---:|---:|---:|
| Full reply | 15 | 0 | 678.5 | 939 | 73 | 79.25 |
| Unchecked rank | 0 | 15 | 370.5 | 445 | 79.25 | 98 |
| Strict rank | 16 | 0 | 476.5 | 635 | 71.75 | 81.75 |

The initial plan for 32 groups stopped before scored inference because only 28 qualified. Use the first qualifying row per conversation in deterministic paired-format training order, all 28 groups. Selection uses reference token count including the preceding space when present, never model correctness. These training-exposed diagnostics isolate a structural weakness of one-token ranking. They cannot measure generalization. Strict ranking helped direct effort here but worsened the scan proxy vs full.

## Algorithm

Use the existing 2B Q4_K_M, Vulkan0, 25/25 layers, one warmed slot, no prompt cache. Verify template, executable and model against the Windows receipt. Run each arm once per case in rotating order. Timings include loopback HTTP, template calls and retries, excluding editor rendering. These are existing-adapter results, separate from the planned three training arms.

1. Full generates a reply. Native probes prefill the same assistant prompt through the locked left context, leaving ordinary boundary space for generation. Request the top 12 first-position probabilities.
2. Unchecked ranking treats a single legal-looking token as a word. This diagnostic can accept fragments.
3. Strict ranking accepts a first piece consistent with the required space and the exact typed prefix in either direction. Continue for four tokens. If the selected piece disagrees with the greedy continuation or a bare fragment exhausts the cap, allow one further request from that piece for up to eight tokens. Require the selected characters plus a witnessed lexical delimiter or EOS. A bare length stop cannot certify completion. This is a bounded English-template probe, not beam search or a general Unicode segmenter.
4. Restore original separators and locked words and reject wrong prefix case, rejected words and extra edits. Eligible exact additionally requires two untyped characters and a 3 s deadline. Only the offline scorer sees the reference during scoring.

## Reproduction

From second_pass/ownwords/v2 on Node 24, generate format1 once if absent. The first three commands need no model. Compare JSON structurally against boundary-results.json and multi-results.json. New measurements require the b13171 Vulkan distribution and model layout described in [the inference handover](../ADAPTIVE_INFERENCE.md). Use unused output names and port 18785. Run sequentially.

    node training/paired-format.cjs ../../../.local/ow2/format1
    node evaluation/boundary-report.cjs evaluation/arc-strict.json
    node evaluation/boundary-report.cjs evaluation/arc-multi.json ../../../.local/ow2/format1
    node evaluation/arc-study.cjs ../../../.local/ow2 strict-new.json strict
    node evaluation/arc-study.cjs ../../../.local/ow2 multi-new.json multi

Inputs are synthetic development fixtures and the existing training split. No prospective evaluation or paid operations.
