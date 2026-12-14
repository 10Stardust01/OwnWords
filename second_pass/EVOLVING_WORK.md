# Migration verifier for evolving data pipelines

**Independent recommendation for this workstream, 13 December 2026.** Advance a challenger to MetricWitness. Build a model that selects which downstream business guarantees and which small, valid input tables to exercise after an upstream dataset or library changes. Execute the tests on real code. Give reviewers a minimized example of the wrong output, the violated rule and a regression test. Learn to spend a limited test budget better on later releases. A model that spots a textual difference or writes more tests earns no credit by itself.

**Verdict.** Stronger evidence of practical demand than for the original four-field metric reader. Higher implementation risk, a formidable deterministic alternative, and no direct evidence yet that a trained model will outperform the strongest prompted system on the proposed benchmark. Advance only if a representative blind pilot demonstrates a gap. No licensed customer corpus or production savings are claimed.

## Who feels the problem

[Spotify's migration report](https://engineering.atspotify.com/2026/4/background-coding-agents-dataset-migrations-honk-part-4) describes roughly 1,800 directly affected pipelines across three frameworks after two datasets were deprecated. It reports incorrect field mappings with insufficient context, rare build-time unit tests on the two SQL frameworks, and manual verification by downstream owners. Better mapping tables helped. It dropped the more heterogeneous framework from that effort. That is a serious argument for better documentation and structure as a baseline.

[Meta's ingestion migration](https://engineering.fb.com/2026/05/12/data-infrastructure/migrating-data-ingestion-systems-at-meta-scale/) compared production and shadow outputs by counts and checksums, investigated mismatched rows, and kept the quality checker after migration. This is the incumbent when representative data and full comparison are available. An additional checker must find contract violations missed by those snapshots, distinguish intended changes, or substantially reduce review work. A short example becomes valuable if the full run was expensive, the triggering partition is absent, or a noisy diff needs explanation.

A concrete failure mode is [pandas issue 63920](https://github.com/pandas-dev/pandas/issues/63920). A reporter describes a missing categorical key being assigned to an unrelated group and an aggregate changing from 5 to 13 with pandas 3.0.0 versus 2.3.3. That is a reporter's observation on specific versions. The local attempt below used a later build and found **zero** examples of the same failure in a simplified search. Never present this as a locally reproduced library bug. Separately, the [NumPy 2 migration guide](https://numpy.org/doc/2.0/numpy_2_0_migration_guide.html) documents precision and overflow consequences of scalar promotion. Old and new results can differ for legitimate reasons. The consumer requirement decides acceptability.

## What strong agents struggle with

| Primary evidence | What the reported result actually supports |
|---|---|
| [Req2Test-Bench, Table 4](https://arxiv.org/html/2610.36584v1) | On 2,051 deduplicated requirement tasks with the implementation withheld, Codex CLI with GPT-6 Sol passed 73.5% but reproduced all the reference test's mutant detections on 31.3%. Claude Code with Sonnet 5.5 scored 80.9% and 35.9%. A successful run is a weak proxy for discriminating power. Mutation completeness is a strict surrogate and the tasks differ from the proposed product. |
| [Update from Hell, Table I](https://arxiv.org/pdf/2608.30300) | On 203 dependency upgrades, Copilot CLI with GPT-5.5 solved 100, Codex with GPT-5.5 solved 99, and Copilot with Claude Opus 4.8 solved 88 in this PDF. The [abstract](https://arxiv.org/abs/2608.30300) instead lists a best 104. Treat the headline as approximately half pending version reconciliation. This is repair, a different endpoint. |
| [DepRepair](https://arxiv.org/abs/2607.17957) and [LibEvoBench](https://arxiv.org/abs/2606.25402) | On a **different**, 95-task suite also named DepBench, targeted upstream evidence plus GPT-5.5 reached 89.5% test pass rate. LibEvoBench reports gains with relevant documentation over version names. A baseline that omits the migration guide is artificially weak. |
| [Snowflake data-eng-bench](https://www.snowflake.com/en/blog/engineering/data-eng-bench-data-engineering-agent-benchmark/) | Vendor reports its best harness and Opus 5 at 73.8% mean first-pass and 64.1% success on all three attempts. Infrastructure and platform-specific tools contribute to success. This is broader data engineering. |
| [Can We Trust Tests To Automate Dependency Updates?](https://arxiv.org/abs/2109.11921) | In Java projects, existing tests detected 47% of injected direct and 35% of injected indirect dependency faults on average. Static change-impact analysis substantially improved detection. These are synthetic injection results, inappropriate as a forecast of customer failure rates. |

These are adjacent findings. The direct question is whether a strong coding agent with release notes, access to both implementations, contract checks and a realistic budget misses important downstream regressions. That remains open.

## Local experiment, including negative controls

Executed in memory using the existing Windows Python 3.12 runtime with pandas 3.0.1 and NumPy 2.3.5. No account actions or downloads. Original consumer contract — trim region names before counting and exclude missing entries. [pandas' migration guide](https://pandas.pydata.org/pandas-docs/version/3.0/user_guide/migration-3-strings.html) documents the inference change. Switching the option in one runtime isolates it, without recreating all differences between two released versions. The old code assumes text columns have object dtype.

```python
import itertools as it, pandas as pd
from collections import Counter
print(pd.__version__)
def count(xs, mode, robust):
    with pd.option_context('future.infer_string',mode):
        df=pd.DataFrame({'region':xs})
        for c in df:
            if not (c=='region' if robust else df[c].dtype==object): continue
            df[c]=df[c].str.strip()
        return df.region.value_counts(dropna=True).to_dict()
for xs in [['East','West'],['East','East ']]:
    print(xs,count(xs,False,False),count(xs,True,False),count(xs,True,True))
cases=list(it.product(['East','East ',' West','West',None],repeat=2))
for mode,robust in it.product([False,True],repeat=2):
    wrong=[xs for xs in cases if count(xs,mode,robust)!=dict(Counter(x.strip() for x in xs if x is not None))]
    print(mode,robust,len(wrong),len(cases))
```

| Inputs or evaluation | Older inference, object guard | New inference, object guard | Explicit region processing, new inference |
|---|---|---|---|
| East, West | One each | One each | One each |
| East, East with a trailing space | One region with count 2 | Two distinct region labels with count 1 each | One region with count 2 |
| Contract violations over 25 ordered pairs | 0 | 16 | 0 |

The explicit-column change also had zero violations in the older mode. Total counts agree on the illustrative failing pair. A row-level diff **would** catch it if that pair were observed. A trusted counter built from Python string trimming supplies the expected counts. This is a tiny deliberately enumerated input set, **not** a 64% field failure estimate. A conventional test or lint rule directly solves this particular case.

**Negative control.** Replacing the two lines beginning with the loop over columns and the conditional continue with the following single loop header left zero violations in all four configurations on the installed build. The older selector emitted a pandas compatibility warning. A verifier that flags every use of object typing as a confirmed regression would overclaim.

```python
        for c in df.select_dtypes(include=['object','string'] if robust else ['object']):
```

**Independent negative search.** Simplified test of grouped sums with a nullable categorical key. pandas 3.0.1 showed no disagreement on 6 + 36 + 216 ordered tables. The version, index and data layout differ from the cited report.

```python
import itertools as it, pandas as pd
print(pd.__version__)
for n in [1,2,3]:
    failed, total, example=0,0,None
    for rows in it.product(it.product([0,1],['a','b',None]), repeat=n):
        d=pd.DataFrame(rows,columns=['day','kind'])
        d['kind']=pd.Categorical(d.kind,categories=['a','b'])
        d['qty']=list(range(1,n+1))
        actual=d.groupby(['day','kind'],observed=False,dropna=True).qty.sum().to_dict()
        expected={(day,key): sum(i for i,(t,k) in enumerate(rows,1) if day==t and key==k) for day in {x[0] for x in rows} for key in ['a','b']}
        total+=1
        if actual!=expected:
            failed+=1
            if example is None:
                example=(rows,expected,actual)
    print(n,total,failed,example)
```

## Prior art that could defeat this entry

- [Testora, ICSE 2026](https://software-lab.org/publications/icse2026_Testora.pdf) already generates tests for Python pull requests, compares behavior and classifies intent with natural language. The authors report 11 confirmed regressions out of 13 reported, with nine fixed. Of these competitors this is the most serious pragmatic objection. A downstream consumer's invariants can be violated even when a change perfectly matches upstream intent. That distinction must appear in real evaluation cases.
- [LAMT](https://arxiv.org/abs/2612.13742) already generates tables and SQL mutants for migration checks. On 1,035 cross-dialect pairs it reports an average false-negative drop from 58.3% to 20.0% with four more generated tables. It cautions about calibration gaps. [SQL2SQLBench](https://arxiv.org/abs/2612.00785) combines execution and formal checks. A generic SQL witness generator has weak novelty.
- [VeriMig](https://arxiv.org/abs/2612.04670) reports 97% plain and 100% checklist agreement for a hosted reference on its small setting. Some references are documentation-derived. Direct evidence that a simple checklist can dominate.
- [Probe to Generate](https://arxiv.org/abs/2604.01518) uses surviving behavioral variants to strengthen regression suites and [Pandera](https://pandera.readthedocs.io/en/stable/data_synthesis_strategies.html) already supports schema-driven generation. [DataComPy](https://github.com/capitalone/datacompy) already compares dataframes. [DataTrace](https://arxiv.org/abs/2611.18926) already studies evidence-based data-pipeline diagnosis. Use equivalent controls instead of counting their capabilities as inventions.

## Model task and evolving experience

**One episode.** Supply the real upstream change note, old and new pinned environments, a typed summary of a downstream transform, user-approved invariants and existing validation coverage. The model chooses a named invariant, a valid fixture recipe and parameters. The runtime may vary only allowed data inputs. Keep both transforms immutable. Execute both on the same synthetic records, classify with an independent executable contract, minimize preserving all constraints and re-run the minimized case. Review the exact before/after records, tested clause and deployment decision. A failure to find a counterexample means unverified. No automatic approval.

**Why evolve.** New releases change defaults, teams accept intentional differences, and old fixes become irrelevant. Retain confirmed facts indexed by consumer, schema fingerprint and effective version. Require expiry of superseded rules. Store successful and failed tests with outcome evidence, coverage and execution cost. On release t, expose only experience verified before t and current documentation. After scoring, update memory. Between release blocks, train an Adaption adapter from verified histories to select useful next checks, keeping version-specific facts in retrieval. Evaluate a cold future version and an unseen consumer with empty memory. The intended capability is transfer of test selection from earlier experience. It remains a hypothesis. Compare a stale-memory reversal after a contract change.

**Credible corpus.** Start with independently authored transforms on real operations from string inference, merge cardinality, null keys, time boundaries, categorical groups and numeric precision. Use pinned wheels in separate clean local environments. Include genuine changed behavior, intended differences, and harmless consumers of the same call. For each training episode execute a menu of plausible checks offline. Label using observed contract detections per cost, keeping ties and failed attempts. Use equivalent alternatives and varied domains to avoid overfitting to recipe IDs. Use real changes as primary positives. Keep injected mutations on a separately labeled stress track. A simple producer-side change cannot be multiplied into hundreds of independent test releases by renaming fields.

**How Adaption contributes.** Use Adaptive Data to vary consumer requests and draft migration descriptions, retaining the original executable specification. Validate each rewrite against the original and reject semantic drift. Use Visualize to find false blocking of intended changes and over-representation of one upstream failure across many consumers. Rebalance by root cause. AutoScientist learns the next test selection from those verified histories. Compare weights alone, memory alone and their combination. A hosted self-improvement trial belongs in a separate arm unless the exact export is available there. A change of hosted model or context cannot demonstrate weight learning.

## Validation plan and stop conditions

1. Curate a development challenge from real release boundaries across several libraries. Document selection criteria and exclude known public examples from the sealed test. Reproduce each externally reported example before treating it as gold. For every positive require an executable consumer invariant and a matched variant that remains valid. Reserve an independent future-release group and at least one library family. No hidden future data in retrieved examples.
2. Run the entire practical baseline suite. Include existing snapshot and exact row diff, static call-site selection plus release checklist, schema-driven property testing with shrinking, nearest historical check, a simple empirical success-per-cost ranker, strong agent with tools and release notes, then matching base and adapted readers. Include exhaustive testing with real cost. If all checks are cheap enough, use exhaustive testing.
3. Report unique verified contract failures found versus CPU time, marginal catches beyond shadow comparisons, first-witness latency, false blocks on intended changes, review time, and repeat reliability. Plot the full budget curve, including the exhaustible maximum. Set a primary limit only from demonstrated CI capacity or analyst cost. Count timeouts. Bootstrap by upstream release or incident family. Separate true regressions from introduced counterfactuals.
4. Proposed screening threshold, independent of judging rules — advance only if the strong prompt and property-test controls both miss reproducible high-impact cases, and an oracle selecting candidate tests has material room to improve within measured resource limits. Require improvement on held-out releases over both the untrained model and strong cheap alternatives. If lookup, deterministic generation or a full comparison already suffices, adaptation has no demonstrated need.
5. Demonstrate the actual model selecting a new test on an unseen release, side by side with what the strongest alternative missed. Replay an intended difference that passes. Then reverse a local policy and show whether stale memory causes a false alarm. The pilot above is an engineering feasibility exhibit only.

## Reuse and feasibility

[pandas](https://github.com/pandas-dev/pandas/blob/main/LICENSE) and [NumPy](https://github.com/numpy/numpy/blob/main/LICENSE.txt) publish permissive source licenses with notice conditions. Inspect each specific distribution and bundled dependencies before release. [Pandera](https://github.com/unionai-oss/pandera) identifies its MIT license. Record exact versions and hashes, provide install manifests and newly authored consumer transforms. Do not assume public GitHub tickets, downstream code, proprietary reports or published benchmarks are redistributable training data. Use third-party reports as references. Release independent examples, permitted traces and exact evaluation code. No customer cases or secret data are needed to prove the mechanics.

Compared with [MetricWitness](../DECISION.md), this direction inherits the most valuable mechanism, executable evidence of a difference that an ordinary snapshot masks. It gains documented industrial context, actual software change and experience across versions. It loses a completeness guarantee for arbitrary pipelines, and its best incumbent may be a deterministic test suite. The decisive artifact would be a reproducible, materially wrong consumer outcome that strong controls missed and a trained selector found on a genuinely new release. That artifact does not yet exist.
