# Can examples that separate two rules protect public services?

**Verdict.** This is the strongest reuse of MetricWitness's mathematics. It has a powerful demand signal. The simplified case-generation task failed our selection test. Two blinded reasoning runs solved all 12 examples with three probes each. Keep the source-to-test version as a challenger. Only promote it upon evidence that models miss material cases when interpreting real, sometimes conflicting source documents and implementation dependencies.

## What actually went wrong

The [US Government Accountability Office](https://www.gao.gov/products/gao-24-106883) reports CMS's estimate of about 420,000 eligible people losing coverage in the Medicaid unwinding when reviews were performed at the household level instead of individually. That finding concerns administrative process and systems. It does not attribute those losses to an AI model. [CMS guidance](https://www.medicaid.gov/sites/default/files/2024-11/cib11262024.pdf) makes clear why this unit of analysis matters. A minimal witness needs a mixed household in which evidence supports renewal for one person but further information is needed for another. A single-person test cannot separate those implementations. [GAO's FAFSA review](https://www.gao.gov/products/gao-25-107396) separately found deficiencies in tracing tests back to requirements.

A possible customer is an analyst testing a benefits engine or assessing differences in a policy simulator before a release. They need a dated rule, a precise test and the reason a revision changes the answer. Never apply the prototype to people. The examples below measure software differences. The open-source simulator is not a state agency's adjudication system, and its reference values are not legal determinations.

## Evidence for headroom, evidence against

- [Thapa, December 2026](https://arxiv.org/abs/2612.04685) examined 101 changes to dated SNAP values in one open codebase. Seventy-two affected an already active period. Twenty Claude Code runs with Sonnet 5.5 on ten changes produced three integration errors but did not damage earlier months. Two errors surfaced only through maintainer tests. A rule read through a fixed date can bypass a correctly versioned table. This is more persuasive than a made-up outdated-rate puzzle. The study has a [replication package](https://doi.org/10.5281/zenodo.24406575) which we did not rerun.
- [Req2Test-Bench](https://arxiv.org/html/2610.36584v1) reports Codex CLI with GPT-6 Sol matching all reference mutant detections on 31.3% of requirement tasks. Those mutants are a proxy and the paper reports substantial ambiguity. A [study of fault-enforcing tests](https://arxiv.org/abs/2610.11835) shows the risk of locking in actual defects by trusting existing behavior. In contrast [ADAPT](https://arxiv.org/abs/2611.16114) achieved 89.9% fail-to-pass on visible patches with GPT-5-mini. Distinguish pre-fix test design from reproducing an already specified change.
- [PolicyBench](https://www.policyengine.org/us/research/introducing-policybench) reports 80.3% resource-weighted exact agreement for GPT-5.5 without tools against a simulator. Most reference cells were zero. This neither validates the simulator legally nor measures finding bugs.
- [IBM's test-generation work](https://research.ibm.com/publications/an-llm-agentic-approach-for-legal-critical-software-a-case-study-for-tax-prep-software) already combines tax specifications, model-generated comparative tests and counterexamples. [PolicyEngine's contribution instructions](https://github.com/PolicyEngine/policyengine-us/blob/main/CLAUDE.md) require parity work and [Axiom](https://api.axiom.org/docs/validation) tracks independent coverage and comparison. [PolicyEngine review #12482](https://github.com/PolicyEngine/policyengine-us/pull/12482) itself adds tests at dates and boundaries missed in three previous changes. The value would be catching genuinely new errors before a fix, with traceable evidence and a lower review burden. An agent generating happy-path test rows is undifferentiated.

## What was run

We read public PolicyEngine-US pull request descriptions and code differences using GitHub. From 16 inspected changes we selected 12 amenable to small, transparent reductions, including historical corrections, alternate schedules, family relationships and an ended pathway. This purposive sample excludes complex full-engine behavior. [Sources, paths and merge times](pilot/episodes.json). The retained fixtures are independently written reductions. We did **not** install, execute or validate the upstream snapshots, reuse personal data or adjudicate current law. The old and new functions in [audit.py](pilot/audit.py) are our reconstructions. They operate within the stated grid only. Treat the intended contract as given. Some downstream requirements and possible interpretations were deliberately removed by that reduction.

| Source change | Modeled slice | What must differ |
|---|---|---|
| [10876](https://github.com/PolicyEngine/policyengine-us/pull/10876) | Supplement | Applying a floor too early |
| [11244](https://github.com/PolicyEngine/policyengine-us/pull/11244) | Net | Applying a gate to a previously exempt modeled subgroup |
| [11362](https://github.com/PolicyEngine/policyengine-us/pull/11362) | Sunset | The same gateway later ends, even with zero resources |
| [11885](https://github.com/PolicyEngine/policyengine-us/pull/11885) | Parents | Removing an inappropriate single-parent proxy |
| [11902](https://github.com/PolicyEngine/policyengine-us/pull/11902) | Premium | Revised tiers for a capped family payment |
| [11988](https://github.com/PolicyEngine/policyengine-us/pull/11988) | Cooling | Season selection instead of subtracting one award from the other |
| [11952](https://github.com/PolicyEngine/policyengine-us/pull/11952) | Reset | Two published loan fixtures on opposite sides of a schedule boundary |
| [11957](https://github.com/PolicyEngine/policyengine-us/pull/11957) | Infant | Iowa dated threshold only, not the full annual model |
| [11958](https://github.com/PolicyEngine/policyengine-us/pull/11958) | Separate | Schedule selection for spouses living apart |
| [12044](https://github.com/PolicyEngine/policyengine-us/pull/12044) | Link | A co-resident parent linked outside tax dependency |
| [12301](https://github.com/PolicyEngine/policyengine-us/pull/12301) | Season | A one-person limit changes during an operating season |
| [12469](https://github.com/PolicyEngine/policyengine-us/pull/12469) | Enhancement | A specific care fixture distinguishes two rate categories |

Two fresh-context agents of the same reasoning family received the [revised requirements and domains](pilot/requirements.txt) in a single batch each, without the previous behavior or corrections. The [first](pilot/blind.json) prioritized likely historical differences. The [second](pilot/structured.json) was asked to cover boundaries, independent conditions and exceptions. Each returned 46 tests with expected values. A detection requires a valid input, correct revised assertion and a different old result. A control requires agreement. Greedy pairwise selection maximizes newly covered level pairs with grid-order tie breaking. It gets the correct assertion for free. Uniform without replacement uses the exact expectation 1 − C(N−D,k)/C(N,k) per episode with N vectors and D differences. This study compares fixture selection. Full enumeration solves these small grids.

| Detected out of 12 | First test | First 2 | First 3 | First 4 or all | Also has a control by end |
|---|---:|---:|---:|---:|---:|
| Blinded agent | 7 | 9 | 12 | 12 | 12 |
| Structured agent | 5 | 9 | 12 | 12 | 12 |
| Greedy pairwise with known expected values | 2 | 3 | 4 | 6 | 5 |
| Random with known expected values, expectation | 3.38 | 5.92 | 7.90 | 8.84 | — |

[Recorded results](pilot/results.json). Both batches had zero incorrect assertions. The 252 enumerated inputs contained 67 behavioral differences. The order of test importance matters only if actual verification is costly. There is no evidence here of that cost. We will not impose a one-test cap simply to lower a baseline. The sample supplies the relevant variables, dates and grids. The expensive real task could be discovering those variables and coupling them to the correct authoritative sources. Clusters overlap and the runs are not independent samples of all frontier systems.

## Higher-value version and falsification

Call the research target **change-impact testing**. Check out actual historical versions in isolated environments, pin data and dependency hashes, and obtain requirements from documents available at that time. Verify license and terms per source before distribution. Store dates of enactment, applicability, public availability and implementation separately. Hide future tests and full post-fix descriptions. Prior cases and current code may inform a hypothesis, but neither is the expected-output oracle. For legal ambiguity require human review and report unsupported cases. Do not release advice.

A proposed experiment uses matched histories with no-change and supersession controls. A reader maps authoritative amendments to affected dependencies, an executable tester generates household pairs, and a reviewer verifies the expected relation. Compare exhaustive boundary sweeps, lineage tracing, full diff plus expert fixtures, current retrieval, a strong coding agent with the same code and documents, and updated weights. Retain verified test strategies across programs. Recompute all expectations from current evidence. A July rule can invalidate an assertion that was correct in January.

Score incremental real failures caught, false blocks, changes wrongly preserved, traceable coverage, analyst minutes and transfer to unseen programs. Existing integration tests that already catch an error reduce incremental benefit to zero. Promote only upon reproducing multiple independent real fixes from source-level inputs that strong controls miss, with verifiable new coverage and approved data rights. Until then the original grammar proof remains useful inspiration, not a completeness claim for open-ended regulations.
