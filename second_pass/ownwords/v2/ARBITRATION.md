# OwnWords | Parallel prediction handover

16 December 2026 · research/ownwords-arbitration · based on engineering/reproducibility da52eaae3dbc42de0dcde2d842fedf4cae2ca050

## Decision

Ship the **optional** parallel reader for evaluation with full-reply repair. Keep local-only as the startup default. Prefer a warmed Arc backend on this machine. A fast count predictor should establish a fallback without monopolizing later edits. Protect a displayed choice for its entire revision. Rank eligible proposals again when the writer deliberately extends the same prefix. This is an interaction improvement with a modest exploratory gain. It does not establish faster human communication or clinical effectiveness.

I reviewed b8d88208d7cb7e8811cf31e21654a2fc3cbb9b69 and 088d4f3cc52b4ce73d2f6bf9f3180fe600c14b9e. Keep the prior UI and deployment receipts unchanged. The historical UI audit estimated +0.076% beyond local, +0.141% with parallel local priority and +2.543% with optimistic neural priority. Its exact replay source was unavailable in the checkout. This independent implementation has different accounting and different totals. Do not subtract these percentages from our estimates. No Taskmaster-2 examples were used. No new training or Adaption calls.

## Execution path and invariants

1. ui/editor.cjs starts a loopback request immediately for eligible opt-in edits. It schedules local work separately, even when neural is busy. ui/build.cjs serves the same static bundle as a dedicated count worker. File mode or worker initialization failure uses the synchronous local fallback. No model fetch from file mode. No wait on inference for literal writing, review or confirmation. Worker responses are keyed to the latest request and revision. The broker limits concurrency to one. The client coalesces intervening edits into a newest-state retry when needed. Cancellation may leave the backend busy and a new request can receive 429. Fall back locally without retry storms.
2. core/controller.cjs holds one original neural request, response, artifact and start time. stageBackground verifies identity, schema, elapsed time, legality and duplicates. Only a trusted single ASCII alphanumeric append in the same word or sole repair hint retains the lease. pending rechecks exact prefix, two or more characters outstanding, bans, locks and punctuation against current state. Expiry is 3000 ms from launch. takePending mints a fresh current-revision ticket only when no offer is visible. Review, profile, context, new message, other edits, model changes or invalidation cancel the lease. No saved phrases enter neural requests. The UI disables neural use while session memory is populated. Initials and multi-slot repairs stay local.
3. ui/window.cjs schedules a single publication at 120 ms for direct input or clamp(0.7 × scan step, 300, 1100) ms for scanning, subtracting elapsed local work. A slow worker can delay publication beyond this target. A late neural response can fill an empty unlocked direct frame. A scan frame admits no late insertion. No swapping during hover, focus, held pointer, switch press or scan targeting the suggestion area. An already published frame is immutable even without detectable focus. A blocked frame may skip a suggestion. No replay on release. ui/switch-scan.cjs checks both element identity and state across F8 down/up. On-screen keys in single-slot repair now edit the hint. Backspace edits its tail. Return to full text to edit the draft.
4. Accepting inserts draft text only. The writer reviews the exact message and separately confirms via a fresh trusted gesture. Show is local display only. Dwell and inference never confirm. Review remains valid across a blur but the pending press is canceled. History and explicit session phrase storage are distinct. Write another clears context and history. The model endpoint must be trusted loopback. Broker checks origin, token, host, payload, response and configured digest. File hashing and alias checks do not remotely attest which model a separately launched server actually loaded. Keep runtime logs disabled when handling private text.
5. inference/replacement.cjs is experimental. With --replacement-only the single unlocked slot is requested as a single lexical word. Only terminal CR/LF may be stripped. Reject incorrect case at the prefix, internal whitespace, markup, punctuation outside a lexical contraction, banned words, malformed output, tool calls, reasoning content and truncation. Reassemble from original separators and locked words and run the shared validator. The full-reply branch remains default. Existing local repair uses normalized prefix matching and can differ in case. Such a candidate cannot veto a valid higher-value exact-case neural answer. Review remains necessary even for valid output.

## Decision rule

For a legal candidate with at least two untyped characters, accepting costs one action. At a refresh the counterfactual is usually one more literal action followed by a new chance to accept. Use one unit of recoverable work now. Let p be the source and task conditional exact rate and c the configured inspection price. Score

    U = p × [1 + h × min(3, remaining − 2)] − (1 − p) × 0.25 − c × m

m is 1 direct or 1.5 scanning. h is 0 by default. The extra miss penalty is a decision heuristic. It is not charged in the replay outcome. Compare against zero and an eligible local score. On ties retain local. If no positive neural advantage, preserve the existing local policy including its own abstention logic. No additional elapsed-time penalty is charged after overlapping typing. Actual elapsed time determines availability, remaining prefix and expiry. No probability estimate uses the current target at inference. Complexity per comparison is linear in draft, constraints and candidate lengths, with constant candidate count and one deferred response.

core/quality.cjs stores Beta(1,1) posterior means (correct + 1)/(eligible + 2) from the initial state of the exposed 2B replay. Local / neural values are 0.397 / 0.740 marked, 0.565 / 0.864 prefix, 0.638 / 0.726 completion. Evaluation excludes each case's SHA-256 group fold from the fit. Runtime uses the whole development fit. These coarse priors do not measure individual confidence. Later prefixes, GGUF quantization and different devices may shift them. At balanced prices the rule tied priority throughout this replay. There is **no independent evidence of benefit from calibration over priority**. Greater length rewards h=.15 and 1 increased default costs to 2194.75 and 2198.5. The main supported mechanism is making answers available at later boundaries.

## Development replay

Run from second_pass/ownwords/v2 using Python 3.12 and Node 24.19. Supply the directory containing ownwords-external-evidence.zip and ownwords-2b-evidence.zip. The script checks pinned SHA-256 values, prompts and references. These evidence archives are not redistributed.

    python -B evaluation/replay-arbitration.py "$HOME/Downloads"

Default invocation verifies evaluation/arbitration-results.json and core/quality.cjs. Use --save only to regenerate them. Grouped 5-fold development replay, 200 groups, 600 eligible tasks including marked, prefix and completion. Simulate one recorded neural launch per case at most. Existing waits 120 ms and launches only on initial local abstention. Parallel first gives local precedence without retaining a losing neural answer. Priority and proposed permit revalidation. No predictions for later neural relaunches are invented. Actual client can retry. Local re-evaluates on each literal append. For a prefix incompatible with the exact reference, charge erasure and reentry after the first failed opportunity. Each repair starts with one mark. The simulator charges one action per typed character or accepted word and 0.25 per visible inspection. Only exact offers are accepted. Writer simulation alone sees target suffixes. Literal is the remaining work from the same cue, not the cost of writing an entire message. No wait penalty for concurrent inference. No charge for wrong acceptance, undo, actual scanning paths, setup, review or reading the full sentence. Repeated inspection is the default. All metrics are proxies.

| Policy at 500 ms/action | Cost | Actions | Views | Exact selections | Initial launches |
|---|---:|---:|---:|---:|---:|
| Literal | 2889 | 2889 | 0 | 0 | 0 |
| Local | 2277.50 | 2034 | 974 | 401 | 0 |
| Existing hybrid | 2278 | 2034 | 976 | 401 | 64 |
| Parallel first | 2246.75 | 1996 | 1003 | 417 | 600 |
| Priority | 2190 | 1944 | 984 | 438 | 600 |
| Proposed | 2190 | 1944 | 984 | 438 | 600 |

Savings vs local 3.84% [2.15, 5.86], vs existing 3.86% [2.17, 5.87]. Intervals are percentiles of 3000 paired group resamples with seed 106, conditional on the fitted development predictions. Selection bias remains. Distinct inspections give 3.71% vs local. With repeated inspections, savings vs local at 250 and 1000 ms/action were 1.37% and 5.70%. A loose scanning proxy at 2500 ms/action and 1250 ms/step gave 7.11%. Actual scan paths could reverse this. Extra compute is material. At 500 ms the incremental saving over existing is only 88 / 536 = 0.164 action equivalents per additional launch. Energy, contention and accidental acceptance can erase it.

## Windows hardware experiment

Read evaluation/windows-cpu.json and windows-vulkan.json for flags, recorded outputs, checksums, timings and device logs. Intel Core Ultra 7 155H, four threads, context 2048, one slot, llama.cpp b13171. Intel Arc Vulkan0 confirmed 25/25 layers offloaded. The CPU run used -ngl 0. Both used the same GGUF and template, temperature zero, seed 11, 96 token cap, reasoning disabled. The official Vulkan distribution llama-b13171-bin-win-vulkan-x64.zip had SHA-256 71436f810fce3195ce5f90603184cc14da31f5401c60d1624ef8c723ff74a0cd. Model and template hashes match evaluation/2b-deployment-smoke-audit.json. Both runtime distributions have the same server executable digest. Backend libraries and offload logs distinguish them.

| Metric in ms | CPU | Arc |
|---|---:|---:|
| Process launch to health | 3684 | 6527 |
| First completion after health | 1345 | 6365 |
| Warm completion p50 / p95 | 1142 / 1314 | 323 / 390 |
| Warm full repair p50 / p95 | 1858 / 2193 | 530 / 635 |
| Warm replacement p50 / p95 | 1302 / 1531 | 333 / 382 |

One fresh process per backend, default warmup, uncontrolled OS and shader caches. This is process cold start, not a cache-flushed experiment. Timings include local HTTP and generation, exclude browser rendering. Nearest rank p95 equals maximum at these sample sizes. The first eight synthetic groups give eight warm completions and sixteen repairs per variant, alternating order by group. A cold probe repeats the last completion. CPU 0/8 and Arc 6/8 warm completions met 350 ms. Neither met 120 ms. Both got 1/8 completions exact. Full repair achieved 6/16 exact on each backend vs 1/16 replacement-only. Full legal counts 11 CPU and 10 Arc, replacement 10 each. The faster prompt lost too much accuracy in this small test. Do not enable by default.

Run from the repository root, one process at a time, with port 18783 free and a new output name. Both files must be in .local/ow2. Store the two b13171 distributions separately.

    node second_pass/ownwords/v2/evaluation/device.cjs .local/llama/llama-server.exe .local/ow2 0 cpu-new.json
    node second_pass/ownwords/v2/evaluation/device.cjs .local/ow2/vulkan/llama-server.exe .local/ow2 99 arc-new.json

From v2 run these to replay the measured full outputs with the development priors.

    node evaluation/arbitration.cjs evaluation/windows-cpu.json
    node evaluation/arbitration.cjs evaluation/windows-vulkan.json

The 24-case 500-0-1 scenario (ms per character, scan step, repeated inspections) costs 147 literal and 151 local. CPU existing and proposed both cost 151. Arc existing costs 151.5 and proposed 145.75. Arc at 250 ms costs 147.5, worse than literal. These small synthetic samples include lowercase repair cues for capitalized words. The exact-prefix gate can discard a linguistically good answer. Do not project archived 2B results onto this device.

## Integration and browser verification

From root in PowerShell build once, then use separate terminals for the last two commands. Keep both ports on loopback.

    node second_pass/ownwords/v2/ui/build.cjs .local/ow2/ui
    .local/ow2/vulkan/llama-server.exe -m .local/ow2/OwnWords-2B-Q4_K_M.gguf --chat-template-file .local/ow2/chat_template.jinja --host 127.0.0.1 --port 18783 --alias ownwords-2b -c 2048 -np 1 -t 4 -ngl 99 --device Vulkan0 --reasoning off --reasoning-budget 0 --no-webui --log-disable
    node second_pass/ownwords/v2/ui/broker.cjs .local/ow2/ui .local/ow2/OwnWords-2B-Q4_K_M.gguf ownwords-2b http://127.0.0.1:18783/v1/chat/completions 18784

Open http://127.0.0.1:18784/ and opt in. To reproduce the experimental repair prompt append --replacement-only to the broker command. Restart the broker on code changes and rebuild and reload the UI. Stop both with Ctrl+C. The offline build can be opened directly using editor.html.

Executed manually through the browser on the real local Arc model with synthetic data. Set context to “The receptionist asks whether the appointment can move to Friday.” and draft to “Please keep my Tuesday appointment.” Select Repair words then Keep 4. In direct mode the flawed local proposal “Please keep my the appointment.” stayed fixed. On the warm run the neural status returned to ready. Press on-screen h within the original 3 s lease. Hint became Th and a neural Thursday proposal appeared. With scan interval 2 s and scanning active the neural option won at the first boundary. Select it, then Review message. The review contained exactly “Please keep my Thursday appointment.” Only the separate Show this message gesture displayed it. Write another cleared draft and context. The same repair with the model stopped gave a local offer and continued writing. A rapid change to unrelated literal text cleared stale suggestions. F9 stopped scanning. A toggle click immediately after a display transition once left scanning active. A separate toggle test succeeded. Recheck focus and scroll timing on physical hardware. These were interactive checks, not a recorded automated browser suite or a human access study.

Run the regression suite from v2.

    Get-ChildItem -Recurse -Filter *.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }

All 12 scripts passed. ui/window.test.cjs uses a fake clock, controller, synthetic responses and mock switch DOM to test publication, stale callbacks, expiry, profile/context changes, duplicate delivery, busy selection, identity and fresh switch releases. inference/replacement.test.cjs checks reconstruction, banned history and malformed responses. CI now invokes both. A generic lock test does not replace physical pointer, gaze, keyboard or screen-reader testing.

## Next implementation gates

1. Freeze code, priors, device/runtime identity and timing assumptions before independent evaluation. Keep the prospective benchmark sealed through architecture selection. Require zero unauthorized displays, stale accepts, cross-context carryover or rejected word regressions. Test held keys, pointer cancellation, virtual cursor, IME and physical switch scanning during a long generation.
2. Measure input-to-paint, broker busy rates, launches, thermal load and actual selection paths over repeated warm and cold sessions. Record counts and latency only with consent. Do not log drafts. Gate a default-on change on a positive paired group interval against both local and existing and lower effort than literal for the actual access profile. Current CPU evidence fails that gate.
3. Compare a launch budget against unrestricted parallelism using real sequential traces. Estimate the probability of a compatible answer at the next boundary conditional on prefix length and device speed. Skip low-value work before dispatch. Refit quality only with independent development traces. Require a demonstrated gain over priority before adding learned arbitration complexity.
4. If training is separately authorized later, test explicit substitution supervision with hard negatives for rejected words, case, names and negation against matched full-reply training. The existing 332-prompt intervention and the provider win rates do not establish a superior curriculum. No model or dataset publication is included.
