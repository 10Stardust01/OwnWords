# OwnWords v2 engineering
This increment preserves the verified v1 application. It adds two offline primitives, not a new deployed system.

- `core/planner.cjs`: exact bounded slate selection including the empty slate and explicit unknown mass, plus a one-step expected-cost question decision. Candidate costs and predictive branch probabilities must be supplied by a calibrated reader/controller. The module does not estimate those probabilities or consume actual held-out letters. The tests use synthetic scenarios; no improvement on the real benchmark is claimed.
- `training/curriculum.py`: candidate supervised curriculum using only hash-checked v1 training rows and lineage. Adds a next-word task with literal left context and a partial word (or empty prefix), distinct train-source replies and deterministic sampling. The new prompt must be shared by the inference adapter. No platform-generated or preference examples are included yet. Existing v1 files remain unchanged.

Run from the repository root:
```sh
node second_pass/ownwords/v2/core/planner.test.cjs
python -B second_pass/ownwords/v2/training/test_curriculum.py
python -B second_pass/ownwords/v2/training/curriculum.py --out /tmp/ownwords-candidate
```
Do not upload the candidate until reviewed and separately approved. Next integrate reader adapters and authoritative revision state, add reviewed on-policy and Adaptive Data repairs, freeze an independent evaluation and price the actual model order. The existing platform hold remains in force.

## Inference boundary and writer authority

`core/bridge.cjs` validates the handover protocol and independently checks locks, separators, prefixes, bans, ticket, model artifact and timing. `core/controller.cjs` owns revisions, profile/model epochs, candidate activation and one-use explicit review. `inference/count-reader.cjs` connects the actual existing local count model to this protocol. It is base-only and must never be labeled as the adapted neural model. The completion prompt follows the curriculum's JSON field order and labeled turn format. Completion is end-of-text only in this increment; the future UI must suppress it for selections and unsupported caret positions. Gesture freshness is an input contract, not a claim of physical-device validation.

Run `node second_pass/ownwords/v2/core/bridge.test.cjs` for the fixture, stale response, confirmation and local reader integration checks. No neural serving, UI wiring, external deployment or platform operation has taken place.

## Local neural reader adapter

`inference/neural-reader.cjs` supports a separately launched loopback-only OpenAI-compatible model server. Configure the base and adapted aliases and SHA-256 identities only after independently checking the actual checkpoint and loader configuration. A server-reported alias is not cryptographic proof of loaded weights. The same task prompt, decoding request and output filter apply to both arms. Server support for deterministic multi-return and actual latency must be checked; there is no claim of beam parity, actual inference, or adapted performance from this adapter. Personal phrase memory and comparison scoring are not wired into this first neural arm. The count model remains a separate comparator. Tests cover all 12,460 original training prompt formats, and simulated transport/filter behavior, not actual Qwen execution.

## Reviewed Adaptive Data integration

`training/pilot_curriculum.py` consumes only locally supplied returned JSONL and explicit digest-bound review decisions, checks the original pilot source hashes, applies the handover feasibility gate (20 mechanically valid, 15 approved and usable pairs), and derives marked/prefix views while retaining authored targets and the 16,384-row budget. Unknown/duplicate rows or stale review block the merge. A failed gate writes only a report and review log. Use a fresh excluded output directory such as `.local/ownwords-pilot-v2`. Never publish private review material. Tests generate deliberately artificial replacement words to exercise mechanics; they are not accepted platform examples or proof of semantic plausibility. The actual pilot remains unrun and the remote spending hold is unchanged.

## V2 writer surface (initial integration)

Build using `node second_pass/ownwords/v2/ui/build.cjs .local/ownwords-v2` and open `.local/ownwords-v2/editor.html`. The writer uses the existing count model, explicit review, optional session phrase memory, full text, initials and marked repair. No remote inference. This is an initial browser integration, not a completed accessibility release. Switch/dwell mechanics are isolated in access.cjs and unit-tested; they are not wired into the DOM yet. Browser interaction, focus stability, deliberate gesture handling, repair and undo edge cases and device tests remain open. No clinical or accessibility conformance claim.
