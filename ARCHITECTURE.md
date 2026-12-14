# Build specification

## Boundaries

A decision-support prototype for analytics engineers and support leads who are defining a recurring count from ticket histories. No remote database credentials, production writes or automatically deployed metrics. The offline pilot supports English and the grammar in [Algorithms](ALGORITHMS.md). Style, domain and chronology are explicit. A free-text request outside the grammar can be mistaken for an in-scope one. A checker cannot make that safe. Make the supported options visible and require confirmation.

```text
Versioned notes + user request   → catalog resolution or model reader → typed partial definition
                                                                         ↓
Validated event history → independent count engine ← compatible behavior signatures
                                        ↓
                     snapshot agreement | definition agreement | clarification
                                        ↓
                 user answers → revised candidate set → three test cards → review
```

Use one frozen execution engine for all readers. Do not let a model choose its own tests or see simulated answers. Prefer a known, authorized definition when the user asks for it without modification. Display provenance and freshness. For new requests, retrieve only organization-scoped active notes and explicit retired examples with dates. Use full relevant notes for the core experiment. Record retrieval as a separate source of information.

## Actual tree and proposed additions

| Path | Status and responsibility |
|---|---|
| lab/metric.py, suite.py, optimal.py | Implemented signatures, enumeration, SQL checks, questions, fixed cards and cost-optimal adaptive control |
| lab/corpus.py, challenge.txt | Implemented synthetic generation, lexical baseline and public pilot |
| lab/probe.py, evaluate.py | Local llama.cpp subprocess, offline probes, scoring and perceptron |
| evidence/ | Account snapshot for internal planning, pilot inputs, predictions, aggregate metrics, tree and seed. Use a release allowlist |
| demo.html | Local interactive illustration using the pilot grammar and recorded outputs |
| src/reader, src/policy, src/api | Planned strict parser and reader adapters, catalog versioning and session API |
| data/manifests, private/, runs/ | Planned split hashes and public provenance, excluded holdouts/receipts, sanitized immutable run artifacts |
| tests/, release/, web/ | Planned property tests, clean-load smoke test, loaders, model card, release manifest, UI with recorded fallback |

Core replay uses Python 3.12 standard library including sqlite3. Local probe uses pinned llama.cpp and GGUF. For production add FastAPI, Pydantic v2, uvicorn, pytest and hypothesis in an isolated locked environment. For original weights pin a compatible PyTorch, Transformers, PEFT, safetensors and processor/tokenizer revision via a clean load before freezing the lock. Prefer a single local process with immutable precomputed arrays and SQLite for session logs. Do not require a cloud database. Make CUDA optional. The app layer uses static HTML/JS and a thin JSON service. Provide an offline static trace when no GPU is available. Optional hosted inference needs separately approved credentials and billing. Never ship credentials to the browser.

## Contracts to implement

```json
POST /v1/read
{"request_id":"q14","catalog":"desk-1","scope":"save","mode":"proposal",
 "request":"Count each case once if solved. Any author.",
 "notes":[],"events":[[0,0,1,1],[1,1,1,0]]}
```

An illustrative response when the prediction is TSA? follows. The two-row question is for proposal mode. In certified mode compute the first table from the full-set weighted dynamic program instead.

```json
{"session":"s14","revision":0,"mode":"proposal","mask":"TSA?",
 "interpretations":["TSAA","TSAL"],"snapshot_values":[2],
 "decision":"ask","card":{"id":"w1","events":[[0,0,1,0],[0,0,0,0]],"choices":[0,1]},
 "reader_revision":"example","catalog":"desk-1"}
```

In both modes show the selected mode explicitly. No fallback from certified to proposal. The model emits only four named values. Strictly validate membership and exact field order or parse a constrained object. Keep review as a distinct return path. Record model digest, prompt hash, actual retrieved IDs, token usage, latency, decision set and errors server-side.

- `POST /v1/sessions/{id}/answer` takes request_id, expected revision, card_id and integer count or unsure. Bind to the exact prior question and catalog revision. Ignore duplicate requests by key, reject stale answers with 409. Validate the count range. Return next state or review. On impossible answers preserve the contradiction and offer restart. Do not select a nearby answer.
- `GET /v1/sessions/{id}` returns current state and a replayable, redacted trace. `POST /v1/sessions/{id}/confirm` requires explicit user confirmation of a single class, scope and revision. It returns a draft JSON definition with human-readable description, input assumptions, equivalence notes, regression triples and SHA-256. No external side effect. No free-form SQL execution.
- `GET /health` returns loaded artifact digest, grammar version and status. Reject invalid input with 422, unavailable model with 503 and an explicit form option. Cap input at 1,024 reader tokens and 10,000 local events. Refuse excessive or unordered input. Tenant isolation, retention policy and access control are prerequisites for non-local use.
- Session states are new, read, waiting, agreed, conflict, review and confirmed. Separate snapshot answers from definitions. Never silently convert one into the other. Unknown catalog, vetoed assumption, inconsistent active notes, unsupported units, timeouts and malformed outputs route to review. If no reader is available offer the three-card or slot form.

## Runtime separation

| Component | Information it receives | What may change |
|---|---|---|
| Base or adapted reader | Same prompt, authorized notes and request | Weights only for matched contrast |
| RAG | Frozen directory of train examples or authoritative current notes | Context and token cost, stored weights unchanged |
| Session | Only confirmed answers, card IDs and revisions | Belief for this request |
| Optional persistent memory | Explicitly accepted prior definitions partitioned by organization and time | Retrieved evidence, separately audited |
| Optional stack | Hosted model and approved tools | Runtime settings and maybe available evidence. Do not infer gradient updates |
| Verifier | Validated events, admissible definitions, table library | Same deterministic execution for every arm |
| Offline improvement | Development failures with independent labels and provenance | New data version, then a separately approved weight update |

Training through the Adaption app or plugin and independent export are described in [platform mechanics](ADAPTION_CAPABILITIES.md). For hosted research call Responses using the stack model ID through a server-side adapter. Keep tool access empty or explicitly allowlisted. A local orchestrator can call pure functions count(code, history) and choose_question(set, mode). Never give a stack the hidden reference, arbitrary filesystem access, or a live warehouse. Do not silently substitute a catalog model for the export.

## Demonstration and monitoring

Begin with two solved tickets. Ask for solved cases regardless of writer. Flip one-off to weekly. Expose a two-row case that reopened. Let the judge select a count, then show the resulting rule and regression tests. Show the same input through the base and released reader using their recorded outputs, both raw and checked. Let the judge edit one assumption and inspect a failure, plus a random held-out replay with no cherry-picking. Mark all replays, examples and live calls. Pair per-request details with aggregate scores, cap, denominator and confidence intervals.

Bind research deployment to loopback by default. Serve a static fallback and downloadable evaluation bundle alongside the model. A public host is optional and needs approval. Log rates of failed reads, unresolved groups, invalid choices, operator overrides, false commitments on later audits and unknown vocabulary. Flag changes by slice relative to the frozen development distribution. Quarantine novel examples for opt-in review. Roll back by release digest. Fail closed on schema changes.

## Test plan

- Existing replay asserts cross-engine consistency, 18 semantics, at most two rows per separating pair, three cards covering every inequivalent pair, no wrong answers from gold-compatible masks under truthful dialogue, request provenance, and grouping. [Optimal tree](lab/optimal.py) checks every uniform path.
- Add generated tests for ID permutations, arbitrary length histories, duplicate edits, filter order, immutable owners, empty logs, authority and revision conflicts, removal of a slot, equivalent aliases and altered statuses. Mutation-test the SQLite and Python implementations independently.
- API tests exercise stale revisions, retries, unknown fields, session isolation, oversized input, no-answer and conflicting cards. Verify the UI has keyboard navigation, readable tables, a non-color legend and no hidden calls. Re-run every committed trace against the tagged release, in an environment without training data or network after artifact download.
- Monitor training by ID and elapsed time. Record export failures and reload parity separately. A local evaluation or UI failure must not trigger another paid launch.
