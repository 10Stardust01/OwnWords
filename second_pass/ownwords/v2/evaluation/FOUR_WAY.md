# OwnWords • four-checkpoint decision record

17 December 2026. Engineering ledger ff0a1c6 is reconciled here. The three 2,416-row matched-format runs are already launched. Do not relaunch. The run IDs, dataset assignments and SHA-256 digests come directly from the [ledger](../../adaption/ledger.json) and are checked against [the manifest](../training/paired-format-manifest.json). Provider batch size was 8, not the originally proposed 16. Rank 16, alpha 32 and two epochs were requested across the three runs. Effective accumulation, seeds, exact provider revision, internal split, ordering and per-example normalization were not independently controlled. The separate rank-64 incumbent was trained on a larger multitask curriculum.

## What can fairly decide the winner?

**The 251 format validation rows cannot rank challengers against the incumbent.** The original training file with SHA-256 d0bd8116408da76f33b96b4ecb45089922bb967fb118f9ac903a9abc5adb177f has 236 exact prompt collisions and 251 whole-target collisions. None of the three incoming training files contains a validation prompt or complete reply. The original model's 228/251 exact matches are exposed diagnostics. The count reader may also know those dialogues. Use that split only to compare the three new formats. The scorer suppresses comparisons against the incumbent there. See [incumbent results](incumbent-results.json).

For the incumbent comparison, use the separate Taskmaster-1 development replay. Sort the 200 previously exposed groups by SHA-256 of group ID. Alternate prefix and marked tasks, one case per group, before seeing the new outputs. Exclude normalized prompt matches in either format and normalized whole-answer matches against all four source files. All 200 groups passed. This does not detect paraphrases or pretraining exposure. Never call these unseen confirmation cases. The 48 synthetic repairs and 24 each initials and completions remain separate capability checks.

**Selection order.** Compare reply mode for the incumbent, full-reply and mixed checkpoints, and word mode for the replacement specialist. Also report mixed word mode as a distinct predeclared alternative. Publish all cross-format failures internally. Do not choose a different format for each case using the target. Prefer fewer eligible errors and better eligible exact recovery, then lower interaction cost and p95. Require the two-point eligible recovery noninferiority gate from the earlier protocol, a positive lower paired effort bound and unchanged safety checks before replacement. Review each lost completion or initial success, including completion latency above 350 ms. If a repair specialist regresses elsewhere, keep it experimental or evaluate it as an explicitly measured repair-only route. No claim that two concurrent checkpoints fit one device. Keep RC1 if evidence is inconclusive.

Scores cover exact reference, eligibility, wrong eligible proposals, failures, repeated inspection, direct costs at 250/500/1000 ms per literal action and a single-switch proxy. [Definitions](FORMAT_PROTOCOL.md) and [scoring implementation](repair-metrics.cjs). Intervals resample conversation groups 3,000 times. Only the simulated writer sees the reference. The simulation assumes perfect rejection, ignores fatigue and does not measure people. The new manual spelling action is not credited in historical replay. Secondary alternateDiagnostic attempts the other parser only on invalid output with multiple words in the draft, preserving every lock, separator, rejection and prefix. It was added after observing format errors. No alternate parsing is enabled in production.

## Local reproduction

### Completed incumbent run

The original Zstandard archive and its adapter bytes match the archived run and source conversion digests. The template is byte-identical to RC1. All 192 tensors have the expected rank-64 projection shapes and all 43,646,976 parameters are finite. Text configuration matches the pinned public reference apart from use_cache. Tokenizer differences include seven additional audio-specific tokens on the provider side. All 248,070 shared token IDs and 247,587 merge rules agree. The provider config identifies togethercomputer/Qwen3.5-2B without a revision. This verifies the chain of checksums through the conversion receipt and deployed GGUF, without a second conversion from upstream weights. [Checkpoint evidence](../release/original-2b.json).

Measured on the existing Q4_K_M GGUF, Intel Arc Vulkan, b13171, warmed single slot, greedy decoding, cache disabled. Raw logs are kept locally. These are separate from the earlier full-precision comparison and are not a matched base evaluation.

| Taskmaster-1 full replies | Exact | Eligible exact | Median | p95 |
|---|---:|---:|---:|---:|
| Marked | 54/100 | 47/100 | 622 ms | 988 ms |
| Prefix | 71/100 | 58/100 | 635 ms | 1018 ms |
| Combined | 125/200 | 105/200 | 631.5 ms | 1018 ms |

There were 30 wrong but structurally eligible suggestions. Of 135 eligible proposals, 105 matched exactly. Never auto-accept. Default simulated cost was 862.25 vs 896.75 local and 1101 literal. The reduction over local was 3.847% [1.813, 6.186] conditional on recorded timings and ideal acceptance. The scan proxy was 815. Interactive fallback behavior and actual user response time are not measured by this replay. Word mode produced zero strictly valid answers on these cases. A post-hoc alternate full parser found 106 eligible exact replies among 138 additional eligible outputs. That is strong evidence of output-format mismatch, not evidence of a successful word-only model. [Screened results](incumbent-screened.json).

On the synthetic retention probes the incumbent recovered 2/24 initials and 5/24 completions. Three completions were eligible and on time at 350 ms. Full repair recovered 24/48 with 18 eligible. Two synthetic word outputs timed out. Keep the task-level breakdown and check whether candidate improvements extend beyond memorized wording. Logs SHA-256 are 7a924e63f7aa006c6fc34598e46d8771a5d50e4c8047f9c80ac13ffbcd995657 (development) and add52df818a0fa7a9b34198f90ec98f8134fface60937da1386056b40aaade273 (screened).

The separate development writer now allows an explicit **Use my spelling** action for a single marked word after editing its hint. It preserves all surrounding text and bans, rejects stale state and invalidates pending predictions. A browser check used the on-screen keys to replace Karen with Kavita, preserved a double space and punctuation, canceled review and restored the exact original draft with Undo. When an explicit neural check fails or abstains the editor can release the local fallback immediately instead of waiting out the entire request deadline. No change to the frozen RC1 builds.

### Commands

Use Node 24 and Python 3.12 with NumPy and a Zstandard-capable tar (tested Windows bsdtar). Commands run from second_pass/ownwords/v2. Use fresh output paths. RC1, the old reports and prospective data stay untouched. Existing private outputs are in the project .local/ow2 directory. Do not commit or publish those files.

    $D = '../../../.local/ow2'
    node training/paired-format.cjs --check
    node evaluation/four-way.test.cjs "$D/format1"
    python -B release/checkpoint.py incumbent "$HOME/Downloads/OwnWords-original-2B.tgz" "$D/upstream" ../../../../OwnWords-RC1/HuggingFace "$D/check-incumbent.json"

If needed, regenerate the format directory with node training/paired-format.cjs DEST. For each new archive use the word, reply or mixed label instead of incumbent. Match the downloaded file to the recorded provider run externally. A label does not attest the run. Unknown base, module layout or template requires investigation before comparison. The original .tgz is actually a Zstandard tar. No executable archive contents are loaded during verification.

Extract only ownwords-external-fixture.json from the previous ownwords-external-evidence.zip (archive SHA-256 69e13687515e688b0f0c6cd40df8967a26e8567d180eb0baa62c993fe100e2e6) to taskmaster1-dev.json without altering bytes. The screen checks the member and source file hashes. The collector also checks the resulting case-file digest.

    node evaluation/screen-dev.cjs "$D/format1" "$HOME/Documents/OwnWords-SFT-upload/train.jsonl" "$D/taskmaster1-dev.json" "$D/screened.json"
    node evaluation/four-way.cjs "$D/format1" "$D/four-jobs.json" plan
    node evaluation/four-way.cjs "$D/screened.json" "$D/tm1-plan.json" plan

The plans contain only prompts, keys, hashes and protocol metadata. The first has 646 requests and the second 400. The same job ordering applies to each checkpoint. Do not train on them.

### Quantized deployment route

Launch one artifact at a time via [the release launcher](../release/VERIFICATION.md) with identical template, quantization, device, context, cache and warmup. Use separate model folders. Record the conversion mapping from archive to GGUF. The standard launcher binding is checked by digest. Stop between models. These examples assume the correct model is already loaded.

    node evaluation/four-way.cjs "$D/format1" "$D/incumbent-dev.jsonl" incumbent ../../../../OwnWords-RC1/HuggingFace/OwnWords-2B-Q4_K_M.gguf
    node evaluation/four-way.cjs "$D/screened.json" "$D/incumbent-screened.jsonl" incumbent ../../../../OwnWords-RC1/HuggingFace/OwnWords-2B-Q4_K_M.gguf

Replace the arm, log names and selected model file for each challenger. Do not pass .partial files as complete runs. The incumbent's first run preceded the added launcher binding check and used the original launcher and verified weights. Raw logs are private.

### Original adapters on an offline BF16 CUDA host

The optional collector uses Torch, Transformers with Qwen3.5 support, PEFT and Accelerate. Provide a trusted local Qwen/Qwen3.5-2B snapshot named by the recorded revision, including all original weights and tokenizer assets. Use identical installed revisions for all four. No remote code, downloads or training. Run once per model and plan.

    python -B evaluation/adapter-eval.py PLAN ARCHIVE CHECKPOINT_REPORT LOCAL_SNAPSHOT OUTPUT.jsonl --preflight

Remove --preflight only on the intended inference host. Preflight was exercised with original archive bytes and public configuration only. CUDA weight loading and generation were not exercised here. Check PEFT warnings and actual base hashes before interpreting results. The GPU collector times generation including encoding and marks over-budget results as timeouts after generation. Do not compare those timings to a quantized Windows server. Score each runtime separately, including a new incumbent log on CUDA.

### Score

    node evaluation/compare-four.cjs "$D/format1" dev-results.json incumbent-dev.jsonl word-dev.jsonl reply-dev.jsonl mixed-dev.jsonl
    node evaluation/compare-four.cjs "$D/screened.json" external-results.json incumbent-screened.jsonl word-screened.jsonl reply-screened.jsonl mixed-screened.jsonl

Use --partial immediately after the output path for explicitly incomplete reports including the incumbent. Otherwise four distinct arms and digests are mandatory. The scorer checks protocol, runtime family, expected training hash for each challenger, run ID, order, prompt hashes and complete denominators. Host identity and conversion provenance still need operator confirmation. No training, hub or provider operations are performed.
