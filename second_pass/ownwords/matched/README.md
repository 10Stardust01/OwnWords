# Full-split paired evaluation

**A dialogue cache alone did not reliably improve full-message recovery.** On 269 test dialogues, the local count model reconstructed 559 of 1,296 marked drafts with context and 570 without it. Supplying the longer clues gave 743 versus 728. Both differences remain compatible with zero. Initials alone recovered 44 of 1,296 normalized replies in each arm. A result on a draft with most words provided is a different task from writing the whole reply.

## Observed runs

The left arm ignores prior dialogue (static). The right arm uses only the earlier turns supplied with that request (adaptive). Both run the [same count weights](../model/weights.js) and [same decoder](../model/engine.js) with effort ranking and one prediction. No saved phrases, cross-request memory, label access, weight updates, hosted inference or neural checkpoints enter either arm. Each prediction starts with fresh request state. The Node process receives structured constraints. A prompted language model would need to interpret those constraints from text, so a cross-architecture comparison would conflate modeling and interface effects.

Each pair is **static → adaptive**. Counts are complete replies. The final column gives the change in exact replies after layout restoration, in percentage points, with a paired 95% interval.

| Split | Task | Requests | Raw literal | Normalized | Restored literal | Change and interval |
|---|---|---:|---:|---:|---:|---:|
| Dev | Initials | 1,314 | 4 → 1 | 40 → 39 | 4 → 1 | −0.23 [−0.46, 0.00] |
| Dev | Marked | 1,313 | 33 → 35 | 638 → 624 | 595 → 580 | −1.14 [−2.67, 0.45] |
| Dev | Longer clue | 1,313 | 38 → 42 | 793 → 816 | 747 → 765 | +1.37 [0.00, 2.73] |
| Test | Initials | 1,296 | 1 → 2 | 44 → 44 | 1 → 2 | +0.08 [0.00, 0.23] |
| Test | Marked | 1,296 | 19 → 21 | 626 → 610 | 570 → 559 | −0.85 [−2.47, 0.77] |
| Test | Longer clue | 1,296 | 24 → 25 | 792 → 802 | 728 → 743 | +1.16 [−0.23, 2.61] |

Raw layout failure is substantial. The count engine joins words with spaces, so 1,250 test replies in **each** repair arm and condition lacked the supplied layout. Restoring draft punctuation and spaces is deterministic assistance. The model receives no credit for producing that formatting in the raw column. The two local arms had zero word-count, prefix, lock or rejection violations. A valid guess may still be entirely wrong.

**Near-duplicate sensitivity.** The [data audit](../data/DATASET_CARD.md) flags targets of five or more words matching a prior supervised target except at one position. Removing every state of the six flagged development targets and eleven flagged test targets left 1,285 test cases per task. Restored literal counts became 1 → 2, 562 → 552 and 719 → 735. The two repair differences remained uncertain at −0.78 [−2.41, 0.86] and +1.25 [−0.16, 2.70] points. This screen compares against retained training targets and, for test, retained development targets. It cannot rule out similar contexts, exposure elsewhere in the original count corpus or prior pretraining.

[Development results](dev.json) and [test results](test.json) record counts, exclusions, defects, paired intervals and digests. The [shared scoring code](../preflight/score.py) checks literal lock equality, case-folded prefixes and position-specific rejections. It folds curly apostrophes and compares token lists for normalized equality. Raw literal equality preserves case, spacing and punctuation. A non-stop finish always fails. The shared rendering rule first enforces the word constraints and then copies only the draft separators around the proposed words. Initial replies have no layout assistance. All requests remain in the denominator. The count of correct editable words is a diagnostic and includes no locked positions.

Each task resamples whole dialogues with replacement 3,000 times using seed 1729, applying identical draws to both arms. Each draw computes the difference in rates across all sampled turns. Reported percentile intervals are descriptive, without multiplicity adjustment. The tasks reuse targets, so their counts should stay separate. These simulated draft errors cannot establish changes in communication rate, user preference or clinical outcomes. See the separate [keyboard evaluation](../eval/RESULTS.md) for sequential action costs. This test split has already been inspected. Reserve fresh cases for final confirmation if these findings guide model selection.

## Reproduce locally

From this directory, run with Python 3.12 and Node 24.19.0. The first three commands check the archived outputs. The next three regenerate and score predictions in a new folder. Neither process needs dependencies outside the standard libraries and this project.

~~~text
python -B checks.py
python -B score.py dev
python -B score.py test
node run.cjs replay
python -B score.py dev --left replay/dev.static.jsonl.gz --right replay/dev.adaptive.jsonl.gz --out replay/dev.json
python -B score.py test --left replay/test.static.jsonl.gz --right replay/test.adaptive.jsonl.gz --out replay/test.json
~~~

The [generator](run.cjs) reads the two input files and local model artifacts only. The separate [scorer](score.py) verifies corpus hashes, unique IDs, exact input order and matched run settings before computing any comparison. The [controls](checks.py) exercise malformed pairs, truncation, invalid repairs and all 144 predictions overlapping the earlier preflight. Use fresh output paths to preserve earlier evidence.

## Future model exports

Use one independent inference request for each prompt in ../data/dev.inputs.jsonl or ../data/test.inputs.jsonl. Supply only the prompt field to the neural model. Keep the same decoding budget, tokenizer, template, runtime, hardware and runner in both arms. Disable conversation carryover, tools, retrieval and reasoning mode. Preserve returned text exactly, including whitespace, and keep failed calls. Do not provide either prediction process with a gold file or earlier predictions.

Write UTF-8 JSONL, optionally gzip-compressed with a .gz suffix. The first line is a header with mode **base** or **adapted**, the model artifact SHA-256 and a shared protocol object. For multi-file artifacts hash a pinned manifest containing relative paths and file digests. The following example uses symbolic placeholders. Replace every angle-bracketed value with the actual metadata. Hashes must use 64 lowercase hexadecimal digits.

~~~json
{"mode":"base","model":"<artifact sha256>","protocol":{"inputs":"<input file sha256>","runtime":"<runtime sha256>","runner":"<runner sha256>","base_revision":"<immutable base revision>","tokenizer":"<tokenizer sha256>","template":"<template sha256>","precision":"<precision>","device":"<device>","context":2048,"max_tokens":96,"temperature":0,"seed":11,"reasoning":"off","tools":[],"memory":false,"limit":1}}
~~~

Every subsequent line contains exactly one input ID, the raw completion and the finish reason. For example, a recorded abstention on the first development row would look like this.

~~~json
{"id":"turk_dev_184/3/prefix","out":"","stop":"abstain"}
~~~

Only the finish reason **stop** qualifies for a successful completion. Keep truncations and errors under their own reason. Match all protocol fields exactly, including extra settings. The scorer rejects identical model digests in a neural comparison. Run the following once both exports exist.

~~~text
python -B score.py dev --left base.dev.jsonl --right adapted.dev.jsonl --out paired.dev.json
~~~

The protocol check detects differences and missing metadata. It cannot authenticate an export or prove the runner honored its declarations. Retain the original logs, software hashes, cost record and probe results for review. A neural result requires actual inference from both checkpoints.
