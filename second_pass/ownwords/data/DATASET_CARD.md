---
language:
- en
license: cc-by-4.0
task_categories:
- text-generation
tags:
- augmentative-and-alternative-communication
- correction
- dialogue
---

# OwnWords · English cue and repair data v1

A writer knows what they want to say. The model receives the conversation and either the initial of each word or a partially approved draft. It proposes one complete reply. The supervised answer reproduces the originally authored text, including contractions, case, punctuation, misspellings and repeated spaces. User confirmation is always required before communication.

## Data origin and scope

Keith Vertanen, Michigan Technological University, [Multilingual Datasets for Augmentative and Alternative Communication](https://zenodo.org/records/23565608), original English Turk dialogues, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cite the [dataset paper](https://aclanthology.org/2026.mrl-1.31/) and retain attribution and license notices. We filtered, deduplicated, generated cues, constructed counterfactual replacements and added instructions and lineage. No corrected, translated, similar-dialogue, DailyDialog or private user text was used. The author has not endorsed this project.

The original Crowdsourced Dialogues consist of six alternating turns. They approximate conversation. They are not observations of actual switch use, gaze, fatigue, editing, preference updates or AAC user identity. Treat the two speaker IDs as local to a dialogue. Only the intended utterance is observed. The drafts, locks, error positions and extra letter hints are simulated. AI-assisted development produced the code and documentation. The included records have not been transformed or trained on Adaption.

## What to use

| Artifact | Purpose |
|---|---|
| [train.jsonl](train.jsonl) | Two string columns, `prompt` and `completion`, for supervised instruction training. Exactly one reply per row. Use only this file for the initial SFT dataset after approval |
| [train.lineage.jsonl](train.lineage.jsonl) | Parallel zero-based row number, group, source, fold, task, replaced indices, draft and field hashes. Never a model input |
| [dev.inputs.jsonl](dev.inputs.jsonl), [test.inputs.jsonl](test.inputs.jsonl) | Run each record in a fresh context using only `prompt` for a text reader. Other fields are for constrained generation and evaluation |
| [dev.gold.jsonl](dev.gold.jsonl), [test.gold.jsonl](test.gold.jsonl) | Isolated ID to literal completion maps for the scorer. Keep inaccessible during generation |
| [canary.jsonl](canary.jsonl), [canary.keys.jsonl](canary.keys.jsonl) | 25 train-only Blueprint prompt candidates and a private exact-join index. Distinct from SFT |
| [build.json](build.json), [audit.json](audit.json), [excluded.jsonl](excluded.jsonl) | Split composition, checksums, independent checks and exclusion reasons without removed text |

| Split | Dialogue groups | Distinct targets | Initial | Marked | Extra letter | Total states |
|---|---:|---:|---:|---:|---:|---:|
| Train | 843 | 4,154 | 4,154 | 4,153 | 4,153 | 12,460 |
| Dev | 269 | 1,314 | 1,314 | 1,313 | 1,313 | 3,940 |
| Test | 269 | 1,296 | 1,296 | 1,296 | 1,296 | 3,888 |

The SFT file has 5,678,468 prompt and 484,947 reply characters. These counts are neither tokens nor price quotes. Estimate using the actual platform tokenizer and job. The 12,460 states are correlated views of 4,154 source replies, **not** preference pairs. Use one arm of each state for a matched evaluation. The full test set was used during earlier exploration of the original corpus. These are train-disjoint evaluations for this generator. Reserve a new independent source before a confirmatory benchmark.

## Construction and quality controls

1. Use only the three original JSON files inside [turk.zip](https://zenodo.org/records/23565608/files/turk.zip). Validate the pinned archive digest and original partition counts. Keep every dialogue in its source partition. Exclude an entire dialogue if a conservative public-data regex flags possible identifiers, sensitive phrases, explicit content or invalid source formatting. The [filter](build.py) is a precaution for draft packaging. It has false positives and misses, reduces representation of sensitive requests and is not a production keyboard restriction. Review before public upload. Do not assume anonymization.
2. Preserve the first turn for context. Keep replies up to 32 word slots. Do not relabel punctuation or correct the author's text. Remove normalized target repetitions within a split, exact repeats of prior dialogue turns, and targets already present in earlier eligible source partitions. Normalization is only for duplicate detection. It lowercases, extracts letters/digits and internal apostrophes, and joins words with one space. Targets remain untouched. Of 4,154 train targets, 182 retain repeated spaces.
3. Compute one initial per word. Prompt history contains only earlier turns, labeled from the current writer's perspective. In repairs, preserve every unmarked word and all separators literally. Use the same marked positions for the one- and two-letter tasks. Wrong words share the first letter, and may still fit the longer clue. A rejection applies to that slot only. One training and one development reply had no eligible replacements and contribute only their initial state.
4. Generate counterfactual drafts using corpus bigrams, frequency, recurring words, shape and a deterministic hash. The replacement vocabulary comes from other training folds only, with a minimum of four occurrences and lowercase usage. Held-out splits use training counts only. Select at most four altered alphabetic tokens, avoiding numbers, single letters and contractions as replacement targets. Surrounding **correct** words and target positions inform the offline corruption. This is a conditional editing task, not an end-to-end simulation of an actual model. A draft can sound awkward or unnatural. Target one to four repairs by construction, so the observed training corruption of 5,505 / 32,896 positions (16.73%) cannot estimate deployment error. No semantic plausibility rate is claimed. Replace a measured fraction with verified, real base errors before attributing gains to experience.
5. The independent verifier cross-checks literal completions and chronology against source text, validates every aligned prefix, lock, rejected word, spacing and changed position, checks exact prompt uniqueness, source ID linkage and train-only folds, and tests stale, missing and invalid canary returns. It found zero normalized target overlap with earlier splits' retained targets, utterance contexts or rejected drafts. Six dev and eleven test targets of at least five words differ by only one substituted token from an earlier target. Retain these ordinary conversational variants and report a sensitivity analysis excluding them. Possible prior exposure of pretrained models to this public corpus is unknown.
6. Never let one evaluation request see the answer through another request's conversation history. Later turns naturally include earlier replies. Disable cross-item memories in independent comparisons. For chronological experiments reveal only writer-confirmed history, reset per dialogue, freeze retrieval to training and measure any incremental memory gain separately. Use paired uncertainty by **dialogue**, with original speaker changes and shared variants inside the cluster. A random row-level split of train.jsonl cannot establish valid transfer. Treat internal platform metrics as diagnostics.

## Input contract

`id` ends in `/<zero-based turn>/<task>`. `context` lists raw earlier utterances, oldest first. `cue` is the lowercased initial string. `draft` is null on initial requests. `locks`, `rejected` and `prefixes` are equally sized lists with zero-based internal indices. Examples in prompts count positions from one. Each locked token must match literally. Every rejected token is excluded ignoring case at that position. A prefix is a lowercase word beginning. The initial task supplies no punctuation, spaces or word lengths. Marked and prefix tasks provide a complete but wrong draft whose separators are fixed. Exact matches in the three tasks are materially different. Do not average them as though the writer supplied equal information. Score literal equality, normalized match and effort separately. In the interactive system allow unlocking, literal edits and free spelling.

## Reproduction and canary intake

Run from this directory using Python 3.12 and its standard library. No network or account is used by these scripts.

```text
python -B verify_data.py
python -B verify_data.py --corpus
python -B verify_data.py --source /path/to/turk.zip
python -B build.py /path/to/new/output
```

The first command verifies packaged files and exercises the canary checker. The second uses the local archive at `../../.cache/turk.zip`. The third accepts a separate archive path instead. Both full checks regenerate in a temporary directory and compare every output hash, including split content. The archive SHA-256 is `c260b5fa367ce6bc56eec5b5e3070abdae21fb74dabf9be17920026c5c3571be`. The last command is optional and uses the default archive. The packaged build matched its regeneration. No external approvals or charges are implied.

On 14 December 2026 the participant approved uploading only the 25 prompt rows and saving the [estimate configuration](../adaption/pilot-estimate.json). Adaption recognized 25 rows and quoted one credit for the rewrite. The [ledger](../adaption/ledger.json) records zero observed debit. No rewrite or training was launched. The remaining files stayed local. Preserve the original prompt exactly, disable rephrasing, web grounding and deduplication, and request a single plausible same-initial wrong draft as the completion. Compare this distribution with actual local misses. The 25 source utterances were inspected for a suitable concrete changed slot. Verify feasibility and validity on any future approved return.

```text
python -B audit_canary.py returned.jsonl review_stage
python -B audit_canary.py returned.jsonl approved_stage --review decisions.jsonl
```

Use the returned columns `prompt` and `completion` or specify `--prompt-key` and `--draft-key`. The first call records reasons and hash-bound, mechanically valid draft candidates. Without explicit review, none enter training. A reviewer separately inspects the corresponding returned text for plausible wording, unnecessary stereotypes, identifying information and evidence of a realistic error. The reviewer records one JSON object per line with `key`, `draft_sha256` and boolean `approved`. The second call only admits approved and unchanged candidates passing every check. Duplicate, stale, unknown, unchanged or altered-source results cannot overwrite an original. Accepted rows teach repair with the **original** reply as completion. Keep review logs and lineage outside the model. Count accepted and rejected rows by error class in Visualize. Hold any new experiment to the same base, evidence and decoding conditions.
