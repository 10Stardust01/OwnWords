**Looking for OwnWords?** [Open the current release guide](../OWNWORDS_RELEASE_READINESS.md). This directory also preserves the earlier research handoff.

# Second-pass research handoff

Start with [the decision](DECISION.md) and open [demo.html](demo.html) offline. The demo replays actual suggestions on selected examples. It contains no live model, tracking, speech or send operation.

- [AAC results](AAC_RESULTS.md) explains the dialogue, local inference, controls, uncertainty and negative findings.
- [Build plan](BUILD.md) describes the learning target, verifier, privacy boundaries, platform intervention and release gates.
- [Continuous learning](CONTINUOUS_LEARNING.md) separates documented inference features from hypotheses and works through the public-rule case. The build plan applies those findings to communication.
- [Public-sector regression study](RULE_CHANGE.md), [migration tests](EVOLVING_WORK.md) and [field alternatives](FIELD_RESEARCH.md) give the main competing directions.
- The [first decision](../DECISION.md) and its evidence are preserved. The ZIP includes the unchanged first-pass files at its root to resolve all cross-references. Open second_pass/DECISION.md for the current recommendation. This is an internal working package. Do not publish it wholesale.

## Reproduce

From the package root use Python 3.12, standard library only. On this workstation the bundled executable can replace python in the commands below. Node 24 was used for the optional demo logic smoke test.

```text
python second_pass/verify.py
node second_pass/demo_test.cjs
```

This checks saved agent outputs, the reduced regression cases, simulated costs and manifest. It does not call any model. The DOM stub tests 16 control combinations, not visual layout. To repeat the corpus-dependent experiments, place Keith Vertanen's [Turk archive](https://zenodo.org/records/23565608/files/turk.zip) under second_pass/.cache/turk.zip. The verified archive is already in this workspace, excluded from the ZIP. Then run

```text
python second_pass/verify.py --corpus
```

This re-creates the sampled cases, controls, training candidates, chronological cache metrics and fitted word ranker. It also checks the test sample against complete train/dev targets. Full verification takes longer. The generated candidate file is private working data at second_pass/.cache/train_candidates.jsonl. Its SHA-256 and counts are in [generation.json](aac/generation.json). Official held-out conversations were used for exploration. A future confirmatory comparison needs new data.

The original Q4 model and Windows runtime under the workspace's .local folder are separate from the ZIP. See [the original runtime record](../FEASIBILITY_RESULTS.md). In a scratch copy with those dependencies, use aac/local.py, aac/local.py --few and aac/compact_repair.py for new local measurements. They require fresh output filenames and a free loopback port 18849. Retain the recorded logs unchanged in the reference package. General-agent predictions were obtained in separate blinded sessions and cannot be regenerated deterministically. Replaying the saved JSON measures their observed performance. The pandas experiment and additional corpus diagnostic are documented inline with their own dependency and data requirements.

## Attribution and scope

Original English dialogue excerpts in aac and demo.html derive from Keith Vertanen, [Multilingual Datasets for Augmentative and Alternative Communication (AAC)](https://zenodo.org/records/23565608), Multilingual Turk original, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alterations include sampling, tokenization, lowercasing, abbreviation, masking and simulated edits. Generated candidate responses are separate. The policy replays are newly written abstractions of publicly documented differences with source links in pilot/episodes.json. No government system was accessed or reproduced.

This research and code were created with AI assistance. Review source licensing and competition disclosure before release. The pilot does not show improvements in speech, writing speed or real assistive use. No production use, platform training or publication is implied.
