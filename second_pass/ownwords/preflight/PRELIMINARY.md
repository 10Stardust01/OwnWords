# Local checkpoint and browser-reader preflight

**Decision.** The disclosed sample rewards a model that can replace the right word without echoing a rejected one. The portable count model is a credible baseline on repair. Require a measured improvement over this stronger alternative before promoting neural adaptation. The unconstrained Q4 configuration is too weak for a headline claim.

[Inputs](inputs.jsonl) · [Local model log](q4.jsonl) · [Browser model log](browser.jsonl) · [Scores by request](scores.json) · [Independent scorer](score.py) · [Validation tests](check_score.py)

The current replay uses browser engine `eb6c7abb`, which fixes ranking for saved phrases that differ only in capitalization or punctuation. The [original browser log](historical/38e6beaf/browser.jsonl) and [original scores](historical/38e6beaf/scores.json) preserve the run from engine `38e6beaf` byte for byte. All 288 predictions and stop statuses across the four browser configurations matched the originals. Only browser timings and provenance changed. The run reused the recorded Q4 outputs. These cases supplied no saved phrases, so they cannot verify the saved-phrase fix itself.

## Experiment

From [development inputs](../data/dev.inputs.jsonl), [run.py](run.py) hashes each target identifier with the fixed prefix dev13/, sorts the digests and takes the first eligible target in each of 24 distinct dialogues. Every target contributes an initials-only request, a marked repair and a two-letter repair, giving 72 requests. Each repair is a simulated editing task with correct words already visible. The answers are joined from the separate [development gold file](../data/dev.gold.jsonl) after inference. Do not treat three views as three independent dialogues or combine their scores into one performance claim.

The local [Qwen3.5 2B Q4_K_M quantization](https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/tree/f6d5376be1edb4d416d56da11e5397a961aca8ae) ran under llama.cpp on CPU with six threads, no tools, one independent user message per request, 2,048-token context, reasoning disabled, greedy decoding, seed 11 and 96 generated tokens maximum. Both simple copy/edit sanity checks passed and all 72 requests terminated normally. These checks do not prove task competence or parity with Adaption's original full-precision model.

[browser.cjs](browser.cjs) ran the exact [portable browser model](../model/README.md) in Node with matching cues and earlier turns where indicated. Its pre-parsed input and hard lexical constraints constitute an additional software advantage over prompt-only generation. Browser modes differ only by turning on recent dialogue with no saved personal phrases, and choosing likelihood versus expected spelling effort. Prior writer-specific history was unavailable. Each system returned at most one reply. The JavaScript predictor saw the original Turk training split, including turns later filtered from the new supervised-data artifact. Direct comparisons are system-level diagnostics, not estimates of the causal effect of training on that artifact.

## Results

Each cell gives initials / marked / prefix out of 24, in that order.

| System | Raw literal match | Normalized word match | Literal after restoring draft separators | Constraint-valid after restoration |
|---|---:|---:|---:|---:|
| Qwen Q4 greedy | 0 / 4 / 5 | 0 / 4 / 5 | 0 / 4 / 5 | 7 / 4 / 12 |
| Count model, no context, likelihood | 0 / 1 / 1 | 0 / 10 / 13 | 0 / 9 / 12 | 24 / 24 / 24 |
| Count model, no context, effort | 0 / 1 / 1 | 0 / 11 / 12 | 0 / 10 / 11 | 24 / 24 / 24 |
| Count model, recent dialogue, likelihood | 0 / 1 / 1 | 0 / 10 / 14 | 0 / 9 / 13 | 24 / 24 / 24 |
| Count model, recent dialogue, effort | 0 / 1 / 1 | 0 / 10 / 13 | 0 / 9 / 12 | 24 / 24 / 24 |

- Q4 repeated a rejected word on 15 marked requests, copied 13 entire marked drafts unchanged and produced the wrong number of words on 15 initials-only requests. With longer prefixes it still repeated a rejected word on five. Out of 29 intended replacements within the 24 prefix cases, its valid outputs recovered seven words. The contextual likelihood count model recovered 19.
- The count model returned lexical drafts, so 23 of 24 raw repairs in each arm failed the exact spacing and punctuation contract. Restoring separators from a visible draft is a deterministic editor operation, not a model gain. Do not publish the restored results as raw model accuracy. Preserve raw predictions and veto lock or prefix conflicts before presenting a repair.
- Context helped recover some words even though no complete initial target matched. For the contextual likelihood model, 82 of 183 unlocked words matched in valid initials-only outputs, versus 63 without dialogue context. This cannot establish cumulative personalization. The sample does not show an across-the-board advantage for effort ranking.
- Median Q4 latency in milliseconds was 1,554 / 2,061.5 / 2,033, with p95 2,054 / 2,858 / 3,279. The in-process contextual effort model recorded medians of approximately 3.81 / 0.51 / 0.35 ms under Node, with p95 7.57 / 1.52 / 1.30 ms. The original Node medians were 2.12 / 0.22 / 0.15 ms. Machine load was uncontrolled between runs. Timings exclude model startup and include different transport overheads. No browser paint times, gaze dwell or user data were measured. Q4 used 2,655 / 3,284 / 3,330 total tokens for the three tasks, excluding sanity probes.

### Reading the scores

Literal match means exact output including punctuation, case and whitespace. Normalized match compares lowercased words with internal apostrophes. The raw gate requires a normal stop, exact word count, case-insensitive prefixes, literal locks, no rejected token at that position and exact draft separators if supplied. After the lexical gate passes, the common controller can restore draft separators while retaining the model's returned words. No gold is used for rendering. Defect counts can overlap. The gate measures mechanically enforceable constraints, not agreement with the writer's intentions.

The JSON also includes a deliberately optimistic character-edit diagnostic. Direct cost is Levenshtein distance from the current draft or space-joined initials to the gold. Remaining edits use the gated proposal when valid. Optimistic edits choose the cheaper of leaving the original or accepting the valid proposal for one action plus its residual character-edit distance. For prefix repairs this ignores what it cost to type the extra clue. The lower bound omits scan, movement, confirmation, timing and other burdens, so keep it separate from the end-to-end interaction study.

## Reproduce and compare future runs

From this directory with Python 3.12 and Node 24, these read-only commands replay the stored outputs and exercise the scorer guardrails.

```text
python -B score.py
python -B check_score.py
```

For new inference in a scratch copy, keep the same inputs and never replace the recorded logs. Regenerate browser predictions with Node, redirecting stdout as UTF-8 JSONL. Two local Windows GGUFs can be compared with the same runtime via the following commands. The server uses local binaries already verified for the first pilot, a new process for each run, and a transient key that is never written into the logs.

```text
node browser.cjs > fresh-browser.jsonl
python -B run.py --model BASE.gguf --out fresh-base.jsonl
python -B run.py --model ADAPTED.gguf --out fresh-adapted.jsonl
python -B score.py --browser fresh-browser.jsonl --base fresh-base.jsonl --adapted fresh-adapted.jsonl --attestation matched.json --out fresh-results.json
```

For a single new baseline use the final command with just --browser, --base and --out. The score output is created exclusively and refuses to overwrite prior results.

For a paired run, supply a JSON object containing `base` and `adapted` objects, each with these fields. Preserve actual resolved settings, file hashes and revision records in an experiment manifest before scoring. The attestation is an operator declaration. The scorer cannot recover the tokenizer or base lineage from a GGUF hash.

| Field | Required evidence |
|---|---|
| model | Artifact SHA-256 matching the relevant log. The two hashes must differ |
| base_revision | Same pinned upstream commit used for the unadapted and adapted models |
| tokenizer_sha256, template_sha256 | SHA-256 of matching tokenizer bundle and chat template, using a documented canonical serialization |
| precision, device | Same declared quantization and hardware |
| runner_sha256 | SHA-256 of the exact run.py in this preflight |
| reasoning, context, threads | String off, integer 2048 and integer 6 |
| tools, memory | Empty array and false |

The scorer rejects unmatched prompts, duplicate or missing IDs, inconsistent hashes and decoding, and incompatible attested configuration. A failed sanity probe remains visible in provenance and invalidates promotion. The paired report gives adapted-minus-base mean changes by task with 5,000 paired bootstrap samples of the 24 distinct dialogue IDs, seed 1312. Negative changes are favorable for edit counts. The development sample is public and exploratory. Freeze a larger independent test for any claim. Do not reuse these cases as a blind result.

No Adaption training, hosted inference, account changes or credit costs were involved in these recorded runs.
