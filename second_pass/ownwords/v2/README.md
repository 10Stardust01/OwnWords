# OwnWords engineering guide

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

The v2 directory holds the controller and evaluation code shared by the current editor. The browser interface is in [browser](../../../browser). The version in this directory name refers to the underlying engineering project. The user-facing editor is 6.2.

## How a suggestion reaches the writer

1. The [local predictor](../../../browser/local-policy.cjs) uses the draft, recent context and the writer’s policy. The browser and desktop builds share its spelling dictionary. The original selective predictor in ui remains available for reproducing earlier work.
2. The optional [browser reader](../../../browser/automatic.js) waits for a pause. The [desktop reader](inference/neural-reader.cjs) works with the local llama.cpp broker. Each path checks that a response still belongs to the current message.
3. The [validator](core/bridge.cjs) checks exact spelling cues, rejected words, locked words and separators. For completion it checks the final word boundary and the 4,096-character limit.
4. The [controller](core/controller.cjs) tracks revisions and confirmation. Selecting a suggestion only updates the draft. Showing it requires another deliberate action.

[Native setup](release/DEMO.md) · [Browser build](../../../browser/README.md) · [Training and review](training/README.md) · [Model selection](evaluation/SELECTION.md) · [Prospective results](evaluation/TM2-REPORT.md)

## Reproduce the checks

Run from the repository root with Node 24 and Python 3.12. The shell must expand the test file pattern.

```sh
node --test second_pass/ownwords/v2/*/*.test.cjs
python -B second_pass/ownwords/v2/training/test_curriculum.py
python -B second_pass/ownwords/v2/training/test_pilot_curriculum.py
node second_pass/ownwords/v2/training/paired-format.cjs --check
```

The curriculum test reconstructs the public pre-review data. The pilot test uses synthetic inputs to exercise intake and review. The [evaluation guide](evaluation/README.md) explains why archived lowercase cues and current case-sensitive validation are tested separately. See [release verification](release/VERIFICATION.md) for the model and evidence checks.
