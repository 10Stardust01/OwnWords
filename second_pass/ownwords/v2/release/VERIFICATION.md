# OwnWords · Verify the public release

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

## Check the weights and editor

The model published on [Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) and [Kaggle](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) is the same 1,285,207,552-byte GGUF. The [publication record](PUBLISH.md) identifies both releases. The model SHA-256 is

`105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950`

Extract the editor kit, open a terminal in the directory containing Evidence and use Node 24. The second command additionally checks a local copy of the model.

```sh
node Evidence/verify.cjs
node Evidence/verify.cjs --gguf PATH_TO_GGUF
```

The verifier checks task, domain and stratum totals, saved digests, threshold arithmetic, and the packaged controller. It cannot regenerate individual neural outputs or confidence intervals from aggregates alone. Evidence/README.md explains how to reproduce the separate keyboard studies with the frozen v4 and v5 predictors. To see real inference, use the [executed notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) or [load the model in the browser](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model).

The selected run’s exported curriculum matches the [pre-existing lock](../evaluation/tm2-prospective-lock-plan.json) after restoring source order and canonical serialization. See [the data checks](../training/audit/README.md). This verifies dataset contents. It does not recreate the provider's training process or the conversion from base weights.

## Verification history

**17 December 2026.** The [original 2B checkpoint](original-2b.json) was received and checked. The [selection comparison](../evaluation/SELECTION.md) and later [prospective comparison](../evaluation/TM2-REPORT.md) used different data. Publication followed the selection decision.

**16 December 2026 · RC1.** The following tests describe the staging build. Its package manifests, timings and earlier adapter limitations apply to that build. For current setup, use the [walkthrough](DEMO.md).

* Compared the actual archive members and extracted model and template against the deployment receipt and [previous audit](../evaluation/2b-deployment-smoke-audit.json). The 1,285,207,552-byte GGUF has SHA-256 105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950. Its template is d78de6bee4c952ca3145eb161921560a6ede7b59a34e7e4be815f3c5386b4364. The file is an integrated text model. The runtime does not need a separate base download or adapter.
* Compared 284 tensors, 24 blocks, hidden width 2048, tokenizer vocabulary, merges, chat stop and pad IDs against the pinned [public Qwen reference](https://huggingface.co/Qwen/Qwen3.5-2B/tree/15852e8c16360a2fea060d615a32b45270f8a8fc). All 248,070 public token mappings and 247,587 BPE rules agree. The model has 250 additional vocabulary positions. The text configuration EOS differs from the chat tokenizer EOS. The actual GGUF follows the chat tokenizer. See [artifact audit](artifact-audit.json).
* The embedded template equals the deployed Jinja. The deployed template omits the public standalone template's guard for missing user queries. Five direct Jinja comparisons and [eight native server probes](token-parity.json) matched for supported single-user text, including mixed scripts, emoji, repeated spaces and newlines. These tests do not establish behavior for tools, multimodal input or arbitrary templates.
* Built separate Kaggle and HuggingFace payloads and checked equality of all seven files. SHA-256 of SHA256SUMS on both was 395a6fa35cb954c54f539d046bcbf798a8e3881b086c53b93d8dd75df6287bfe. A separate Writer.zip contains only the compiled editor, launcher, inference bridge, broker, notices and instructions. No model bytes, DLLs, private ledger, raw training rows or credentials in that ZIP.
* Actual local fresh process measurements are below. Times exclude prelaunch SHA verification and the browser. Caches were uncontrolled. This is a smoke check with one observation per configuration, not a performance distribution or a hub download test.

| Local package | Runtime | Health ms | Warm request ms | Live broker repair ms |
|---|---|---:|---:|---:|
| Kaggle | CPU four threads | 6775 | 928 | 1918 |
| HuggingFace | Intel Arc Vulkan | 3783 | 406 | 503 |

Both used the same provisional model and b13171. Both passed release/live.cjs including actual count worker algorithm, real loopback model, immutable local publication, deliberate recheck, old-ticket rejection, exact acceptance, canceled review, rejection of nonfresh confirmation, explicit confirmation, phrase memory, context clearing and stale response rejection. The Node harness drives the controller directly. Browser testing separately exercised the bundled worker, synthetic guided repair, manual review cancellation, saving and reuse, new-message isolation, clearing, rapid edits, scan-timed capitalized repair and F9. The actual local proposal included “whether” where the neural reader offered “without”. The application never sent a message externally. Physical switches and screen readers were not tested.

In RC1 a writer could explicitly request a check even if a local offer already occupies the slot. The old ticket is revoked. The controller can keep a valid same-draft lease. The new window waits for the requested answer or falls back to the local candidate after a bounded wait while typing remains available. Direct and scan timing are unchanged for ordinary edits. The stronger memory safeguard turns neural processing off when a phrase is saved. Deleting saved phrases cannot silently restart processing on recalled text.

## Limits of the original RC1 check

The locally discovered standalone adapter identified itself as Qwen3.5-4B and failed the 2B identity check. It was excluded. The original 2B adapter bytes and exact provider training revision are unavailable here. The supplied conversion receipt records the source adapter, merge, conversion and 32-example parity. We did not reproduce that merge from original weights. The conversion's 25/32 parity with the merged model is a material limitation. A stronger checkpoint must have its own trusted source receipt, base and license review, template and tokenizer tests, clean load and comparative results. Do not copy this candidate's metadata to new weights.

The [upstream license](https://huggingface.co/Qwen/Qwen3.5-2B/blob/15852e8c16360a2fea060d615a32b45270f8a8fc/LICENSE) was included verbatim. The upstream file listing contained no separate NOTICE. Retain the [Apache 2.0 provisions](https://www.apache.org/licenses/LICENSE-2.0), required attribution and modification disclosures. The original English Turk dialogues are credited in NOTICE.txt with the [source](https://zenodo.org/records/23565608) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Other subsets can have different terms. No DailyDialog material is claimed. Verify the operative Adaption export agreement and derived-weight rights in the coordination workflow. The [download documentation](https://docs.adaptionlabs.ai/autoscientist/download-the-model/) and a downloadable artifact do not settle redistribution rights. The subsequent [publication record](PUBLISH.md) identifies the released artifact.

## Reproduce the original RC1 checks from the repository root

Use Python 3.12 with gguf 0.17.1, tokenizers 0.22.2, Jinja2 3.1.6, MarkupSafe 3.0.3 and their dependencies. Use Node 24.19. Supply the previously exported results.zip locally. Extract only the GGUF and template named above from its ownwords-2b-deployment folder to .local/ow2. Do not extract arbitrary archive paths. Store config.json, tokenizer.json, tokenizer_config.json, chat_template.jinja and LICENSE from the pinned public reference under .local/ow2/upstream. Save the public Hugging Face model revision API JSON as revision.json there. The expected reference digests are in artifact-audit.json. No credentials or private keys are needed for public metadata.

    python -B second_pass/ownwords/v2/release/verify.py .local/ow2 PATH_TO_RESULTS_ZIP audit-new.json
    python -B second_pass/ownwords/v2/release/package.py .local/ow2 ../OwnWords-RC-new
    node ../OwnWords-RC-new/Writer/release/start.cjs ../OwnWords-RC-new/HuggingFace .local/ow2/vulkan/llama-server.exe arc

In another terminal run

    python -B second_pass/ownwords/v2/release/parity.py .local/ow2/upstream
    node second_pass/ownwords/v2/release/live.cjs ../OwnWords-RC-new/HuggingFace/model.json

Stop the launcher, repeat with Kaggle and the CPU binary and cpu argument. See [demo](DEMO.md). For new candidates keep the model.json contract and current protocol only when the template and full-reply semantics are compatible. The packager deliberately pins this release's audit. Replace the audit and model card through a separate review for other weights. No benchmark answers enter the runtime.
