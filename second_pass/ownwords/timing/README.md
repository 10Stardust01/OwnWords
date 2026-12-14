# When should OwnWords show a completion?

A suggestion can save four taps if accepted now, yet save almost as many if shown after one more letter. Waiting may also spare the writer several irrelevant options. This experiment learns the value of offering a word **now**, accounting for the help available later.

On 1,400 simulated replies, at a cost of 0.25 action per displayed word, the fitted policy used **18.53% less combined effort** than displaying the full eligible menu. The more demanding comparison is against a simple threshold on the same predictor. The fitted policy saved just **0.07%** there, with an interval spanning zero. These comparisons support giving the writer a way to limit suggestions. They leave open how much complexity that decision needs.

## What counts as effort

Let A count letters, accepted completions and one final confirmation per reply. Let V count every word in each displayed menu, including repeated suggestions. For a chosen price c, minimize

```text
C = A + c V
```

The simulator knows the intended expression and selects a matching word immediately. On a miss it types one character. When only one target letter remains, it still pays for any longer suggestions displayed. For example, after typing “ca” the writer may intend “cat” or “camera”. Offering “camera” can cost attention in the first case even though accepting “cat” could no longer save a tap.

A menu can contain up to three words with at least two letters left to enter. The simulator evaluates prefixes of length zero through one less than the target length, stopping on a hit. This includes the blank prefix of a one-letter word. It excludes the state after typing a complete word, space entry, editing, punctuation, case, rendering and actual inspection time. No additional charge is made for moving between suggestions. The price is a scenario parameter in action units. It has no measured conversion to gaze dwell, reading time or mental effort.

**Why the earlier numbers differ.** The [earlier replay](../eval/RESULTS.md) assumes a writer skips inspecting menus when at most one target letter remains. This experiment charges for those menus because the keyboard cannot observe that stopping point. Eligibility and exposure are separate. The earlier gain-filtered learned keyboard required 27,930 actions and 65,603 consulted words. The fixed policy here requires the same 27,930 actions and exposes 73,597 words. Both threshold controls were retuned under the new rule. Use comparisons within each protocol.

## Matched results

Each row prices all methods using the same c. Manual entry costs 45,168 actions at every price. In adaptive full-text entry, the default **Frequent** setting assigns no inspection charge and shows the fixed eligible menu. **Often**, **Balanced**, **Fewer**, **Occasional** and **Rare** correspond to the five rows in order. Online recalibration is an experimental condition and is disabled by default.

| c | Fitted actions | Fitted words shown | Fitted total | Fixed menu | Tuned cache | Same ranker with tuned threshold | Online update |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0.05 | 28,700 | 55,501 | 31,475.05 | 31,609.85 | 31,715.55 | 31,610.15 | 31,512.35 |
| 0.10 | 30,621 | 32,823 | 33,903.30 | 35,289.70 | 34,164.40 | 34,074.80 | 33,931.20 |
| 0.25 | 33,952 | 15,164 | 37,743.00 | 46,329.25 | 37,934.75 | 37,770.75 | 37,801.75 |
| 0.50 | 36,700 | 8,267 | 40,833.50 | 64,728.50 | 41,415.50 | 41,034.00 | 40,949.00 |
| 1.00 | 40,250 | 3,321 | 43,571.00 | 101,527.00 | 44,736.00 | 44,127.00 | 43,652.00 |

At c = 0.25, the fitted policy accepts 5,671 completions versus 7,960 for the fixed menu. It exchanges **6,022 extra input actions** for **58,433 fewer displayed words**, yielding 26.96 combined units per reply. Holding these two trajectories fixed, their break-even price is 6,022 / 58,433 ≈ 0.103. A writer who barely looks at suggestions could prefer the fixed policy. Against the tuned threshold, fitted uses 51 extra actions to remove 315 displays, saving 27.75 units across all replies.

| c | Fitted vs tuned cache | Fitted vs same-ranker threshold | Online vs fitted |
|---:|---:|---:|---:|
| 0.05 | 0.76% [0.42, 1.09] | 0.43% [0.23, 0.61] | −0.12% [−0.20, −0.05] |
| 0.10 | 0.76% [0.47, 1.05] | 0.50% [0.31, 0.68] | −0.08% [−0.18, 0.01] |
| 0.25 | 0.51% [0.21, 0.79] | 0.07% [−0.09, 0.23] | −0.16% [−0.25, −0.06] |
| 0.50 | 1.41% [1.09, 1.71] | 0.49% [0.29, 0.68] | −0.28% [−0.42, −0.15] |
| 1.00 | 2.60% [2.28, 2.93] | 1.26% [1.04, 1.48] | −0.19% [−0.35, −0.03] |

Positive values are percentage reductions in summed cost against the comparator. Brackets give 95% paired percentile bootstrap intervals from 5,000 resamples of 280 complete dialogues, seed 14886. The [summary](summary.json) includes action, exposure and exact completion counts. Intervals describe variation from resampling dialogues in this corpus. They omit model-selection uncertainty, repeated inspection of this test set and multiplicity across prices. All comparisons are exploratory.

## Decision rule and backward replay

For a target word w of length L, let Sⱼ be the subset offered after j entered letters. Under a fixed policy π, let Rⱼ(w) be remaining simulated cost before displaying that menu. Both a letter and a selection cost one action. The confirmation cost is shared across the entire reply and is omitted from this recursion.

```text
R_L(w) = 0
R_j(w) = 1 + c |S_j| + 1[w ∉ S_j] R_(j+1)(w)
```

For a candidate v, offering it costs c. If v equals w it also avoids the entire future trajectory after the next letter. Distinct words cannot both match. With additive inspection costs and a future policy independent of earlier rejected menus, the per-candidate training return is

```text
Y_j(v, w) = 1[v = w] R_(j+1)(w)
```

With exact conditional expectations given the information available on reaching a prefix, include v when its expected return exceeds c. A strict inequality drops ties. The recurrence is exact for a fixed downstream policy in this simulator. [The implementation](../timing.js) approximates the expectation separately for each price and filters the existing three candidates. It never promotes a fourth candidate into a vacated slot.

[The fitter](fit.cjs) uses all 3,452 word trajectories from 450 replies in 90 development dialogues. Initially every later position waits and spells, so a matching option earns the remaining letters minus one. Three further rounds regenerate the returns by backward replay under the preceding fitted policy. Each round fits a regularized mean model using 27 features from the prefix, candidate rank, relative probability, possible saving, frequency, context, memory and interactions.

```text
estimated return = exp(min(2.4, x · β))
```

The implementation uses damped quasi-Poisson updates, ridge strength 8, step multiplier 0.82 and at most nine updates per round. Returns may exceed one. Treating the output as a probability would be incorrect. [Five fitted vectors](values.js) are stored to nine decimal places. At inference only visible prefix and context features are used.

**Limits of the calculation.** Training includes all spelling prefixes, even ones an earlier accepted completion would bypass. It omits evidence about the target from previously ignored options. The fitted distribution can therefore differ from the distribution of prefixes actually reached. Four fitting rounds give an approximate policy with no global optimality guarantee. A display that changes subsequent search behavior, induces an error or changes what the writer wants to say could invalidate the additive return calculation.

## Controls, learning and data boundaries

The source is Keith Vertanen's [Multilingual Turk v1](https://zenodo.org/records/23565608), original English, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These files contain transformed lexical targets, original dialogue excerpts, fitted parameters, predicted candidate lists and simulated feedback. Keep source attribution and license with redistributed material.

- The count model uses 859 training dialogues. The [learned ranker](../eval/keyboard.js) fits on the first 190 development dialogues. Its earlier length exponent was selected on the final 90. Those same 90 support all timing fits and threshold searches here. They are development data throughout.
- The **fixed** condition always shows all eligible options among the learned top three. The **threshold** condition uses the same candidates and scores as the fitted condition. It keeps an option if its probability among eligible candidates times its possible saving raised to power q meets a cutoff. [The threshold search](run.cjs) tries three powers and 27 cutoffs, replaying each trajectory to select minimum development cost at each price. [Selected thresholds](thresholds.json) include development totals without the constant final confirmations.
- The [cached trigram](cache.cjs) adds recency bonuses to a conventional smoothed predictor. It receives the same prior dialogue and prefix, normalizes over eligible completions and independently tunes the same 81 rules. See [the full grid](cachedev.json). This comparison changes the ranker, training exposure and ability to identify earlier own turns. The threshold comparison isolates the timing decision more closely.
- Test replay covers turns 2–6 of 280 dialogues, or 11,294 words. The model sees earlier turns and the already entered lexical prefix. The learned conditions also supply earlier turns of the same alternating speaker as memory. Context is simulated as already available. A writer entering only one conversation cue or saving selected phrases will provide different information. No personal history carries between dialogues.
- The **online** condition holds the fitted weights fixed. After a simulated confirmation it replays up to 32 words of up to 24 characters each under the base fitted policy. For blank and nonblank prefixes separately it accumulates actual simulated return and predicted return, decaying prior sums by 0.85. On the same speaker's next scored turn it multiplies predicted return by (8 + actual sum) / (8 + predicted sum), bounded from 0.5 to 1.65. This adjustment stores four numbers per price. The research logs separately retain the original messages for scoring. The first two scored turns start unadjusted. In these brief conversations, online adjustment increased estimated cost at all five prices. This tests a particular feedback rule with at most two previous updates per person. It provides little information about longer-term personalization.

The replay holds the writer's intention and earlier conversation fixed across policies. It measures the consequences of those choices in a specified simulator. It cannot establish a causal effect on a person's effort, communication speed or preferred phrasing. Real readers can skip menus, scan only part of a list, overlook a match or pay a fixed attention cost for opening a menu.

## Reproduce

From the repository root, rescore [the learned menus](menus.jsonl.gz) and [the cache menus](cache.jsonl.gz) with Python 3.12, assertions enabled. This step uses only the recorded files and [the independent scorer](score.py).

```text
python second_pass/ownwords/timing/score.py
```

For full verification use Node 24.19.0 and the original archive at `second_pass/.cache/turk.zip`, MD5 `c5aaad77983f902f87b70b746982a855`. These commands rebuild the shared input feed and check each fitted artifact, trajectory and score against the supplied files.

```text
python second_pass/ownwords/eval/prepare.py
python second_pass/ownwords/model/train.py --verify
node second_pass/ownwords/eval/fit.cjs --verify
node second_pass/ownwords/timing/fit.cjs --verify
node second_pass/ownwords/timing/run.cjs --verify
node second_pass/ownwords/timing/cache.cjs --verify
python second_pass/ownwords/timing/score.py
```

The timing scripts without `--verify` regenerate the files in this directory. Use `score.py --save` only when intentionally replacing the summary. Keep the logs and evaluation targets out of training and the browser bundle.
