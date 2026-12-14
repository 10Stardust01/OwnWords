# MetricWitness · Final research decision

**Recommendation on 13 December 2026** — build a compact, open-weight reader for **changes to business metrics**. Start with recurring support reports. Give the reader the original definition, active policy and an informal change request. It must recover what is specified, what was superseded and what is still unresolved. Compile its proposal into executable tests that show when an apparent wording change would alter the report.

**Decision status** — proceed to independent data collection and a matched base preflight. Reserve the training decision for the first verified quote and development results. [Try the offline example](demo.html) or [inspect the experiments](FEASIBILITY_RESULTS.md). The pilot is working. The adapted model, blind evaluation and open releases remain future work.

## The demonstration

A team counts any ticket that was ever solved. Someone proposes counting only tickets whose latest state is solved. The note ends with “We voted that change down.” Change the last word to “through.”

Today every solved ticket stayed solved. Both definitions give the same answer. The model has to understand the amendment even though today’s output supplies no learning signal. Show one ticket solved on Monday and reopened on Tuesday. The old rule counts one. The new rule counts zero. The pilot's named-field Qwen reader chose the old definition both times. If the adapted reader distinguishes them on fresh examples, the audience can see exactly what changed. If it fails, the example belongs in error analysis.

The user gets a draft definition, evidence of what remains uncertain and executable regression cases. A one-time number may be answerable even when a reusable rule needs clarification. A governed catalog should answer unchanged, known metrics directly. The value of the reader is in interpreting changes and disputed conventions before the catalog is updated.

## What we can defend

1. **A measurable learning target.** Preserve the set of meanings licensed by the text, including scope, defaults, omissions, status, authorship and temporal order. An unapplied suggestion and an approved revision must be distinguishable. Rewording that changes nothing should preserve all behaviors. A learned model proposes these semantics. A deterministic program computes counts, identifies equivalent rules and chooses diagnostic cases.
2. **A paired dataset and experiment.** Cross meaningful edits with irrelevant edits, current agreement with future divergence, and one-off versus recurring use. Score interpretation equality, wrong commitments, amendment mistakes and final outcomes after a bounded dialogue. Hold the reader interface and checker constant. This isolates errors that ordinary execution on one database would miss.
3. **A checkable finite result.** The prototype's 24 definitions collapse to 18 functions on all valid logs. Every inequivalent pair separates in at most two rows. Exactly three three-row questions suffice in the worst case, and two cannot suffice. See [proof and assumptions](ALGORITHMS.md). This guarantee is for a declared grammar and truthful responses. It is neither a proof that prose is understood nor a guarantee for general SQL.
4. **A way to measure what learning adds.** Compare a fast policy that trusts the reader to a controller that keeps every possible meaning until direct answers distinguish them. In the latter, a wrong model can cost extra questions without removing the truth. This creates a falsifiable efficiency study independent of the primary model-accuracy result.

## Why this project wins the internal comparison

[Eight candidates](CANDIDATE_ANALYSIS.md) were compared. The runner-up is a compiler for amendments to operational constraints, where a wrong edit can leave the same optimal schedule. Its English labels and independent solver formulations require substantial verification. Scientific probe selection has stronger mathematical upside if genuine instrument logs exist. Incident recovery has high potential impact but requires valid intervention outcomes and reliable resets. MetricWitness already has a working small-model probe, an exact alternative and a reproducible failure that is easy to explain.

The concept preserves the useful parts of ORACLE, NEXUS and EVOLVE. Competing hypotheses become executable meanings. A simulator becomes an exhaustively enumerated set of legal histories. Development failures become candidates for independently verified revisions of the training data. Each part can be removed and measured.

[Prior art](PRIOR_ART.md) rules out broad novelty claims. [AskWise](https://arxiv.org/abs/2611.27474) already examines interpretations that agree until a record changes. [AIR](https://aclanthology.org/2026.emnlp-main.2446/) already checks alternative interpretations by execution. [IntentRL](https://huggingface.co/irisaparina/IntentRL-Ambig-Text2SQL-4B) already trains compact ambiguity-aware models. [Distilled test suites](https://arxiv.org/abs/2010.02840) and [ParSEval](https://doi.org/10.14778/3827998.3828137) expose SQL errors hidden on a single instance. The defensible contribution is the particular dataset, exact bounded specification, revision controls, paired scope test and measurement of how much the released reader adds to a shared checker. Do not claim priority or state of the art.

## Strongest objections and what would change the decision

**A strong assistant can already do this.** A fresh-context reasoning agent matched 32/32 labels in one batch. ChatGPT, Claude, Gemini and Cursor can potentially implement or use similar reasoning and tools. They have not all been evaluated. We are testing whether a much smaller, independently deployable model can recover the behavior under a constrained inference budget. Potential benefits are local control, repeatability and small-model economics. Measure these before claiming them. If an available prompted model meets the required quality at lower total cost, use it.

**A form might be better.** Three example questions identify every in-scope definition with truthful answers. Current Qwen predictions are unsafe to trust. A no-text frequency prior uses 2.416 questions and the best Qwen-guided controller uses 2.335 on the challenge. A saving of 0.081 questions cannot justify deployment by itself. The higher-value test is whether a reader converts existing amendment notes into a correct contract without re-entering the whole definition. Measure review time against the form. Keep a no-model option.

**The grammar may be too small or artificial.** Test on independently written amendments, including rejected changes and changed local policies. Verify how often real requests fall outside the grammar. If externally meaningful coverage is low, extend the catalog with first versus last selection, status transitions and actor-specific filtering. Label extensions as bounded until proved. Do not enlarge the grammar just to depress the baseline.

**Adaption already improves models and agents.** Its services can generate, refine, tune and serve selected models. They do not supply this metric grammar, licensed business language, independent equivalence proof, counterfactual benchmark or evidence of transfer. Use the platform to investigate a dataset intervention. A gain in a hosted harness is separate from a gain in downloaded weights.

## Evidence so far

| Local result | Interpretation |
|---|---|
| 19,680 Python vs SQLite checks, all agree | The execution layer is testable and cheap |
| 1,600 seeds. Lexical rules 100% on controlled cases, 0.42% on deliberately rephrased cases | A template split would be misleading |
| 256 local Qwen3.5 2B Q4 calls across 32 public pilot cases and five configurations | Named fields recover 4/32 exact sets. Four separate calls recover 3/32 and give the best Qwen two-answer outcome at 62.5% |
| Blinded general agent 32/32 in a batch | Strong evidence against a frontier capability-gap pitch. Different budget, context and model |
| Adaptive controller averages 2.556 questions on a uniform population | Formal reference for a restricted response channel, separate from the actual challenge mixture |

These are exploratory results from an assistant-authored pilot. The small quantization is not a matched training checkpoint. No real customer data, empirical human effort reduction, training lift or judge outcome is established. [Full observations, raw inputs, costs and replay](FEASIBILITY_RESULTS.md).

## How the entry should satisfy the five criteria

| Official criterion | Deliverable and decision |
|---|---|
| Improvement over baseline | Same revision, tools and budget, independent held-out groups, paired interval. Aim for ≥10 points exact behavioral set improvement and report incorrect commitments even if they rise |
| Original adapted data | Versioned revision quartets, semantic labels, accepted and rejected Adaptive Data rewrites, separate natural transfer cases |
| Applicability | Analyst workflow for one-time answers and recurring definitions, regression cards, measured review effort and form comparison |
| Technical implementation | Use Visualize to locate an actual train-data issue, Adaptive Data to change coverage under verification, AutoScientist to train, and independent replay to measure what survived export |
| Open release | Reloadable weights on both Hugging Face and Kaggle, model card, hashes, data lineage, environment, public scripts and immutable results |

## Operating decision

The [connected account](evidence/platform.json) showed 1,250 available credits. An estimate-only 100-row Invent request quoted 10. The actual adaptation and training prices are unknown. [Budget](CREDIT_BUDGET.md) proposes 150 for data and analysis, 650 for the primary run, 250 conditional follow-up, 25 for inference and 175 reserve. These are internal ceilings only. Start with 2B and 4B feasibility, promote 9B if quality and deployment justify it, and use larger models as comparators where feasible. Confirm export and release feasibility before committing. No credits spent.

**Next implementation order**

1. Participant checks signed-in notices, use of AI tools, referral status and publication access. Private Edge access was unavailable. The public rules require individual original work and reuse disclosure. No unqualified AI permission was established. [Competition review](COMPETITION_INTELLIGENCE.md).
2. Data assistant builds 50 fresh roots and the participant independently reviews ambiguous cases. Evaluation assistant freezes templates, novel groups and one-request-at-a-time base probes. Release assistant verifies a clean base load and schema. [Dataset contract](DATASET_DESIGN.md) and [architecture](ARCHITECTURE.md).
3. Compare decomposed prompting, retrieval, named outputs and direct forms on fresh dev. Lock the test and run matched base predictions before training. [Protocol](EXPERIMENT_PROTOCOL.md).
4. With approval, one Adaption operator runs a narrowly quoted rewrite canary and Visualize audit, then obtains the actual training order for verified data. Train only inside the approved cap. Export and score the exact release. [Platform findings](ADAPTION_CAPABILITIES.md).
5. Use the [dated execution plan and submission checklist](EXECUTION_PLAN.md). Target release verification December 16 and manual submission December 17 before the displayed 11:59 PM close. Confirm time zone and final notices. The submission is irreversible.

Approval remains necessary for credit use, chargeable operations, purchase, credential provisioning, external uploads and publication. The entrant should make the final submission personally. This research package is ready for implementation and includes a working proof of concept. It is not an eligible trained-model submission yet.
