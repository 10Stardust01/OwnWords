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
