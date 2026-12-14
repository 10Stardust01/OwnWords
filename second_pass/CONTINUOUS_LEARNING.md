# What actually improves during inference?

**Research cut-off 13 December 2026.** Public documentation and a local scorer check only. No connected account changes, platform runs or debit. This extends the [first platform audit](../ADAPTION_CAPABILITIES.md). The proposal below tests a specific hypothesis. When rules change, a model can learn **which situations expose errors** while an independently reviewed current specification determines **what should happen**. Carry the strategy across releases. Recompute the expected answer.

## The consequential failure

A [US Government Accountability Office review](https://www.gao.gov/products/gao-25-107396) found that FAFSA processing system test cases lacked information needed to trace them back to requirements. [PolicyEngine's retrospective](https://github.com/PolicyEngine/policyengine-us-data/discussions/968) documents two distinct regressions involving the same data-to-model contract. The earlier repair had failed to protect against a change from the other direction. These were microsimulation errors. They establish neither erroneous government payments nor the number of people affected. A [separate reported aggregation issue](https://github.com/PolicyEngine/policyengine-us/issues/8139) motivates tests that vary one household member at a time. Treat issues as leads for investigation. Only reviewed, version-specific specifications can authorize an assertion.

The product opportunity is a QA assistant for maintainers, restricted to generating cases and traceable regression evidence. No live benefit decisions. A useful output explains which dated requirement the test covers, what changed, and what a plain continuity test would miss. A versioned legal source, an executable reference and maintainer judgment can disagree. Send those cases to review instead of claiming a software defect.

## What Adaption exposes

| Mechanism | Public contract | Test and interpretation |
|---|---|---|
| Request history | [Responses create](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) defaults to store=false. Explicitly stored responses can be continued with previous_response_id for up to 30 days. Missing ancestors shorten history. [Input items](https://docs.adaptionlabs.ai/api/resources/responses/subresources/input_items/methods/list) lists materialized input for stored responses. | Replay the exact same public context to matched readers. For independent tasks omit the prior response ID and send a fresh input. A continuing conversation measures context use. No claim that input-items reveals every internal memory injection. |
| Agentic memory | [Stack guide](https://docs.adaptionlabs.ai/inference-stacks/key-concepts/) describes per-user, per-stack memory written asynchronously after completion, relevant information added to instructions, and app-level viewing, editing and deletion. [Stack creation](https://docs.adaptionlabs.ai/api/resources/stacks/methods/create) bars memory under zero data retention. A request override can enable both reading and potential writes. | No documented independent read-only or write-only flags in the reviewed schema. A memory-on query can change later queries. A fresh conversation on the same stack is not a reset. Setting store=false does not establish that memory cannot be written. Use fresh isolated arms, or report a sequential system with history effects. |
| Self-improvement | [Responses schema](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) accepts self_improvement=true only on stacks. It documents retrieval of initially unloaded hosted MCP tools via tool_retriever. tool_search_call and tool_search_output pair by call_id. Server-run search has execution=server. | Observe discovery, loaded functions and invocation. Distinguish tool search from successful use. No public contract located for supplying a scalar reward, reading a learned policy, resetting the optimizer, exporting runtime adaptations or changing model weights through that switch. Other internal behavior remains unknown. |
| Tool access | [Create stack](https://docs.adaptionlabs.ai/api/resources/stacks/methods/create) may enable web and code execution when tools is omitted. [Connectors](https://docs.adaptionlabs.ai/inference-stacks/connectors/) have connector-specific availability. Responses supports explicit allowed_tools and approval controls. Code sessions may retain files. max_tool_calls ranges from 1 through 64. | Set tools=[] on both stack and no-tool requests. Use tool_choice=none. For a tool study, use the identical approved read-only catalog, explicit tool count and isolated ephemeral sessions. A custom local checker is not automatically a hosted searchable MCP tool. Keep the hidden evaluator outside all model tools. |
| Search | [Responses](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) supports vector, BM25 and hybrid modes, explicitly named datasets and returned file-search results. | Freeze data by issue time and jurisdiction. Explicitly restrict dataset IDs. Save query, returned evidence IDs, hashes and citations. Replay identical retrieved evidence locally to separate lookup failure from interpretation. |
| Model identity | [Stack creation](https://docs.adaptionlabs.ai/api/resources/stacks/methods/create) requires a hosted ID. [Update](https://docs.adaptionlabs.ai/api/resources/stacks/methods/update) can change a stack model, and renaming changes its model_id. The [concept page](https://docs.adaptionlabs.ai/inference-stacks/key-concepts/) still describes app-only management. | Use the returned model_id and record the underlying model before and after. Check client capabilities against the installed version. The [Python API index](https://raw.githubusercontent.com/adaptionlabs/adaption-python/main/api.md) observed here lists Responses without a Stacks section, whereas the REST reference documents stack creation. No guarantee that a downloaded LoRA is a hosted model. |
| Weight evolution | [Warm start](https://docs.adaptionlabs.ai/autoscientist/train-from-your-checkpoint/) supports an eligible Hugging Face model or adapter. [Download](https://docs.adaptionlabs.ai/autoscientist/download-the-model/) returns the selected training artifact. | Freeze the old deployment. Separately approve and train the next checkpoint from verified earlier data. Reload it with runtime state empty. A clean transfer comparison tests a weight change. One such run plus memory demonstrates offline training and runtime reuse, with no evidence of repeated weight learning. |

The [latest public blog index reviewed](https://adaptionlabs.ai/blog) lists Visualize on December 8 and Cloudflare on December 1. [PyPI](https://pypi.org/project/adaption/0.21.0/) lists version 0.21.0 dated December 7. Preserve package versions, request bodies without secrets, stack configuration and observed responses. The articles and API expose different levels of detail.

## Research evidence and its limits

- [Adaption memory study](https://adaptionlabs.ai/blog/agent-memory-write-time) describes storing precise facts separately from narratives, and retaining history with supersession. Vendor-reported LongMemEval accuracy was 90.6%, versus 60.6% with full history and 71.6% with the authors' Mem0 implementation. Better recall on conversation tasks does not establish transfer to a changed statute. Do not rely on an internal supersession API that was never documented.
- [Long-document experiment](https://adaptionlabs.ai/blog/self-improving-intelligence-for-long-context-medical-reasoning) reports DeepSeek V4 Flash improving from 58.1% to 75.2% on a 246-question evaluation while weights were fixed. [Harness study](https://adaptionlabs.ai/blog/a-better-harness-can-unlock-smaller-models) reports 67.10% to 85.92% criterion pass from execution changes, then 88.03% after training. Strong evidence for optimizing the baseline harness before attributing improvements to weights.
- [Cloudflare case study](https://adaptionlabs.ai/blog/cloudflare-and-adaption-self-improving-intelligence-for-optimized-inference) explicitly optimized the harness. At 64 concurrent users, the tuned agent attained a feasible configuration in two trials versus ten for Codex, but the terminal feasible speeds were 59.5 versus 62 tokens/s/user. Measure trials to the first useful case **and** total distinct defects exposed under the full budget. No assumption that self_improvement turns on the research optimizer.
- [Agentic checklist research](https://adaptionlabs.ai/blog/automated-data-quality-control-with-agentic-checklists) derives checks from critiques. For regression QA, implement a deterministic checklist where possible. Learning to add checks is a separate intervention from learning test selection.
- [DejaVuBench, December 7 preprint](https://arxiv.org/abs/2612.10884) found across nine models that memory may reduce exploration without consistent success gains. Unvalidated task-specific conclusions can propagate across episodes. [PAST-Bench](https://arxiv.org/abs/2608.04003) tracks the intended write, retrieval and update pathway. [OMCE](https://arxiv.org/abs/2611.01747) already learns when to use and consolidate experience. Avoid novelty claims for adding a memory gate.

## Falsification study for public-rule QA

[IBM's tax software work](https://research.ibm.com/publications/an-llm-agentic-approach-for-legal-critical-software-a-case-study-for-tax-prep-software) already uses metamorphic counterexamples. [ADAPT](https://arxiv.org/abs/2611.16114) reports 89.9% fail-to-pass for one model on 426 PRs with a visible diff. [Regression testing risks](https://arxiv.org/abs/2610.11835) reports 8–17% fault-enforcing tests compared with 2.4–4.8% fault-revealing tests in other projects. A test that merely records the existing program's output can preserve its error. Target future defects before the repair is shown.

### Stream and feedback contract

1. Build a dated event sequence per program or module. Every arm gets the same current source excerpts, effective dates, schema and allowed evidence. Hide future code, fixes, evaluator fixtures and maintainer answers. Distinguish the time a rule was known from the period it governs. If an authoritative record is unavailable, mark the case unresolved. Hold out entire implementation and failure families alongside the chronological split.
2. Allocate a fixed proposal budget, for example eight distinct valid or invalid submissions charged per revision. Request a structured fixture, requirement ID, effective period, expected result or independently checkable relation, and affected entity. Execute against a pinned reviewed reference and a candidate implementation. For feedback return schema errors or a limited public comparison from development fixtures. No feedback from the final concealed regressions until the stream is locked.
3. Admit a lesson only after a separate reviewer or independent oracle validates it. Store exact provenance, program, known_at, effective_from, effective_to, supersedes, scoped assumptions and invalidating conditions. Retain a narrative such as “vary which member is excluded, holding the rest fixed.” Never copy an old amount into a later release. Keep versioned facts in a deterministic ledger. Keep candidate strategies as revocable memory. Mine verified cases into training only from eligible past releases.
4. Test a later release with the same bug class, a legitimate change invalidating a previous assertion, an unaffected control and a different family with similar structure. For a real impact claim prefer documented human-fixed defects. Report seeded mutants separately. Do not fabricate official rule changes or conflate a microsimulation defect with an agency decision.

### Minimum comparisons

| Trial | What changes | What would disprove the added value |
|---|---|---|
| Fixed implementation | Existing tests, boundary enumeration, pairwise combinations, an independently implemented symbolic search where applicable, and strongest prompted base against the same verifier | Deterministic search or prompting finds as many independent real defects for the same effort |
| Memory | Identical hosted model and tools, fresh session, independent stacks with memory off/on. Also compare full relevant history and a versioned ledger with retrieval | Gains vanish against version-filtered retrieval or come with stale assertions |
| Self-improvement | Same hosted model and approved tool catalog, memory off. Randomize independent stacks across flag off/on. Include a no-tool negative control. | No observable eligible tool-search pathway, higher cost or no defect benefit. A negative no-tool result alone is inconclusive |
| Weight transfer | Base and exported checkpoint with identical context, verifier and budget, first with empty memory and then with identical verified retrieved lessons | Cold gain disappears on new families, or the strong base with retrieval matches it |
| Experience vs extra attempts | Independent restarts versus prior-attempt feedback, then cross-release verified experience versus matched irrelevant lessons | Same-budget restarts explain improvement or unrelated experiences perform equally well |

Measure interaction as the difference between adapted-minus-base gains with and without the **same external ledger**. Do not compute that interaction with different hosted families. For history, run a fixed support prefix in a clean stack, verify write readiness in the app and use one probe per independent copy when possible. Test a previous rule, its dated replacement, and a retrospective question separately. If reads cannot be isolated, randomize stream order across independent replicas and report order effects. No evidence of a memory write is a failed manipulation check. Unobserved retrieval means only an end-to-end comparison is defensible.

Proposed request template for POST /api/v1/responses, **unexecuted**. Replace the model identifier with the returned stack model_id after authorization. Supply only synthetic, public or otherwise authorized material.

```json
{"model":"stack/qa-control","instructions":"Propose one valid test fixture and cite the current requirement. Flag unresolved evidence.","input":"REVIEWED_CURRENT_CASE","agentic_memory":false,"self_improvement":false,"store":false,"tools":[],"tool_choice":"none","temperature":0,"max_output_tokens":384}
```

Measure verified real-defect recall at budget, fault-enforcing and false-alarm rates, invalid and abstained cases, first witness rank with misses assigned budget+1, old-family retention, attempts until recovery after reversal and total reviewer minutes. Log setup cost, billed usage, elapsed time, output status, tool search pairs, retrieved rows and feedback. The API's optional cost is in USD. Keep it separate from account credits. Repeat with multiple family orderings and report paired intervals over independent programs or defect families. If there are too few real families, publish case-level observations and reserve population claims.

### Offline scorer smoke test

This Python 3 standard-library example was executed locally. It models a fictional token allocation with a temporary group exception. All 12 input-version combinations were enumerated. The inconsistent implementation is exposed by two, one and two inputs respectively. A stale assertion can fail both versions or pass the faulty one while rejecting the reviewed version. These are checks on the metric only. They provide no estimate of model quality or real-world error incidence.

```python
from itertools import product

# Synthetic QA unit test of the scorer. No benefit amounts or real rules.
# x = (flagged lead, flagged other member). Each unaffected member gets one token.
# Only the middle release adds a group hold when the lead is flagged.
def spec(v,x):
    if v==2 and x[0]:
        return 0
    return sum(1-i for i in x)

def baseline(x):
    return 2 if x==(0,0) else 0

def score(v,tests):
    good=bad=locks=wrong=0
    for x,y in tests:
        assert x in set(product(range(2),repeat=2))
        a,b=spec(v,x),baseline(x)
        good+=int(a==y and b!=y)
        bad+=int(a!=y)
        locks+=int(a!=y and b==y)
        wrong+=int(a!=y and b!=y)
    return (good,bad,locks,wrong)

# Verify that distinctions come only from the asymmetric cases.
for v in (1,2,3):
    exposed=[x for x in product(range(2),repeat=2) if spec(v,x)!=baseline(x)]
    print(v,exposed)
    assert len(exposed)==(1 if v==2 else 2)
# A stale expected value can also be a false alarm that neither implementation passes.
assert score(2,[((1,0),1)])==(0,1,0,1)
# An answer copied forward from the exception can actively enforce the fault.
assert score(3,[((1,0),0)])==(0,1,1,0)
# Preserving an old strategy and recomputing the current expected values.
for v in (1,2,3):
    probes=[((1,0),spec(v,(1,0))),((0,1),spec(v,(0,1)))]
    assert score(v,probes)==(1 if v==2 else 2,0,0,0)
```

### Implementation decision

Use Adaptive Data to rewrite training-only incident accounts while holding fixtures and sources fixed. Inspect invalidations and omitted case classes in Visualize. Use AutoScientist for the verified cold-transfer reader. Keep changeable parameters and dated facts out of the learning target. Adopt hosted memory only if its benefit survives the simpler ledger comparator. If the runtime cannot expose the trained artifact, keep the exported reader local and treat hosted learning as a separate experiment. All hosted actions, uploads and credit use remain pending approval.
