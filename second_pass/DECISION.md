# OwnWords · Second research decision

**13 December 2026. Advance OwnWords, an adaptive communication keyboard, to the next model experiment. Keep MetricWitness as a verified fallback.** This decision supersedes the first recommendation for research priority. It does not establish that a paid training run will work. No competition-ready checkpoint exists.

[Try four recorded examples](demo.html) · [See the measured results](AAC_RESULTS.md) · [Read the build and evaluation plan](BUILD.md) · [Review the first decision](../DECISION.md)

## The capability worth competing on

A writer using gaze or switch input types initials. The system proposes three complete replies. One is close. The writer marks the wrong words. The next suggestions must keep the words the writer approved, respect the letters already entered and avoid repeating rejected replacements. The writer can always take over, spell, undo and decide what to communicate.

For example, a [recorded dialogue](aac/reference.json) asks what to eat. One initial suggestion has the right sentence except for “chinese.” The writer wants “cheeseburgers.” Entering “ch” still fits both. The second model call with those letters alone misses the target. With the rejected draft and wrong position, the target appears in the menu. In another case, no suggestion recovers an unusually spelled word. Preserving literal entry matters even if the system thinks the spelling is unusual.

This is a consequential limit of prediction. The same context and initials can encode several private intentions. Increasing model size cannot uniquely identify what the writer has not communicated. A useful system makes it inexpensive to supply the missing evidence, then respects it. **The model should learn to produce useful, easily corrected suggestions.** The application enforces visible constraints and protects the writer's authority.

The user value is measured in effort per message and time to communicate. The [SpeakFaster study](https://www.nature.com/articles/s41467-024-53873-3) reports 29–60% faster entry for two eye-gaze users relative to their baselines. That is unusually direct evidence that the interaction matters. It is also a high competitive bar. It supplies no estimate of the benefit of OwnWords.

## Why the decision changed

The original selection gave too much credit to a small domain's proof. The 18-function proof remains correct. But a three-question form solves the in-scope problem given truthful responses. A frequency-only alternative averaged 2.416 questions versus 2.335 for the best compact-model controller. The [original experiment](../FEASIBILITY_RESULTS.md) produced no evidence that saving 0.081 questions changes actual analyst work. A fresh general agent already matched 32/32 readings. There is no demonstrated deployment requirement that would make this a compelling trade.

Text entry has a different motivation for local ownership. The writer may be producing private messages throughout the day. Persistent vocabulary, latency, autonomy and the cost of each correction can matter on every turn. These advantages are **hypotheses to measure on a device**. A slow local model would be worse than a simple keyboard. The open task also supplies real authored targets and lawful replay data without manufacturing hidden rules or adding artificial complexity.

## Direct comparison

These are research judgments across the five official criteria. No numerical contest weights were published.

| Direction | Baseline headroom | Adapted data opportunity | Impact | Adaption contribution | Release and main risk |
|---|---|---|---|---|---|
| **OwnWords** | Strong agents miss 20/48 first menus. Recovery works after information is supplied. Open-weight improvement untested | Authentic dialogue, counterfactual edits, rejected spans and verified repair states | Direct effort per utterance. Real user benefit requires a study | Learn from actual errors, trace high-cost misses, compare correction training against current context and memory | Accessible offline replay and open specialist. Existing research is strong, CPU probe weak |
| **Public-benefit change testing** | Both blinded runs found 12/12 reduced historical changes within three tests | Source, version, boundary and affected-group pairs | Highest potential harm reduction if transferable to actual systems | Learn dated dependencies from verified historical fixes | Complex source adjudication. Real upstream execution still absent |
| **Data migration verification** | Credible industry need and frontier test-generation gap. Simple explicit code fixed the local case | Versioned consumer contracts and minimized failing tables | Strongest direct enterprise evidence | Learn where to test next from prior migrations | Reproducible library examples. Full shadow comparison may win |
| **MetricWitness** | 32/32 general-agent pilot, complete fixed form | Excellent exact semantic labels, weak natural transfer evidence | Benefits uncertain relative to a form | Controlled data ablation and exact verification | Strongest finite proof and lowest release uncertainty |
| **Accessible transit disruption review** | Real disruption and spatial difficulty. Residual text-extraction gap unmeasured | Versioned alerts, step-free graph edits, restoration | Potentially high where structured feeds omit information | Learn agency-specific language and expired exceptions | Paired text-to-route evidence and rights unresolved |

- [Public-benefit investigation](RULE_CHANGE.md). [GAO](https://www.gao.gov/products/gao-24-106883) documents the real consequences of confusing individual and household review. [A recent PolicyEngine study](https://arxiv.org/abs/2612.04685) reports three integration errors in 20 agent runs. Our reductions supplied precisely the information an actual analyst may struggle to extract. The problem worth revisiting is finding the affected populations **before** the fix is known. A demonstration of errors in an open simulator would not establish harm to actual recipients.
- [Migration investigation](EVOLVING_WORK.md). [Spotify](https://engineering.atspotify.com/2026/4/background-coding-agents-dataset-migrations-honk-part-4) describes roughly 1,800 affected pipelines. [Req2Test-Bench](https://arxiv.org/html/2610.36584v1) shows a large difference between tests that pass and tests that detect all reference mutations. Our pandas example shows why aggregate checks can miss a change. It also shows that a conventional code change can solve it. Promote this if real cross-release failures survive documented migration checks and shadow comparisons.
- [Field investigation](FIELD_RESEARCH.md). A transit closure can invalidate an otherwise accessible journey. A deterministic route solver should handle the graph. A text model must show incremental value beyond [structured alerts](https://gtfs.org/documentation/realtime/feed-entities/service-alerts/).
- **Other high-upside directions.** [InterA11y](https://arxiv.org/abs/2610.39488) reports 79% interactive accessibility error recall and a substantial harness benefit. [A diary-based computer-use evaluation](https://arxiv.org/abs/2612.07780) reports the best tested agent completed 52.5% of participant commands. This is a serious weakness, but reproducing real accessible workflows and measuring independent user success require different data. [Optimization-model research](https://arxiv.org/abs/2611.33351) finds feasible yet wrong solutions persist. [OptArgus](https://arxiv.org/abs/2605.11738) already audits consistency, leaving a narrower opportunity around evolving constraints. [Scientific review research](https://arxiv.org/abs/2611.17052) finds model- and domain-dependent detection of planted errors. Scientific auditing would need qualified verification and low false-positive rates. None of these results measures AAC performance.

## The strongest case against OwnWords

[SpeakFaster](https://arxiv.org/pdf/2312.01532) already handles initials, added letters and correction of near misses. [SPICA](https://cse.buffalo.edu/tech-reports/2026-27.pdf) already uses personal context. [Bahmani and Vertanen](https://aclanthology.org/2026.winlp-main.11/) found long recent context provided the largest personalization gain in their typing study and weight updates added relatively little. A prompted model with good interaction design may capture most of the value. Fewer simulated selections can still leave a person slower, fatigued or unhappy with how the system represents them. See [text-entry reflections](https://www.pokristensson.com/pubs/WallerEtAlCACM2025.pdf) and [work on imperfect simulated users](https://pokristensson.com/pubs/YangKristenssonMobileHCI2023.pdf).

The defensible research contribution is an **open, cost-sensitive comparison of how well models recover from mistakes**. It includes matched wrong drafts, word-level exclusions, user-controlled edits, adverse memory changes and a comparison of learned repair with simple decoding controls. A candidate can be less likely to be perfect yet cheaper to correct. There is no claim to have invented abbreviation expansion, conversational memory, cost-based ranking or a first-in-field keyboard.

## What we learned by running it

| Result | Interpretation |
|---|---|
| Strong general agents solved 28/48 first menus. With marked words and the rejected draft, 43/48. With one extra letter at each error, 46/48 | Newly supplied evidence is valuable. These figures are normalized top-three coverage, not raw final accuracy or improvement from training |
| 572 vs 573 simulated selections for those two repair methods | Exact-match ranking and effort ranking differ. A clairvoyant router saves at most 38 more actions over the cheaper fixed arm here |
| With identical extra letters, omitting the rejected draft reached 44/48 and used 588 actions | Only 15 additional selections saved by explicit draft feedback. Paired interval −40 to +71. Test deterministic reject-and-refill first |
| A cached keyboard saved 650 actions over 1,400 replies. Partner-only mentions already saved 533 | Short-term context helps. No evidence of persistent user learning |
| Local learned ranking saved 1,029 actions when ordered by spelling savings instead of probability. The complete word-by-word interface still lost to the cached keyboard | Reject that interface. Compare the end-to-end workflow |
| Qwen3.5 2B Q4 recovered 1/20 missed phrases with two-letter clues, lexical control 3/20, reasoning agent 18/20 | Failed local configuration, substantial gap and a serious risk. Never use zero initial matches as a headline gain |
| 12,788 candidate training states from 859 train dialogues | Feasible construction. The deliberately cheap draft generator makes too many mistakes. Regenerate realistic misses before training |

[Evidence and qualifications](AAC_RESULTS.md). All agents were from this assistant environment. There was no matched comparison across ChatGPT, Claude, Gemini or Cursor, no real AAC user test, no hosted inference and no measured fine-tuning advantage. A high-powered model could run this workflow today. The question is whether a locally deployable model can make it effective without ongoing external access to the writer's conversations.

## Where learning belongs

1. **Portable weights** learn how to infer likely completions from sparse cues, repair only the disputed spans and offer useful alternatives on new phrases. Train from independently known targets and replayed base failures.
2. **Private local memory** tracks explicitly approved vocabulary, speaker context, corrections and revocations. Keep it separate from public weights. An old preference must lose to current input.
3. **Executable verification** enforces locked words, prefixes, rejected choices and revision order. A verifier can reject contradictions. Only the writer can confirm meaning.
4. **Experience across releases** turns verified, permitted misses into new training cases. Evaluate cold transfer, same-context improvement, retention after change and behavior after reset separately.

The [Adaption investigation](CONTINUOUS_LEARNING.md) found documented asynchronous memory and hosted tool discovery under the self-improvement setting. It found no public guarantee that a request trains the model, that learned runtime changes are exportable, or that the chosen checkpoint can be a stack. The [Cloudflare case](https://adaptionlabs.ai/blog/cloudflare-and-adaption-self-improving-intelligence-for-optimized-inference) optimized a serving harness. The [DejaVuBench study](https://arxiv.org/abs/2612.10884) cautions that accumulated memory does not consistently beat restarts. Give repeated attempts, explicit retrieval and a local ledger the same budgets.

## Decision gate and next use of resources

**First, test a healthy base and a conventional keyboard on untouched material.** Use current trainable 2B and 4B configurations with verified generation and consider 9B if quality and device constraints warrant it. Preserve raw text. Create new held-out conditions and log actual response latency. Collect on-policy mistakes. Use Adaptive Data to vary plausible negative drafts, Visualize to identify expensive failures, AutoScientist for a verified matched run and independent evaluation of the exact open release. Publish both required model artifacts only after approval and clean reload. See the [implementation plan](BUILD.md).

Our proposed go criterion is at least 10% lower total effort versus the strongest eligible untuned pipeline on independent data, with a paired interval above zero, superiority to a good cached keyboard at credible access costs and no locked-word changes displayed. This is a research threshold. There are no published numerical judging weights. If retrieval or constraint decoding wins, report it. If no reliable compact base can be established, preserve the research and prefer a verified alternative over a weak training comparison.

**No credits spent.** The first snapshot showed 1,250 credits. Current order costs, time to export and publication permissions remain unverified. Do not launch against the illustrative budget. Recheck signed-in rules, solo ownership, AI-use and reuse disclosure, licenses and immutable submission requirements. The supplied deadline is December 17, 2026 at 11:59 PM. This is a research handoff, not an entry or authorization to submit.
