# OwnWords implementation and experiment plan

**Task.** Help a person who uses switches or gaze produce the wording they choose. The model offers editable drafts and replacement spans. The writer always controls the final message. The first demonstrator has no send or speech action. The strongest claim worth testing is that correction-trained open weights reduce total work on unseen replies, especially after a wrong suggestion, against an optimized unadapted model **and** an ordinary predictive keyboard.

## What to retain from MetricWitness

A user action restricts the set of possible messages. A typed prefix, confirmed word and rejected replacement are constraints on specific positions, scoped to the current draft revision. Preserve all compatible alternatives, let the user reverse any constraint and show an explicit spelling path. In the finite support-ticket grammar a few examples separated all meanings. Natural language has no such bound. No candidate set can be assumed complete and the model must not infer consent from a high score. The point of the verifier is to prevent a revision from undoing what the writer has already established.

### State and hard checks

```json
{
  "revision": 7,
  "history": ["what would you like to eat"],
  "cells": [
    {"id": 0, "prefix": "p", "lock": "pizza", "rejected": []},
    {"id": 1, "prefix": "a", "lock": "and", "rejected": []},
    {"id": 2, "prefix": "c", "lock": null, "rejected": ["coffee"]}
  ],
  "locale": "en",
  "interaction": "mark",
  "memory_version": 3
}
```

The local engine increments revision for every user change and discards late responses. A writer may unlock, insert, delete, split, join or respell any cell, including the initials themselves. Preserve raw user text, case, punctuation, names, contractions and numbers. Use grapheme segmentation in production. The pilot's ASCII normalization is for scoring only. Check token count, lock identity, literal prefixes and position-specific exclusions after generation. Restore locks mechanically. Deduplicate and prune invalid suggestions before presentation. Invalid or empty beams route to the keyboard. Use a minimum number of UI changes while focus is on a target. No automatic selection or silent alteration of a confirmed word.

Return three or fewer editable options, never automatic speech. A model can suggest a new negation, name, number or pronoun even if all literal constraints pass. Visually and accessibly expose substitutions and require writer review. Negation errors, wrong names, stale preferences and contradictory variants warrant their own diagnostic slices. Keep all text local by default. A stored correction must be writer-authorized, removable, versioned and scoped. A rejected word for one position is not a universal ban.

## Scientific contribution to attempt

An initial wrong suggestion can still be useful if repairs are cheap. A high-probability plausible sentence can be a poor starting point. Estimate how quickly the writer can reach their message from each draft and **train on the path after a mistake**. For state s, possible intended phrase y, candidate draft d and interaction profile u, estimate cost C(s,d,y,u) as a vector of selections, menu inspections, required spelling, wait time and failure. Keep these separate until a measured access profile supplies conversion rates. Show a frontier over plausible rates. Do not optimize around a single invented price.

For a fixed profile and slate S of at most three drafts, let F(y) be the available spelling fallback cost and define

    U(S) = sum_y p(y | s) max({0} union {F(y) - C(s,d,y,u) : d in S}).

For fixed nonnegative scenario weights and fixed costs this is a monotone submodular set function. The marginal benefit of adding d is the positive part of its saving above each scenario's previous best, which can only shrink as S grows. Greedy maximum gain therefore achieves the usual cardinality bound, at least 1−(1−1/k)^k of the optimum for k choices. See [Nemhauser, Wolsey and Fisher](https://doi.org/10.1007/BF01588971). For a pool of 12 and k=3 just enumerate the 220 triples and smaller sets. Subtract a separately estimated menu-size penalty for each cardinality. Arbitrary slate-dependent confusion costs break the guarantee. The offline optimum uses the true reply only for scoring. At runtime approximate p from calibrated development predictions, accepted local history and an explicit out-of-pool fallback. Never give the selector the intended reply. Compare top likelihood, diversity, exact enumerated utility and a latency-matched single call.

On a miss, choose a repair from marking only, asking for one more **voluntary** letter in an uncertain slot, or direct typing. For a proposed hint h, compare expected future cost with and without h, including asking, displaying and waiting. Do not request a hint if the writer elects to type. Preserve the current best option while alternatives load. The pilot leaves modest room for improved routing alone. Focus the learned component on better joint predictions for several wrong words, retention of confirmed spans and reconstruction of unseen words.

## Three distinct learning loops

1. **Within a message.** Update constraints after rejection, recompute a legal slate and clear temporary exclusions on reset. This is interaction, not weight learning. Compare providing a rejected draft to deterministic masking and same-budget refill.
2. **Across utterances.** A local ledger stores opt-in, confirmed tokens and approved phrases with speaker, interlocutor, context, time, expiry and supersession. Separate partner context from writer preferences. Update recency and decay. Let a simple ranker estimate acceptance, repair effort and wait tolerance from observed events. Never treat a shown suggestion as accepted. A dismissal can reflect timing. Default to the frozen policy on insufficient evidence. Compare cache, retrieval, calibrated online reweighting, shifted topic, explicit revocation and reset. A real longitudinal trial requires consent and independent evaluation. Six-turn A/B dialogues cannot supply it.
3. **Across releases.** On public or explicitly permitted data, capture actual model misses, replay corrections, verify outputs, and fit an updated global reader. Hold out fresh roots and test retention on old tasks plus fresh words and correction patterns. Use a warm-start checkpoint only when the base revision and artifact format match and the run is approved. A new model that merely memorizes phrase history fails the transfer claim.

### What Adaption should do

[Detailed platform study](CONTINUOUS_LEARNING.md) and [original API and publication reference](../ADAPTION_CAPABILITIES.md) separate the product claims. There is no verified automatic gradient update or arbitrary model import into a hosted stack. The connected documentation search also identified [warm start](https://docs.adaptionlabs.ai/autoscientist/train-from-your-checkpoint/) as a separate training operation. The [Responses reference](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) describes hosted tool discovery under self-improvement. Empirically test that behavior only if it could help, such as retrieving an explicitly permitted personal lexicon. Do not send real communication history to a hosted trial. Use fictional streams. The exact open-weight experiment is local.

- **Adaptive Data.** Build a train-only canary from the public source after permission and license review. An intermediate Blueprint may generate plausible near-miss drafts with the same initials, a specified number of errors and no extra facts about real users. Reject invalid counts, changed locked words, unrelated drafts, recovered targets, privacy concerns or origin uncertainty. Use the **original authorized reply** as the completion for the subsequent SFT task. The platform drafts are intermediate negative examples. Never allow automatic rewriting of the user's target. Compare with equal-size, out-of-fold errors from the base. If platform errors are unrealistic use Adaptive Data to vary partner context with independent review. Preserve acceptance logs. Study continuation via trajectory extension as a separate synthetic stressor only.
- **Visualize.** Ask which words, lengths and contexts produce a high word hit rate but high spelling effort, and where the synthetic miss rate exceeds actual model misses. Inspect exact IDs. Check negations, place names, code switching, multiple wrong words and replacements after a rejection. Log the before/after distribution and matched development delta from one resulting correction. No pilot chart is claimed.
- **AutoScientist.** Use a validated instruction dataset with flat prompt and completion columns. Keep metadata and gold out of prompts. Validate sufficient rows, order total and export mode. Start with supervised LoRA, platform-recommended hyperparameters, no unreviewed augmentation, controlled iteration count. A preference run would need enough validated pairs and stable human-grounded costs. Pairing authentic targets with invented negatives is not a justification to spend on alignment. Inspect whether the **effective** 12,000-pair floor is met before considering it. Rows in this pilot are not preference pairs.
- **Optional inference experiment.** Isolate baseline, memory only, self-improvement only and both on the same hosted ID with explicit tool policy. Write only fictional confirmed preferences in support episodes. Reverse one. Check immediate recall, use after topic change, latest versus historical retrieval and stale-error rates. Include independent restarts and matched retrieval. Measure whether memories were written, which tools were discovered and called, and whether the correction cost actually changed. No claim of transfer to released weights from a hosted-only result.

## Data that exists now

[aac/build_train.py](aac/build_train.py) generates [candidate counts and hash](aac/generation.json). Five folds by normalized dialogue hash. A position-wise draft comes from other folds' bigram or initial-letter frequencies, conditioned on its own preceding guess. No future target letters in proposals. The simulator compares it to the authored sentence, locks matches, and generates mark-only and prefix repair examples. Missing and fully revealed rows are logged. The result has 4,295 initial states, 4,247 marked states and 4,246 prefix states across 859 dialogue roots. It is a **draft**, not 12,788 independent labels.

The cheap generator misses 24,825 of 34,114 positions (72.8%). That differs sharply from the 54 of 384 (14.1%) for the stronger reader on a different sample with best-of-three selection. The rates are not directly comparable, but 819 completely wrong marked drafts make this a poor sole training distribution. Regenerate with on-policy out-of-fold candidates using the actual base. Match errors by target length, rank, prior context, edit position and whether the correct word is new. Inspect the error profile before setting quotas. Keep duplicates, derived traces and all languages of the same root on one side of the split. Review offensive or sensitive text, identifiers, license conditions and provenance before any upload. Do not train on the evaluation agents' outputs.

## Experiment to freeze before a paid run

All observed pilot cases are exploratory. The official Turk test split was used in design. Keep it out of training, disclose prior exposure and obtain an untouched external transfer evaluation. Candidate external inputs include a reserved uninspected task subset of COMM2 after split and license review, or new independent participant-authored dialogue. If history is absent use a separate zero-history track. A novel initialism can still refer to a memorized sentence. Audit target overlap, hold out entire dialogues, topics, rare strings and corrections. Report coverage separately. No false claim of new users. Test raw spelling in addition to the normalized comparison.

| Contrast | What stays identical |
|---|---|
| Strong base vs released adapter | Base revision, prompt, decoded token budget, local quantization, grammar, candidate count, planner, spelling fallback and evidence |
| Current strongest agent | One reply per request, exact cues and repair clues. Compare matched effort and unconstrained quality separately. Log the model ID when observable |
| Adaptation vs information | Cross weights with no history, conversation only, typed facts and retrieval. Include independent restart and deterministic ban-and-refill |
| Experience curriculum | Equal-size direct expansion vs paired repair SFT, if two approved runs fit. Without that, attribute gain only to the combined pipeline |
| Conventional competition | Word keyboard with cache, phrase history, copy/prefix search, count model, conditioned n-grams, strong open model, and a faithful KeywordAE/FillMask-like control. Do not claim to have rerun SpeakFaster |
| Interaction | Mark only, mark plus hint, optional single-letter acquisition, direct typing. Same scan cost and button geometry assumptions for comparable UI actions |

**Proposed internal thresholds**, not competition rules. Primary endpoint is paired relative reduction in total actions per correctly completed raw message, with all fallback costs, failures and confirmation included. Target ≥10% lower total cost than the strongest development-selected eligible unadapted pipeline and beat the best cheap keyboard at measured or clearly specified access profiles. Require a 95% paired interval above zero by dialogue, using 10,000 bootstrap resamples. Predeclare adverse scans and slow-device settings. Report time and action components separately. At matched quality the local alternative must show a practical latency, offline-availability, privacy or control advantage. No universal threshold for eye-gaze users.

Secondary measures are exact sentence at k, wrong-word recoveries, unprompted changes to locked spans, negations, rare word completion, repeat rejections, forced fallback, average and p95 waits and worst-decile actions. Log raw outputs before filtering. Any proposal that changes a lock must be excluded by the controller. Automatic speech and acceptance are disabled. Human benefit, speed and preference claims need consented usability work, not an ideal simulator. Reject an impressive normalized score if names, tone or literal text are lost.

## Delivery sequence

- **December 13.** Establish a healthy base. Test Qwen3.5 2B and 4B on the actual eligible runtime with known-generation sanity, spaced initials, sampling, constrained and unconstrained decoding. Check 9B if the smaller checkpoint fails. Confirm release licensing, account availability, model load and host constraints. In parallel reserve new independent examples and define the device cost assumptions. No reliance on the failed Q4 prompt.
- **December 14.** Participant reviews new source and state labels. Data assistant prepares out-of-fold drafts, platform canary and Visualize diagnostics. Evaluation assistant freezes new groups and paired baselines. Packaging assistant tests loaders and demo. A single operator checks quotes and launches only after explicit approval. Stop if the only strength is a broken baseline.
- **December 15–16.** Export the first working model, create a standalone reloadable checkpoint if permitted, compare parity, test the actual release offline and run the sealed evaluation once. Optional second run only after verified export and enough time. Prefer new error analysis to additional unchecked features.
- **December 17.** Verify Hugging Face and Kaggle model downloads, artifact hashes, model card, assistant/reuse disclosure, platform receipts and public repo. Recheck signed-in competition terms and deadline. Participant performs final immutable submission before the displayed 11:59 PM, planning in India time. No service queue guarantee.

The prior account snapshot showed 1,250 credits available at inspection. No new balance or training quote is assumed. Proposed conditional envelope is 150 for data and analysis, 650 main training, 250 control or refinement, 25 optional inference and 175 reserve. Requote every actual operation. These are budget ceilings, not prices or authorization. No paid services, external uploads, messages, publication, credentials or training launches as part of this research.
