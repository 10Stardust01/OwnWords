# OwnWords Adaption operations

**14 December 2026 · Launch on hold · Authorized debit 0 credits**

The [shared ledger](ledger.json) records one upload and two estimates. The balance was 1,250 credits before and after, with zero observed debit and zero project reservation. One dataset was awaiting input. There were zero training runs and zero stacks. The existing authorization covered the single free upload and estimate. It excludes additional uploads, paid work and publication. This snapshot supersedes earlier planning notes about the pilot.

| Recorded evidence | Operational consequence |
|---|---|
| `ownwords-canary-a9dce67aad56` returned HTTP 200. The [local source](../data/canary.jsonl) matches the ledger digest, 10,648 bytes and 25 distinct single-column prompts. | Locate this dataset before any retry. Its source text is from public training dialogues. The upload does not establish public visibility or completed adaptation. |
| [Adaptive Data configuration](pilot-estimate.json) returned an estimate of **1 credit and 11 minutes**, with no run ID. | No generated drafts, acceptance rate or actual runtime yet. Requote if the request changes. |
| The [OwnWords Invent request](invent-estimate.json) for 100 fictional dialogue examples was estimated at **10 credits**, with no run ID. | Reserve this [synthetic option](https://docs.adaptionlabs.ai/adaptive-data/invent-a-dataset/) for measured coverage gaps such as changed plans or negation. Validate each initial and intended reply independently. |
| Full dataset, Visualize, AutoScientist and inference quotes are pending. | No platform chart, neural export or hosted-learning result is claimed. [Local model](../MODEL_CARD.md), [Q4 preflight](../preflight/PRELIMINARY.md) and [menu study](../timing/README.md) are separate evidence. |

## Before each operation

[Sanitized responses](receipts.json) include the pilot quote, the balance checks and the proposed base model's catalog entry. The [training plan](training-plan.json) is deliberately incomplete. It has no dataset ID, effective recipe, pinned base commit or launch permission. No training price has been inferred from the data quote.

Choose one operator, the participant or this Codex thread with specific approval. The second thread acknowledged a documentation-only role and launch hold. Reconcile existing IDs, status, available credits and commitments in the ledger first. On timeout, inspect the existing operation before retrying.

1. Record input and request SHA-256, exact row count, settings, quote time, estimate and proposed maximum debit. Keep credentials, signed links, private receipts and account identifiers outside the submission. The ledger and both estimate files contain no credentials.
2. Use [estimate mode](https://docs.adaptionlabs.ai/api/resources/datasets/methods/adapt) for the exact data request. Inspect saved expansion settings. For Visualize and hosted inference confirm entitlement and cost separately. For AutoScientist inspect the [app order summary](https://docs.adaptionlabs.ai/runbooks/autoscientist-app-walkthrough/) including training, iterations, domain and diversity charges. **Create starts training.** [MCP](https://docs.adaptionlabs.ai/tools/mcp/) has no training dry run.
3. Obtain approval for the specific upload, operation and spending cap before launch. The ledger's 150 data and analysis, 650 first training, 250 possible control, 25 inference and 175 reserve are planning allocations. After any approved job, reconcile ID, timestamps, resolved settings, terminal status, output digest and actual debit. Pause on scope or price drift.

## Pilot and admission

The [Blueprint](https://docs.adaptionlabs.ai/adaptive-data/configure-adaptive-data/) maps only `prompt` in instruction mode. Each source prompt includes the original public message and a specified slot. Request one plausible wrong word with the same initial, retaining everything else. Limit to 25. Rephrasing, deduplication, reasoning traces, checklist verification and web grounding are off. Keep personal history, held-out data and the join index local.

After an approved run, export privately and run the [intake checker](../data/audit_canary.py) from the data directory using new output folders.

```text
python -B audit_canary.py returned.jsonl review_stage
python -B audit_canary.py returned.jsonl approved_stage --review decisions.jsonl
```

Join on the unchanged prompt hash. Quarantine unknown, missing or duplicate returns. Require the prescribed single replacement, case pattern, initial, separators and untouched words. Reject sensitive additions. Inspect plausible mistakes and stereotypes manually. Bind each decision to `key`, `draft_sha256` and boolean `approved`. Only accepted unique drafts can become marked repair inputs. **The original authored reply remains the training answer.** Keep rejection reasons and report the actual accepted share.

## Make Visualize change a decision

After separate approval, use a training-only analysis table with pseudonymous IDs, source, length bin, changed position, acceptance, rejection reason and residual spelling actions. Ask [Visualize](https://adaptionlabs.ai/blog/visualize) **“Which length and position groups contribute the most remaining spelling effort, and where do generated errors differ from out-of-fold base errors?”** Inspect both accepted and rejected examples. Reconcile counts locally. Treat 25 rows as a feasibility check. If one group is overrepresented or implausible, revise its generation rule or quota before scaling. Preserve the query, chart, supporting IDs, decision and subsequent development change, including a decision to keep the recipe unchanged.

## Proposed training and evidence gate

Start with [12,460 verified instruction states](../data/DATASET_CARD.md) on 843 training dialogues. Replace matched simulated drafts with approved examples while keeping row counts fixed. Revalidate the merged file and preserve lineage. Use [raw handoff](https://docs.adaptionlabs.ai/autoscientist/run-on-non-adapted-data/) to retain verified labels. Confirm model eligibility, tokenizer, minimum rows, export path and [recommended recipe](https://docs.adaptionlabs.ai/autoscientist/recommended-hyperparameters/) for Qwen3.5-2B LoRA, one supervised iteration, no extra augmentation. These rows provide no validated preference pairs.

Before spending, freeze independent dialogue groups and a capable matched base. Compare the [downloaded checkpoint](https://docs.adaptionlabs.ai/autoscientist/download-the-model/) under identical decoding, constraints, fallback and context. Charge every displayed option, correction and confirmation. Follow the [proposed internal gate](../../BUILD.md) of at least 10% lower total cost than the strongest eligible unadapted pipeline, a positive paired 95% interval by dialogue and improvement over the best cheap keyboard. Report literal recovery and constraint failures separately. Follow the [release gates](../RELEASE.md) before either model-hub upload.

Keep cold tests free of memory and tools. Cross weights with identical frozen retrieved evidence. For a separately approved hosted trial, use fictional streams and fresh isolated [memory stacks](https://docs.adaptionlabs.ai/inference-stacks/key-concepts/). Verify asynchronous writes and test reversal and deletion. `store=false` alone cannot disable memory. Test [self-improvement](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) off and on with memory disabled, identical approved tools and a no-tool control. Log discovery and use separately. Neither tool discovery nor phrase recall establishes a weight update. See the [platform audit](../../../ADAPTION_CAPABILITIES.md) and [continuous learning study](../../CONTINUOUS_LEARNING.md).
