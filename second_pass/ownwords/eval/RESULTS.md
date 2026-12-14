# OwnWords · independent replay

**Showing fewer suggestions can save effort even when the writer types more.** If reading a candidate word costs one quarter of an input action, a policy fitted on development conversations reduces simulated effort by 16.77% over the same learned keyboard showing up to three words. A conventional cache with the same opportunity to tune when it stays quiet comes within 0.23%. The interaction policy transfers across models. The evidence for a unique predictor advantage is much smaller.

These are measurements from recorded predictions and a simulated writer on 1,400 replies. The unit is a normalized lexical task. All performance claims below concern this experiment. We have no measurements of human communication speed, cognitive burden, clinical benefit or eye movement. The [summary](results/summary.json) includes every method, slice, confidence interval and memory scenario. [Runtime](results/runtime.json) and [keyboard runtime](results/keytimes.json) are measured separately.

## Word entry and the value of context

| System | Input actions | Letters typed | Completion picks | Candidate words consulted |
|---|---:|---:|---:|---:|
| Manual typing | 45,168 | 43,768 | 0 | 0 |
| Static conventional trigram | 29,655 | 20,899 | 7,356 | 68,919 |
| Conventional trigram with recent dialogue cache | 28,847 | 19,967 | 7,480 | 67,335 |
| Same cache, only options that can save a key | 28,024 | 18,836 | 7,788 | 65,384 |
| Core browser completion, likelihood | 28,920 | 20,023 | 7,497 | 67,626 |
| Core browser completion, effort | 28,954 | 20,367 | 7,187 | 66,847 |
| Learned word ranker without history | 28,659 | 19,422 | 7,837 | 67,497 |
| Learned ranker with conversation | 27,948 | 18,583 | 7,965 | 66,193 |
| Learned ranker with conversation and earlier own turns | **27,930** | **18,570** | 7,960 | 66,124 |
| Same, also filter every option unable to save a key | 27,930 | 18,570 | 7,960 | 65,603 |
| Same learned ranker assuming every earlier menu was fully read | 27,560 | 18,098 | 8,062 | 64,553 |

The learned keyboard averages **19.95 actions per reply** including confirmation. Median 17, 95th percentile 42. It cuts letter entry 57.57% and total actions 38.16% versus manual lexical input. Relative to the original cached keyboard, it cuts actions 3.18% with a paired interval of 2.84% to 3.53%. Of 917 actions saved, 823 can be recovered by a simple filter on the cache. Against this stronger comparator the gain falls to **94 actions in total**, 0.34% with an interval of 0.01% to 0.67%. It wins 133 conversations, ties 44 and loses 103. The learned ranker also has extra development supervision.

Adding prior dialogue to the learned ranker provides most of the benefit of history. Supplying the writer's own earlier turns again as explicit memory saves just 18 additional actions, 0.064% with an interval spanning −0.014% to 0.144%. Treating a missed suggestion as declined yields another 370 actions of savings under ideal attention. The optional `reviewed` profile assumes a writer inspects each menu, remembers it and never overlooks a desired option. Its result is an optimistic sensitivity check. The default keeps previously shown options available.

## Charging for consultation and abstaining

This section records the earlier threshold experiment. The current app uses the later [fitted timing policy](../timing/README.md), with a separate exposure protocol that also prices suggestions when only one letter remains.

Let **A** be the number of physical selections or letters plus confirmation, **V** the number of candidate words in menus the writer consults, and **c** the assumed cost of inspecting one word in action units. For each profile the objective is **A + cV**. The scorer charges every candidate in a consulted menu. A writer skips consultation when at most one letter remains, since selection cannot save a key. Menus flashed during typing, options outside this protocol, uninspected final-letter menus and app navigation have no charge. This is a sensitivity analysis of attention under stated assumptions.

| c | Profile | Actions | Words consulted | Combined | Best fixed-width cache¹ | Cache tuned for c | Reduction vs tuned cache, 95% interval |
|---:|---|---:|---:|---:|---:|---:|---|
| 0 | Default | 27,930 | 66,124 | 27,930 | 28,024 | 28,024 | 0.34% [0.01, 0.67] |
| 0.05 | Light | 27,935 | 65,441 | 31,207.05 | 31,293.20 | 31,293.20 | 0.28% [−0.04, 0.61] |
| 0.10 | Focused | 29,439 | 41,103 | 33,549.30 | 34,156.20 | 33,513.20 | −0.11% [−0.41, 0.20] |
| 0.25 | Sparse | 32,757 | 16,987 | 37,003.75 | 38,685 | 37,086.75 | 0.22% [−0.08, 0.52] |
| 0.50 | Minimal | 35,796 | 8,321 | 39,956.50 | 44,955 | 40,194 | 0.59% [0.31, 0.87] |

¹ The best fixed-width control is the lowest test cost among one, two or three gain-filtered cached completions, an optimistic comparator. The tuned cache uses development data to choose a cutoff before evaluating test responses. At c = 0.25 both tuned systems take exactly 32,757 actions. Their 83-unit difference comes entirely from 332 fewer candidate words. The 16.77% reduction [16.46%, 17.08%] compares sparse against 44,461 units for the default three-slot learned keyboard. Against the strongest fixed-width cache at this price the reduction is 4.35% [3.99%, 4.71%]. Tuning the cache yields most of that improvement.

For a hypothetical 500 ms per action and 125 ms per consulted word, 37,003.75 units yield 13.22 seconds per normalized reply, versus 15.88 for default suggestions and 16.13 for manual entry. These are arithmetic projections before rendering, user pauses or verification beyond one confirmation. Recorded inference times are separate.

### Learning the word policy

[The word ranker](keyboard.js) reuses the count model's English vocabulary and transitions. It pools frequent prefix matches, successors of entered words, dialogue mentions, remembered words and words already typed. On the first 190 development dialogues in source order, [the fitter](fit.cjs) optimizes a 16-coefficient conditional softmax over 15,207 candidate sets containing the target and more than three viable options. Features include log counts, matching n-grams, recency, rarity, earlier usage in the message, memory and remembered continuations. It uses six seeded stochastic-gradient passes, averaging weights over the last two. The remaining 90 dialogues select a length exponent from seven alternatives. **Zero won.** Additional length weighting worsened validation cost at every tested positive exponent.

For options that can save at least one key, estimate conditional probability p among viable candidates and saving s = remaining letters − 1. Consider at most three, then keep options satisfying **p × s^q ≥ t**. For each price the fitter searches q in {0, 0.5, 1} and 27 cutoffs t on the 90 development dialogues. Each trial replays the full subsequent typing trajectory after withholding suggestions. The deployed profiles are stored in [calibration.js](calibration.js). The zero-price default allows short words to fill unused slots. That choice accounts for 521 extra consulted words at unchanged action count versus filtering them. The classifier only estimates relative preference within the generated set. It cannot estimate the true probability of an unrepresented target.

[The matched cache](cache-profile.cjs) has the same 81 policy choices on the same 90 dialogues. It normalizes conventional smoothed trigram scores and cache bonuses over all viable prefix matches. Its zero-price predictions must equal the independent gain-filtered reference for every visited prefix. See [all cache trials](results/cachedev.json). Both word systems use existing count weights at runtime. Replaying supplied memory changes predictions through features and retrieval. Model weights stay fixed.

## Does lower accuracy buy less effort?

The [phrase decoder](../model/README.md) can optimize a menu of diverse alternatives, rewarding word matches that would avoid more spelling. The scorer gives each arm the same number of initials, the same feedback rule and up to three alternatives. It charges for every wrong word actually marked.

| Phrase policy | Actions | Exact lexical replies before manual fallback | Exact original strings offered | Words still requiring spelling |
|---|---:|---:|---:|---:|
| Unigram, one extra letter | 55,907 | 93 | 3 | 4,794 |
| Trigram without history, extra letter | 43,805 | 327 | 11 | 3,121 |
| Conversation only, extra letter | **42,385** | 368 | 11 | 2,918 |
| Conversation plus own turns, spell each error | 47,807 | 99 | 4 | 6,204 |
| Conversation plus own turns, mark errors | 47,135 | 224 | 11 | 4,410 |
| Conversation plus own turns, likelihood, extra letter | 43,724 | **374** | 10 | 3,046 |
| Conversation plus own turns, effort, extra letter | 43,041 | 354 | 11 | 2,969 |

Effort ranking lowers first-draft word accuracy from 39.08% to 38.52%. With correction, 20 fewer messages are lexically exact before spelling, yet the writer spends **683 fewer actions**, a 1.56% reduction [1.10%, 2.03%]. The decomposition is 458 fewer letters, 96 fewer marked words and 154 fewer open/close actions for 77 avoided spell-outs, offset by 25 extra choices. Choosing the closest of three initial drafts also raises aggregate word accuracy from 44.22% to 45.07%. This is a trade between first-choice accuracy, full-expression coverage and the distribution of remaining errors.

A [separate diagnostic](mechanism.py) forces the writer to use the first draft and then spell mistakes. Under this restriction effort ranking **loses** 51,077 to 50,954. Letting that writer choose the closest of three gives 47,807 versus 48,346. Assuming a random fraction f of messages receive first-draft-only attention and the others receive full attention, the expected reduction in this spelling-only comparison is 539 − 662f actions. Its sign changes at f = 81.42%. This is a sensitivity calculation, with no estimate of f in actual use.

A coarse development rule chose whether to request extra letters after observing one, two to three, or more than three errors. Every nonempty group chose letters. It saved **zero** actions over the fixed extra-letter policy. Supplying prior own turns twice also increased phrase effort 1.55% versus conversation alone. The strongest phrase policy in this table costs 51.25% more actions than gain-filtered cached word entry and loses on all 280 dialogues. Unconditional initials should remain optional. Exact recall of an explicitly saved message is a different task.

## Changing vocabulary and rejection constraints

A separate [synthetic stream](results/sessions.jsonl.gz) uses 12 pairs of names with the same initial in both orders. Each sequence teaches one three-word message, asks for a new construction, switches the preferred name, supplies the corrected message, removes the earlier wording and clears memory. These 24 scenario orders exercise state transitions. Their directions are paired, so they are not independent participants.

- The exact message appears first in 0 of 24 cold cases and all 24 repeats.
- On the unannounced switch, all 24 first choices retain the old name. After supplying the correction, the current memory gets all 24 right, versus zero with stale memory. Removing the old phrase retains all 24.
- In a different construction, the correct name appears in the first choice in 18 of 24 cases. No complete new construction matches, even among three options.
- Removing all supplied history restores the empty-memory candidate lists in every case. This tests the pure inference interface. Deleting browser storage is an application-level operation.

The test replay checks 58,499 phrase candidates including alternative repair branches. It finds zero prefix, lock or rejection violations across 126,459 locked cells and 183,892 cells with explicit exclusions. An independent Python check compares locked text exactly and exclusions after case and apostrophe normalization. These empirical checks cover the recorded proposals only.

## What the replay counts

- Use the original English partition of Keith Vertanen's [Multilingual Turk v1](https://zenodo.org/records/23565608), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The files here contain derived counts, fitted coefficients, original conversation excerpts, simulated interaction histories and generated predictions. Retain attribution and license when redistributing.
- Use all 859 training dialogues for count estimation. Use 280 development dialogues for fitting and policy selection as specified above. Score turns 2 through 6 of each of 280 test dialogues, resetting history at dialogue boundaries. Each request has only preceding turns and permissible writer input. The memory condition additionally supplies preceding turns from the same alternating speaker. The simulated writer knows the target, recognizes matching options without mistakes and types every missing letter correctly. Earlier exploratory runs on this test partition influenced engineering decisions. Treat this as a replay on previously examined data with frozen fitting splits.
- The 1,400 replies contain 11,294 words, 43,768 lexical characters and 56,008 raw characters. The Python tokenizer lowercases ASCII letters and digits and retains apostrophes inside tokens. The simulator supplies spaces at no cost to all systems. It excludes casing, other punctuation, formatting, navigation, context entry and spelling mistakes. Exact original strings are counted separately if present among valid candidates. Manually completing the normalized target is guaranteed by the simulator. It cannot establish full-fidelity communication.
- At a word boundary or after each prefix with two or more target letters left, consult up to three options. Choose a match for one action, else type the next character. The conventional baseline smooths bigrams and trigrams using six lower-order observations and adds 0.03 divided by the age of the most recent mention for words with at least three characters. It reproduces the earlier cached score of 27,447 before confirmation. The static baseline excludes recent out-of-vocabulary candidates even on ties with zero scores.
- In phrase mode enter one initial per word. Choose the draft with the fewest wrong positions, breaking ties by display order. Charge one selection. Spell errors immediately, or mark each wrong position, preserve every other word and exclude the rejected one. In the letter condition provide one additional letter per marked position or one end-of-word action. Choose a repair for one selection if offered. Reopen each unresolved position, enter its untyped suffix and close it. Charge one final confirmation to every system. The protocol evaluates inference and a proposed writer policy. Actual UI pathways can require further review steps or refresh proposals while letters are entered. Four messages exceed the demonstrator's 32-initial limit and are evaluated directly by the model.
- Among 1,368 test targets absent as complete normalized training utterances, learned word entry takes 27,714 actions versus 27,808 for the gain-filtered cache. For 540 messages containing unseen vocabulary the corresponding totals are 14,484 and 14,518. On this harder subset, conversation-only phrase repair is exact before spelling on just 19 replies and costs 22,773 actions, above 21,667 for unassisted input.
- Intervals are exploratory paired percentile bootstraps of the percentage reduction in summed cost, using 10,000 draws of whole dialogues with replacement, seed 416. They describe resampling variability within this corpus. They exclude choice of model, cost coefficients, tuning, repeated looks at test results and multiple-comparison correction. The evaluation contains no direct measurements of a cloud model, Adaption-trained checkpoint, SpeakFaster implementation or clinical device.

## Runtime and reproduction

On an Intel Core Ultra 7 155H, Windows x64, Node 24.19.0, the final measured run took 118 ms to require the core module. Initial adaptive phrase inference across 2,800 development and test calls took median 3.38 ms and 95th percentile 8.37 ms. The learned default keyboard across 23,196 test calls took median 0.10 ms and 95th percentile 0.68 ms. The two full evaluation processes peaked at 309,640 KiB and 289,580 KiB respectively including datasets, timers and prediction buffers. Desktop process memory is a poor estimate of a browser tab's standalone footprint. The count asset occupies 413,772 bytes and calibration 1,174 bytes. The [initial timings](history/runtime-initial.json) and [keyboard timings](history/keytimes-initial.json) cover the earlier decoder revision. All five prediction streams remained byte-identical after decompression when the decoder was rebuilt with the duplicate-phrase fix. Timing varies with machine load.

Run these commands from the repository root using Python 3.12 standard library. The first two need only the supplied package including the model and evaluation files. Keep Python assertions enabled. Execution is local and free of API calls.

```text
python second_pass/ownwords/eval/replay.py
python second_pass/ownwords/eval/mechanism.py
```

The [replay launcher](replay.py) invokes [the independent scorer](score.py), which verifies source hashes recorded by the inference programs, validates the logged constraints and compares all aggregate values to the saved summary. The diagnostic prints the first-choice sensitivity calculation. The five gzipped JSON Lines files under [results](results/) hold development and test phrase proposals, prefix options, tuned cache options and synthetic memory sequences. They include original test answers and must stay outside training and the client bundle.

For a full rebuild, place the separately distributed [source archive](https://zenodo.org/records/23565608) at `second_pass/.cache/turk.zip`, MD5 `c5aaad77983f902f87b70b746982a855`. Install Node 24 and use the same Python runtime. From the directory containing OwnWords, the equivalent paths begin at `eval/`.

```text
python second_pass/ownwords/eval/replay.py --rebuild
```

This regenerates the offline feed from the archive, verifies the learned count asset and calibration coefficients, runs [phrase and keyboard controls](run.cjs), [the learned keyboard](keys.cjs) and [the matched cache](cache-profile.cjs), and writes regenerated records to `eval/.cache/fresh/`. It compares decompressed predictions and summary bytes to the originals. Wall-clock timings vary and are excluded from exact equality checks. No previously generated cache is needed.
