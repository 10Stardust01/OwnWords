# OwnWords · learning which intervention is worth the writer's effort

**Goal.** Given the writer's current evidence, choose a small set of actions that can help them reach their own literal message with low input, inspection and correction costs. An intended message exists outside the model. The writer can reject every offer. Reaching an exact phrase in a simulator and achieving successful communication for a person are different outcomes.

## What advances the project

[SpeakFaster](https://arxiv.org/pdf/2312.01532) couples contextual abbreviation expansion with KeywordAE and FillMask. It supports spelling partial keywords, replacing several errors in sequence and switching from expansion to targeted repair. Its simulation includes strategies based on the number of errors and incremental spelling at the first wrong word. The [published study](https://www.nature.com/articles/s41467-024-53873-3) reports real gains for two eye-gaze writers. [Team Gleason's repository](https://github.com/TeamGleason/SpeakFaster) describes gaze editing and personal context. Its code and contributed data have distinct terms. We used neither as training material. No equivalent pretrained checkpoint, hardware setup or head-to-head replication is claimed.

[SPICA](https://cse.buffalo.edu/tech-reports/2026-27.pdf) explores personal context. [Bahmani and Vertanen](https://aclanthology.org/2026.winlp-main.11/) give a practical reason to compare weight adaptation with long recent history. [A cost–benefit study of suggestion interaction](https://research.google/pubs/a-costbenefit-study-of-text-entry-suggestion-interaction/) found that fewer keyboard actions can coexist with slower entry. Prior work establishes substantial precedent for all three ideas.

Our contribution is a reproducible combination of decisions. **Which drafts leave cheap mistakes? Which word should receive the next letter? When is a suggestion worth reading now?** We can replace the generator while keeping those decisions, the writer's exact constraints and the evaluation separately inspectable. The public data and counterfactual traces let another team try a better answer. There is no priority claim over information gain, constrained decoding, coverage or dynamic programming.

## 1 · Preserve evidence across edits

At revision t keep a literal template, one current token per word, a set of marked positions, a prefix per mark and earlier rejected tokens at those positions. [Writer](policy.js) translates this into the decoder interface. The permissible set consists of strings satisfying all of the following.

- Unmarked words match exactly. Every marked word begins with its active prefix and differs from the current and previously rejected tokens at that slot. Case and apostrophe normalization apply only to prefix and exclusion comparisons.
- Word count, punctuation and spacing match the template. The editor mechanically restores separators. It displays each changed word and asks the writer to choose. Direct spelling, undo, removing a mark and leaving guided mode are deliberate overrides. Switching out with unresolved marks requires a separate choice.
- A final display requires **Review** and **Show this message**. There is no background transport or speech. A high score cannot authorize a message.

This is the reusable part of MetricWitness. In the earlier problem a finite hypothesis set could be exhaustively tested. Here the true intent can be absent from every beam. A constraint-compatible sentence may be profoundly wrong. Preserve the full-text route even when a feasible candidate exists.

## 2 · Rank by recoverable work

Let y range over possible replies and let d be an offered draft. Give each word j a weight b(y,j) = 2 + max(0, length(yⱼ) − supplied lettersⱼ). Approximate its saved editing work by g(d,y) = Σⱼ b(y,j) 1[dⱼ = yⱼ]. For a set S the estimated utility is

    F(S) = Σᵧ q(y) max({0} ∪ {g(d,y) for d in S}).

[The decoder](model/engine.js) uses smoothed forward and backward trigram scores, a recency cache and exact saved wording. It forms relative masses over up to 24 candidates. At each step it adds the draft with maximum incremental utility. Given fixed nonnegative masses and gains, adding d contributes Σᵧ q(y) max(0, g(d,y) − previous best). The previous best cannot decrease as S grows. This proves diminishing returns and monotonicity. At cardinality k, the residual optimality gap shrinks by at least a 1/k fraction at each greedy step, yielding a bound of 1 − (1 − 1/k)^k for this surrogate. It excludes beam omissions, reading burden, imperfect selection and later edits. The writer simulation uses word mismatch counts for initial choice and charges actual recovery operations separately.

**Why accuracy can mislead.** Suppose a token is “bus” with probability 0.6 and “bicycle” with probability 0.4. Both start with b. If a wrong choice requires an extra two actions and the untyped suffix, choosing “bus” costs 0.4 × 8 = 3.2 expected additional actions. Choosing “bicycle” costs 0.6 × 4 = 2.4. This illustrative calculation depends on the repair mechanism.

On [1,400 actual logged replies](eval/RESULTS.md), changing only ranking in an initials-and-repair policy lowered first-draft word accuracy by 0.56 percentage points and produced 20 fewer exact normalized messages before spelling. Yet it saved 683 simulated actions. Choosing the closest of three improved aggregate first-round word coverage. A forced first-choice spelling-only comparison reversed the benefit. Keeping the narrowest claim matters. The best initials policy still lost by 51.25% to cached word entry on actions. Keep initials optional for saved expressions and sparse starts.

## 3 · Spend a single extra letter where it distinguishes alternatives

Let D be a random candidate from the feasible slate of up to 12 distinct replies and Zⱼ its next letter at marked slot j, with end of word as a possible value. Zⱼ is deterministic given D. Therefore I(D, Zⱼ) = H(Zⱼ). [Clarify](clarify/README.md) computes the discrete entropy for each mark and preselects the most informative one. The control changes only the target of the next optional keystroke. A writer can switch slots or ignore it. It abstains after an extended prefix, when no split exists or when fewer than two words are marked. The UI highlights replacements and preserves other words after selection.

[Top-three literal recovery](clarify/results.json) among 354 multi-error test drafts rose from 124 without a hint to 145 at the first position, 163 at the last and 171 with this decision. One correct next letter was supplied at the selected position. Against the stronger last-position rule the top-one gain was 2.82 percentage points [0.52, 5.34] and the top-three gain was 2.26 [−0.53, 5.08]. This was a secondary comparison on previously explored material. Context includes all prior turns during replay. The app accepts one context turn. Mark positions were simulated.

[Switch sensitivity](clarify/sensitivity.cjs) finds that the target changed on 141 drafts versus the last mark. At top three there were 17 wins and nine losses. If each target change costs one action and each miss has the same fallback cost, the eight net recoveries must save 141 / 8 = 17.625 actions per avoided miss just to break even. The UI preselects the hint target without an extra tap. Cognitive switching remains unmeasured. A better future question would minimize an empirically estimated downstream correction cost directly.

## 4 · Learn when to wait

For each prefix and candidate w, forecast its incremental value if the writer could instead type one letter and benefit from later menus. Under exact selection the immediate cost of a menu S is 1 + c|S| plus the remaining cost on misses. Thus displaying w is useful when

    E[1{w is intended} × later cost after one more letter | current evidence] > c.

The [fitted policy](timing/README.md) learns this quantity from whole spelling trajectories with a log link and backward replay. It can output zero choices. It also charges for the final-letter prefix and one-letter targets. The earlier protocol charged only for consulted opportunities. Never combine these estimates. Price c is a writer-selected preference expressed as assumed effort per displayed word, not a sensor measurement.

At c = 0.25 the policy trades 6,022 extra actions for 58,433 fewer displayed words compared with the same ranker always showing its eligible menu. Effort falls 18.53%. A retuned cache recovers nearly all of this. The remaining benefit is 0.51%. An equally tuned threshold on the same ranker is within 0.07%. The study supports selectable restraint. It does not establish a need for a complex controller in every setting.

## 5 · Learn across visits without guessing identity

- **Expression memory.** A writer explicitly saves a phrase. The browser retains up to 100, preferring recent compatible expressions. Prefer changes recency and Forget removes an item. Repeated forms differing in punctuation are kept in the library. The most recent normalized form enters the beam. In the [24 scripted change orders](eval/RESULTS.md) every unannounced change initially failed, every supplied correction switched the next matching first choice, and no novel full phrase matched. That demonstrates controlled recall and reversal. It cannot establish general personal language acquisition.
- **Observed feedback.** For each cue-length group, update kept count h and confirmed count n as h ← 0.88h + 1{exact draft kept}, n ← 0.88n + 1. A shrunk estimate (h + 3p₀)/(n + 3) with heuristic priors 0.53, 0.28 or 0.10 informs a prompt when the estimated saving exceeds the chosen review cost. Only approved retention persists counts. This advisory heuristic sees selection-biased outcomes. It has no verified causal benefit.
- **Experimental replay.** Recomputing a personal correction factor from one or two earlier turns slightly increased simulated cost at all five prices. It remains in [offline trials](timing/run.cjs) only. The product uses the fitted policy for the selected profile. Personal history never silently updates the count model or trains a neural model.

## 6 · What a neural adaptation must earn

[Blinded agents](general/README.md) achieved 22/24 marked and 23/24 hinted literal recoveries. They achieved 5/24 from initials alone. The conclusion is clear for these probes. Generic reasoning is already strong when enough information is supplied. A cold reader also cannot resolve two writers with identical evidence and different intentions reliably. The information deficit must be handled by reversible user evidence, regardless of model size. [Matched local exports](matched/README.md) show uncertain gains from ordinary conversational context alone.

Train a compact reader to place the writer's intended correction among a small set of verified candidates, including plausible actual first-pass misses, unfamiliar expressions and negation. Hold the interface, tool access and feedback budget constant across unadapted and adapted checkpoints. Freeze a genuinely new evaluation with labels isolated before training. Measure literal success, selections, inspection, failed repairs and delayed response separately. Compare identical approved memories and separate clean restarts. Obtain consent before testing with people and let each participant choose and revoke wording. The 10% internal action target in the [earlier design](../BUILD.md) remains unachieved against the strongest eligible baseline. The current results justify this experiment, not a claim that neural adaptation is necessary or already successful.
