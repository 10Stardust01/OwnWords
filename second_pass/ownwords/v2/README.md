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
