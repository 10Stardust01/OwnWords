# OwnWords · the first-place case

**Lead with a decision a writer can feel.** When a draft misses two words, which single letter is worth entering? A writer should be able to keep the rest of a sentence, spend the next action where it helps and decide exactly what to communicate.

Open the [working keyboard](../second_pass/ownwords/OwnWords.html), choose **Try a repair** and add **c** to the selected **s**. The first proposed message becomes “My schedule is pretty full but maybe sometime this summer?” Two substitutions are visible. Punctuation survives. The writer chooses whether to accept, edit or display it. Identify this as a curated development example with simulated errors, produced by the current local reader. Let a judge try a fresh draft. Use the [demonstration design](DEMONSTRATION_DESIGN.md) for the actual adapted-model comparison.

## What the evidence justifies today

| Claim | Measured evidence | Implication for the next build |
|---|---|---|
| A question can be more useful at one position than another. | [One correct extra letter](../second_pass/ownwords/clarify/README.md) yielded the literal reply among three options on 171/354 multi-error drafts. First marked achieved 145, last marked 163, no extra letter 124. The difference versus last was +2.26 percentage points with a 95% interval of −0.53 to +5.08. | Show last-position and first-position controls. The stronger control leaves top-three superiority uncertain. Include any focus change and pause in the next test. |
| A model's best first guess can be a poor measure of the work left. | In [1,400 simulated replies](../second_pass/ownwords/eval/RESULTS.md), effort ranking reduced actions from 43,724 to 43,041 despite 20 fewer exact lexical replies before fallback. Forcing the first draft then spelling reversed the benefit. The strongest initials policy cost 51.25% more actions than cached completion. | Keep direct entry available. Show every recovery step and compare against the strongest eligible keyboard. A universal initials-first product would discard the strongest evidence. |
| Suggestion frequency matters. | At 0.25 assumed actions per displayed word, [fitted timing](../second_pass/ownwords/timing/README.md) cost 18.53% less than the same ranker's fixed menu. It saved 0.51% against a tuned cache and 0.07% against a tuned threshold on that ranker. The last interval includes zero. | Lead with the reading versus typing trade. The app's selectable profiles expose an assumption. They do not measure fatigue. |
| Strong readers already repair easy mistakes. | [Fresh general assistant contexts](../second_pass/ownwords/general/README.md) recovered 22/24 marked and 23/24 hinted messages literally, versus 5/24 from initials. [Scripted memory reversals](../second_pass/ownwords/eval/RESULTS.md) updated 24/24 repeated phrases after correction, with zero new exact constructions. | Train and evaluate on actual model misses, unfamiliar expressions and preference drift. Report phrase recall and genuine transfer separately. |

These are exploratory local studies. No clinical, hardware, paid-platform, commercial adoption or neural fine-tuning benefit follows from them. No head-to-head victory over [SpeakFaster](https://arxiv.org/pdf/2312.01532) is established. Existing systems already use abbreviations, alternative words and personal context. The distinctive test is whether a reader trained on the consequences of failure changes what a person must do next, under an identical information budget and enforceable writer controls.

## The decisive experiment

Use [the experimental protocol](EXPERIMENT_PROTOCOL.md). Freeze two comparisons before inspecting independent outcomes.

1. **What did the weights acquire?** Give the exact public base and the tested adapted release a fixed common interaction policy, prompt, decoding and candidate budget, memory, retrieval, verification and hardware. Freeze base development outputs before training. Report raw candidates, literal recovery, remaining correction cost and policy decisions. This isolates the effect of replacing the model inside a fixed system.
2. **Does it beat a good alternative in use?** Tune each eligible system independently on development data with comparable effort. Include the strongest prompted unadapted pipeline, a calibrated low-cost keyboard with cache and a strong general reader where reproducible. Compare from the same start to explicit confirmation, including literal spelling and all failures. Separately report a specialist-inspired control if the actual published model is unavailable.

The proposed primary effort score is **C = A + 0.25V**, in assumed action equivalents. A includes actual selections, correction, fallback and confirmation. V counts displayed word exposures. Present the raw components, literal success, wait time and end-to-end time alongside C. Use the paired relative reduction in summed costs, clustering by independent writer or dialogue as predeclared. Never pool the existing lexical and literal protocols.

**Internal promotion target.** On a fresh locked set, require at least 10% lower primary effort than the matched unadapted baseline with the paired 95% interval above zero, plus a win over the tuned low-cost keyboard. Report the separately tuned unadapted comparison even if it reverses the result. Apply all protocol quality, constraint, wait and elapsed-time gates. No displayed lock or rejection violations and no communication without explicit confirmation. Only claim superiority over a named system when that comparison supports it. A missing independent result leaves the claim exploratory. These are internal evidence standards. The organizers provide no published numerical weights or 10% threshold in the reviewed rules.

If the gain disappears with the same policy, describe a system improvement. If a simple cache matches the complete product, lead with the narrower verified repair result and price the trade honestly. If independent performance is poor, diagnose on development cases and reserve a new independent set for the next claim. Retain the original outcome. A specialized claim requires its own prespecified comparison.

## Put five pieces of proof in easy reach

| Official criterion | First thing the judge sees | Underlying proof |
|---|---|---|
| Measurable improvement | Paired end-to-end table with a raw model comparison adjacent | Base and adapted hashes, split, costs, uncertainty, failing cases, scorer and replay command |
| Dataset quality and originality | One trace from a real wrong prediction through a reviewed correction to its unchanged authored answer | [Data design](DATASET_SPECIFICATIONS.md), family counts, accepted share, exclusions, deduplication, split lineage and provenance |
| Real-world applicability | A writer correcting their own imported draft and revoking a phrase | Observed hardware and latency envelope, explicit confirmation, calibration choices and an accurate statement of simulation limits |
| Technical use of Adaption | One chart-backed decision that changed the training distribution, followed by the export comparison | Approved Adaptive Data transformation, Visualize query, row IDs, reconciled counts, recipe change, AutoScientist configuration and checkpoint evidence. A quote alone establishes none of these. |
| Open release | Two pinned public model links and a short path to local inference | [Publication checks](PUBLICATION_PLAN.md), shared payload manifest, clean independent downloads, model card, code revision, licenses and reproducible example |

**Evidence display.** Put a visible label on every view identifying live inference, recorded replay or simulation. Use a short waterfall of letters, menu selections, corrections and confirmation, beside displayed words and elapsed time. Link the same episode ID from the product to the anonymized trace. Pair the curated success with a reproducibly sampled example and a failure. Do not imply that an individual cherry-picked rescue explains an aggregate effect.

## Practical and commercial position

The initial distribution hypothesis is an offline writing component for assistive communication software and specialized input devices. The person writing controls phrasing and memory. A developer integrating the component can inspect latency, disable networking, replace the model and audit every permitted change. The proposed commercial service is device integration, access-profile calibration, maintenance and validation around open weights. Demand, procurement, supported hardware and willingness to pay remain open questions.

A credible next pilot compares the participant's familiar keyboard with the matched new system, counterbalances order and separates copying from self-authored messages. With appropriate consent and review, measure time to writer-approved text, unwanted changes, abandonment, perceived effort, control, privacy and preference after novelty wears off. Permit withdrawal and deletion. Do not retain personal messages by default. Estimate operating cost per successful message from observed device, support and inference costs with an explicit workload and currency. Keep Adaption credits separate from money. A local model's lack of remote calls does not establish zero operating cost.

## Submission controls

The [organizer guide](https://hackculture.io/blog/build-your-own-ai-model-adaptive-intelligence-challenge) confirms individual participation, the platform workflow, both model hubs and the 17 December close. The participant's [captured rules review](../COMPETITION_INTELLIGENCE.md) records **17 December 2026, 11:59 PM**, mandatory post-registration Adaption sign-up through the supplied link and finality upon submission. Use India time for planning and verify the [live portal](https://hackculture.io/hackathons/adaptive-intelligence-challenge) time zone, announcements and fields. The winner announcement on 21 December is later than submission.

- **14 December.** Check eligibility, provenance, baseline, costs and authority. Reserve fresh cases and protect their labels. No launch is authorized by this handover.
- **15–16 December.** Subject to approval, run the [platform sequence](ADAPTION_OPERATIONS.md), freeze and evaluate the release, verify both hubs and rehearse the offline fallback. Aim to finish downloads on 16 December. Recheck any organizer updates.
- **17 December.** The participant checks both public links, short description, project repository, disclosures and supporting evidence against the exact final build. Include the repository even where the FAQ treats it as optional. Submit personally once, retain a receipt and preserve linked revisions.

Follow the [code of conduct](https://hackculture.io/legal/code-of-conduct) on prior use and [participation terms](https://hackculture.io/legal/terms-and-conditions) on automation. Disclose borrowed code, prior work, training sources and the actual assistance used. Describe which design, testing and verification decisions the entrant made. Keep restricted materials and account information private. Weekly activity and social posts are separate from the five final criteria. Spending credits for visibility does not improve the evidence.

**Final copy template.** Replace every bracket with verified values or omit the sentence. “OwnWords helps writers protect the words they chose and spend the next keystroke where it helps. We trained [model and revision] on [accepted correction experiences]. In [N] independent [units], [simulation or study] showed [cost change and interval] against [matched base] and [change] against [tuned keyboard] at [assumptions]. Try a correction, inspect every change and reproduce the result with the released weights.”
