# When is the extra letter worth asking for?

**New diagnostic for this handover.** We can now replay every eligible one-letter question, including the ones the earlier controller did not ask. A simple rule found on development data used **264 questions instead of 354**. It saved 39 simulated input actions at equal display count versus always asking at the most informative slot. Four fewer replies appeared verbatim among three options. A ridge model did not establish a better trade. Keep this inexpensive rule as a required comparator. A question's information content alone does not measure the work it saves.

## Design

Use the unchanged [public English task](../../second_pass/ownwords/data/DATASET_CARD.md) and [original clarification study](../../second_pass/ownwords/clarify/README.md). Restrict to multiple marked errors. [Branch generator](branches.cjs) builds observable features for each eligible action from the 12 legal drafts before reading two-letter clues. It evaluates the top three after **each** possible slot gets its correct next letter and retains the original no-letter slate. [Scorer](replay.py) checks earlier arms against archived predictions and all proposals against the literal template, prefixes and exclusions. No test answer enters the selector. This is retrospective and the split was previously examined. One cannot reconstruct unchosen human behavior by replaying typed letters.

For unresolved words the literal path takes one targeting and one commit action plus backspaces to the longest exact common prefix of the entered and intended tokens and typing of the remaining characters. Start with the draft initial. An answer costs one action and appends the supplied lowercased second letter to its prefix, including on fallback. A proposed repair costs one selection plus this same path for each wrong slot, using retained prefixes. The simulated writer takes the cheapest feasible displayed option or declines all. Charge c for each changed word in every option displayed. All policies start **after** marking, so prior typing, earlier decisions, initial inspection and final review are outside this diagnostic. It measures one conditional step with perfect cooperation. It cannot estimate end-to-end costs or human speed.

[Fit](replay.py) uses 348 development cases. For each candidate question or immediate offer regress literal cost minus realized cost on 18 features plus an unpenalized intercept. Features cover count of marks and words, beam concentration, slot position, rejected length, next-letter and word entropy, expected length and context overlap. Standardize on dev. Weight each row inversely by actions available for its case and add 20 times the squared slope norm. At inference choose maximum predicted saving including zero for spelling. Compare a 48-rule grid using minimum entropy in {0, .25, .5, .75, 1, 1.5, 2, 4} bits and switching margin in {0, .25, .5, 1, 2, 4}. Select by summed dev effort, then lower thresholds. This additional control was chosen after inspecting initial results and is exploratory.

## Results over 354 drafts in 199 test dialogues

| Decision | c = 0 | c = .25 | c = .25 with one action to change target from last |
|---|---:|---:|---:|
| Spell all marked slots | 4,014 | 4,014 | 4,014 |
| Offer immediately | 2,066 | 2,675.75 | 2,675.75 |
| First mark | 2,131 | 2,740.75 | 3,094.75 |
| Last mark | 2,025 | 2,634.75 | 2,634.75 |
| Highest entropy | 1,960 | 2,569.75 | 2,710.75 |
| Dev-selected simple rule | **1,921** | **2,530.75** | 2,591.75 |
| Fitted policy | 1,959 | 2,569.75 | **2,588.75** |
| Hindsight minimum, unattainable | 1,640 | 2,215 | 2,265.75 |

At c = .25 with no focus surcharge, the simple rule changes position only if the best slot exceeds the last by **more than 0.25 bits**. It asks when the selected slot has at least **1 bit**. The fitted policy tied entropy in cost while differing on 158 actions. Relative to the simple rule the fitted improvement was −1.54% [−3.69, 0.46]. Under a one-action focus surcharge it beat entropy by 4.50% [2.22, 6.70] but the grid chose to remain at the last slot with the one-bit floor. The fitted advantage over this comparator was only 0.12% [−1.76, 1.94]. Each price was refit on development. Intervals use 5,000 paired resamples of test dialogue groups, seed 2041. All menu arms showed 2,439 changed words at zero focus surcharge. Varying reading price alone gives limited discrimination here. The oracle uses the hidden target and is a ceiling within the enumerated actions, never a deployable model.

**Design consequence.** Build a better proposal distribution and retain the writer's supplied letter through fallback. Give the learned policy a chance to displace this rule only when the exported reader changes the economics. Estimate focus cost separately by access mode. Re-estimate every threshold on train-side development data when changing the reader.

Run from archive root. The first command regenerates all branch logs in memory. The second refits the tiny selector and checks every reported decision, including fitted coefficients and costs. Node 24.19.0 and Python 3.12 are sufficient. [Results](results.json) include choices, parameters and metrics.

~~~text
node handover/study/branches.cjs --verify
python -B handover/study/replay.py
~~~
