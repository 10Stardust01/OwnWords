# OwnWords · Release guide

**18 December 2026 · Editor 6.2 · OwnWords-2B Q4_K_M**

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

## Choose a starting point

| Goal | Where to start | What runs |
|---|---|---|
| Try completion, repair or initials | [Browser writer](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=space) | The instant local predictor needs no model download. |
| Compare instant and neural suggestions | [Live example](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) | Choose **Load model** to fetch and verify 1.29 GB. The model runs on this device. |
| See real inference without downloading weights | [Executed notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) | CPU generation with the published model. The homepage also includes a labeled recorded example. |
| Run from source | [Browser build](browser/README.md) or [native setup](second_pass/ownwords/v2/release/DEMO.md) | The browser uses WebAssembly. The native editor can use llama.cpp on CPU or Intel Arc. |
| Check the release | [Verification guide](second_pass/ownwords/v2/release/VERIFICATION.md) | Run the evidence checks, verify the model digest and replay the separate keyboard studies. |

## What changed

The current editor separates the next accepted word from sentence punctuation. Select “you” after “Thanks!” to get “Thanks! you”. Existing spaces remain intact. The phone layout puts instant suggestions next to the message. Browser and desktop builds share the word predictor and spelling dictionary. The desktop editor starts in Selective mode with spacing off. Choose **More suggestions** and enable **Space before the next word** to match the browser defaults.

The [Hugging Face model](https://huggingface.co/Div0110/OwnWords-2B) and [Kaggle variation](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) contain identical weights. The model and original evaluation results are unchanged. Use each host’s own documentation and manifest. The [publication record](second_pass/ownwords/v2/release/PUBLISH.md) explains the different card revisions.

## Which results describe which system?

| Evidence | Scope |
|---|---|
| [Model selection](second_pass/ownwords/v2/evaluation/SELECTION.md) | 200 development repairs informed the choice of a whole-reply model. The decision record preserves the approval state on the day of selection. Publication followed. |
| [Prospective comparison](second_pass/ownwords/v2/evaluation/TM2-REPORT.md) | The selected 2B model recovered 647 of 1,120 references against 218 for the base. The original hybrid saved 0.81% simulated effort. |
| [Spacing](https://ownwords-2b.afloatdolphin9.chatgpt.site/#keyboard-study) and [initials](https://ownwords-2b.afloatdolphin9.chatgpt.site/#recovery) | Separate local simulations found 8.25% and 11.28% savings under different comparisons. The evidence kit keeps the benchmark predictors fixed. |
| [Training analysis](second_pass/ownwords/v2/training/README.md) | The 5,000-row Visualize sample and the full curriculum audit were both retrospective. |

The 6.2 fixes have functional regression tests. Human typing speed, clinical benefit and a new end-to-end effort result for this release remain unmeasured. The [root checksum list](SHA256SUMS.txt) covers the earlier MetricWitness archive. Use the manifest in the editor kit for this release.
