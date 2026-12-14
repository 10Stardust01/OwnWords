# Data design and adaptation contract

## Source and boundary

This is a new synthetic task inspired by real reporting distinctions. [Zendesk documents](https://support.zendesk.com/hc/en-us/articles/4408827693594-Metrics-and-attributes-for-Zendesk-Support) separate solved, reopened and unsolved ticket measures. [MetricFlow](https://docs.getdbt.com/docs/build/about-metricflow) illustrates governed semantic definitions and [Snowflake](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst/verified-query-repository) documents verified queries. They motivate the problem. Our grammar does not implement those products or copy their data. Use a trusted exact catalog entry directly for an existing metric. Target the gap before a definition is agreed or when it changes.

[Pilot generator](lab/corpus.py) creates 800 paired groups, 1,600 seed records. [Seed](evidence/seed.jsonl) is a reproducible feasibility artifact. Do not upload it as the final corpus. [Challenge](lab/challenge.txt) is assistant-authored, deliberately difficult, paired and public. All observed material is development-only. Nothing here is an independent test of real users.

## Proposed v1 schema

One private JSONL record per utterance. This is an example contract, not a recorded customer interaction.

```json
{
  "id":"org7/f12/p3/v2",
  "group":"org7/f12",
  "split":"train",
  "locale":"en",
  "catalog_version":"desk-1",
  "scope":"save",
  "defaults":"T?A?",
  "evidence":[{"state":"retired","text":"Use the most recent edit only."},
              {"state":"current","text":"Count cases once, irrespective of author."}],
  "request":"Only solved entries should qualify.",
  "events":[[0,0,1,1],[1,1,1,0]],
  "edit":{"slot":"status","kind":"set","value":"S"},
  "mask":"TSA?",
  "compatible":["TSAA","TSAL"],
  "gold_action":"ask",
  "witness":[[0,0,1,0],[0,0,0,0]],
  "source":"constructed",
  "lineage":{"root":"f12","recipe":"v1","review":"pending"}
}
```

The witness returns 1 versus 0. Both codes return 2 on the supplied events. The one-time companion therefore returns 2. The scope toggle belongs in the controller. Sending scope, counts or expected actions into the reader invites a shortcut. Use one reading for both. Strip labels, provenance, IDs, review flags, simulator truth, witness and split from model and retrieval inputs. Keep only authorized evidence, request, schema and explicit interpretation rules. Store revision identifiers and hashes in the sidecar.

## Build sequence

1. Freeze an ontology, slot precedence table, canonicalizer, independently written verifier and generator version. Validate event types and chronology, immutable ownership and no out-of-scope assumptions. Bind old notes as distractors. Require all stated combinations to be possible. An unsupported measure such as median response time or an unordered log is outside v1.
2. Construct a semantic source graph before rendering. Stratify by grain, unknown slots, explicit all, realized behavior count, defaults overridden, active vs retired, author, time and query style. Sample observed logs that include accidental equality, true differences, duplicates, reopenings and bot follow-ups. Include random logs for a prevalence-neutral diagnostic. Group all descendants of a specification narrative, mutation, near-duplicate and template family before assignment. Reserve distinct organization lexicons and structurally distinct edits. Reusing the 18 behaviors across splits is necessary for this closed task. Never describe it as unseen-function induction.
3. Produce quartets from one root. One direct request, a meaning-preserving rewrite, a minimal meaningful change and an irrelevant change to a retired note. Add cases where a syntactic change preserves behavior and cases where removing information still permits a one-off answer. Generate explicit examples with unmentioned status versus “either status” and “ever” versus “currently.” Include corrections which retain other defaults. Reject contradictions from the core. Put incompatible policies, missing required evidence, correlated disjunctions and out-of-scope metrics in a separate referral set with reasons.
4. Planning target is 500 training roots × 4 accepted variants = 2,000 rows, 60 development roots × 4, 150 locked roots × 4 and at least 30 independently authored/verified requests. Expand training only after learning curves, quote and review capacity. Keep natural data separate. Target one platform-derived variant per training quartet. First sample 25 train roots spanning every failure class. If review throughput or acceptance is low, use fewer verified variants and log the share. Do not compensate by approving unchecked paraphrases. The pilot seed format and this future design differ.
5. Hold out compositions such as clearing a previously set value while retaining other defaults, new aliases, revisions spanning multiple notes, changed clause order, negative phrasing and an organization whose default conflicts with the training majority. Freeze explicit train/dev/test lists, normalize text and check hashes. Cluster text with word shingles, review high similarity across boundaries, move connected components together before freeze. Template leakage can survive text deduplication. Test slot priors, lengths, bag-of-words, only the last clause and shuffled context as controls.
6. For real transfer, before showing outputs, the participant writes independent support reporting requests or uses authorized, non-confidential, licensed examples. Exclude PII. Capture which counts they intended on the three cards and which alternatives the text actually permits. The former alone is insufficient to label ambiguity. Have the participant recheck blindly in a separate pass with the language specification. Preserve disagreements and mark uncertain reads. A second assistant may flag disagreements but cannot certify human agreement. Follow the individual participation rule. If unavailable, disclose synthetic-only evaluation.

## Adaptive Data intervention

Use the [platform guide](ADAPTION_CAPABILITIES.md). Submit a train-only table with a prompt containing a stable opaque key and the source message to rewrite. Keep the task label outside it. For adaptation map prompt only and use Blueprint to generate a rewritten completion. Require source prompt preservation, disable prompt rephrasing, deduplication of twins, reasoning generation and external grounding. Confirm the returned key is recoverable in a canary. Never feed that key to the reader. Preserve the untouched source through every operation. Estimate each request first.

For free prose, a reviewer independently re-encodes each generated utterance without viewing gold. Compare both mask and behavior, including explicit all versus silence, negation, revisions and removed facts. Quarantine drift even if the sample count happens to agree. Any lossy transformation is a rejection, or a separately reviewed new source in the same group. For controlled grammar use a parser written against the specification and mutation tests. Log before/after/rejection reason. Reject all ambiguous provenance. Measure acceptance by slice and verify reviewer time on the canary.

Use Visualize on the train-only review ledger. Ask which history phrases collapse “at any time” into “latest,” which slot is silently filled most often, and whether solution length or count is predictable from the renderer. Trace the worst slice to row IDs and reproduce the denominator locally. Decide a corrective action before looking at holdout outputs. Preserve origin, exact query, row examples and revised distribution. Test on dev. If the issue is absent, record the actual finding. No chart is claimed here.

## Final SFT materialization

Use two columns only. Serialize the same production reader prompt in every split and output a self-describing target, for example `unit=tickets status=solved author=any history=unknown`. The [named prompt](lab/probe.py) defines the v0 mapping. Choose the fixed production template on development, including or excluding exemplars equally for the weight comparison. Validate round trip from labels to text to signatures with a strict parser. Upload the validated union in raw mode for instruction training, compare count and hashed content after ingestion. Keep a parallel equal-size unrewritten arm if budget permits. The learning target is the unresolved set, never a hidden intent that the text cannot identify.

Release original generators, tests, schemas, versioned splits, counts, provenance and permitted rows. Describe any omissions and offer a licensed reconstruction path. No public raw platform generations until redistribution terms are confirmed. Keep private source material, signed URLs, account evidence and credentials out of the published package.
