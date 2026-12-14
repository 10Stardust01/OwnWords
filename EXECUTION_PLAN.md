# Execution plan and release gates

All times are planning targets in Asia/Kolkata. Verify the portal time zone. Deadline from the participant capture is December 17, 2026 at 11:59 PM. Aim for completion well before it. The schedule describes work to perform after this package. No cloud jobs, accounts, reminders or submissions have been created.

## First work block on December 13

1. Participant verifies the registration referral, private announcements, AI-assistance conditions, release account access, model-license conditions and availability of a merge/reload machine. Ask the organizer about adapter-only acceptance if a standalone release may be impossible. Do not wait for an AMA to begin permitted local work.
2. Run the [replay](FEASIBILITY_RESULTS.md), inspect the failure in the [demo](demo.html), and confirm the limited event model. Decide whether real analyst time can be measured. Start collecting independently worded blind requests, including counterexamples to synthetic labels. Quarantine all pilot material as dev.
3. Implement strict named parsing, versioned-note normalization and referral outside the grammar. Generate the first 50 new roots locally. Validate complete grouping, review explicit all versus unknown and precommit seeds, templates and held-out hashes. No training on public pilot cases.
4. Run matched 2B and 4B preflight on fresh dev, including slot decomposition, retrieved examples and a stronger prompted reading. If feasible run 9B. Measure peak memory and test the actual base loader for export compatibility. Choose the smallest model within 3 points of the best feasible dev result **only** when measured local throughput or ease of release also improves. Otherwise select the best feasible model with demonstrable headroom. Avoid selection by percentage gain from a broken baseline.
5. Stage a train-only Adaptive Data canary with a preview of exact rows, order, charge and authorization boundaries. No upload or launch in this planning phase. For a real run obtain explicit approval for the dataset and covered credit cap. Validate label round trips before further orders.

## Parallel lanes under a single entrant

| Owner or assistant tool | Output and completion test | Depends on |
|---|---|---|
| Participant and release lead | Competition verification, scope review, annotation, approval of costs and final submission, provenance record | Access to private notices and release accounts |
| Data coding assistant | Versioned semantic generator, quartet builder, split audit, transformation review table. No duplicate ancestry or missing keys | Frozen ontology and reviewed source roots |
| Evaluation coding assistant | Independent input validation, blinded base inference, semantic scorer, cluster intervals, audit log and deterministic regression tests | Frozen interface, no access to training tuning decisions for sealed scoring |
| Adaption-connected assistant | Exact preflight, launch receipt only within approval, Visualize rows and before/after counts, monitored run and export digest | Train-only data, approval, quote and one designated launch owner |
| App and packaging assistant | Offline demo, local reader adapter, merge/load tests, model card, two staging folders and release manifest | Can start on base now, final parity needs export |

These are software workstreams, not additional participants. Do not use external human contributors as a hidden team. Keep the independent annotation separate from model predictions. A second agent must receive this scope, the approval ledger and a read-only default. No two agents may launch the same operation.

## Target sequence

| Target | Critical path | Work in parallel and exit condition |
|---|---|---|
| Dec 13 by evening | Confirm release feasibility, review labels and run stronger base preflight. Confirm base revision, training floor and data path | Lock v1 grammar. Stage card, demo, matched local loader and training-only canary. Determine fallback if estimates exceed caps |
| Dec 14 morning | After approval, run canary, evaluate rewrites, correct one issue found in Visualize, regenerate verified rows and freeze data | Capture independent prompts, build paired base predictions before training. Hash test manifest and lock scoring code |
| Dec 14 afternoon/evening | Inspect recommendation and order summary, record authorization, launch core AutoScientist run as soon as all gates pass | Train-free release smoke test, documentation and optional deterministic or memory experiments |
| Dec 15 | Poll run by ID, export first viable artifact, inspect weights, merge if needed and compare raw vs merged behavior on dev | Measure actual time and credits. Decide on one controlled second run only if export works and remaining slack exceeds measured full turnaround plus contingency |
| Dec 16 | Freeze model and code, score blind set, examine failures, produce model card and evidence. Publish both only after approval | Clean-room verification of downloads, public visibility, file hashes, base revision and reproducibility. Check AMA changes |
| Dec 17 by 12:00 | Stop optional experimentation. Verify all links anonymously and draft the final description | By 18:00 aim for participant review and manual submission. Retain receipt and versions. No edits after submission |

These times are targets, with no queue estimate guaranteed. If the first training run lags, drop all secondary runs. If an export fails, diagnose before reordering. Prioritize a verified complete baseline comparison and two downloadable artifacts. If a critical release gate fails, report it honestly.

## Failure handling

| Failure | Response |
|---|---|
| Controlled parser wins | Retain as the default on structured inputs. Evaluate natural amendments and effort separately. Drop the adapter claim if rules win there too |
| Strong model saturates | Treat it as teacher-quality reference only. Measure local compact parity and ownership. Avoid turning paid predictions into training data |
| User form faster than guided examples | Keep the form. Report measured trade-off and focus on converting existing notes to testable draft definitions |
| Rewrites introduce facts | Reject at review. Preserve high-quality small verified platform fraction. Use local labels and raw final upload |
| No credit headroom or launch approval | Stop paid path. Keep local benchmark, receipts and gap list. No fabricated platform use |
| Model unavailable on stack | Load exported model independently. Any other stack is a distinct comparator |
| Artifact mismatch | Block release until revision, processor, dtype, template and adapter are reconciled. Rescore the actual final bytes |
| Negative result | Publish honest limitations if approved. Do not substitute a training win rate, reroll the test, hide a stronger control or present the benchmark as a trained submission |

## Submission checklist

- [ ] Check private updates, time zone, referral, eligibility, solo authorship, organizer rules and disclosures. Current public findings and ambiguities are in [competition intelligence](COMPETITION_INTELLIGENCE.md).
- [ ] Record assistant-generated code and prose, participant changes, reused resources, licenses, any prior project material and exact platform data rights. This package was created with AI research and coding assistance. No human annotation or third-party participant work is claimed.
- [ ] Confirm train, validation, audit and locked test boundaries. Publish generation, acceptance and rejection counts and representative IDs. Include Visualize query and source rows, verified effect and limitations.
- [ ] Save base and export predictions with identical scoring, denominators, paired intervals, examples of success and failure, model size, serving constraints, end-to-end costs and training configuration. Identify development-only numbers.
- [ ] Complete model card covering use, misuse limits, data provenance, release revision, base license, language, configuration, hardware, timing, failure modes, samples, evaluation code and citation. Provide an environment lock, one-command reproduction, artifact hashes and a clean-load log.
- [ ] Stage **model weights** on Hugging Face and as a Kaggle Model variation with matching verified hashes. Ensure public download without owner privileges and correct links. Confirm license and changed-file notices. Keep account snapshots, personal identifiers, private notices, hidden holdouts before freeze, API secrets, signed URLs and local caches outside the public release.
- [ ] Prepare project repository, short description, both links and optional demo. Check every claim against an artifact. Obtain publication approval. Participant reviews and submits manually once, then stores the receipt. Weekly posts and token consumption are out of scope.
