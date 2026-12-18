# OwnWords evaluation guide

Read the [1,120-task comparison](TM2-REPORT.md) for the released 2B model. The [development comparison](SELECTION.md) explains model selection. The [public evidence kit](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip) includes aggregate verification and the TicketTalk replays.

## Why capitalization matters

The original diagnostic below used lowercase spelling cues. Its prompt construction is preserved. The current editor treats an explicit repair prefix as case-sensitive. For example, a lowercase “t” cannot authorize “Thursday”. In 12 synthetic repairs this makes the expected reference ineligible under the current rule.

For the 3,888 historical rows, the strict subset contains 2,824 references. The remaining 1,064 differ in cue case. Tests check every exclusion and preserve the original prompts. A second set of synthetic contract checks uses case-preserving hints to exercise all 96 mock responses. The reference only supplies case during test construction or diagnosis. The runtime never reads a reference answer.

## Earlier 4B paired neural diagnostic

This section documents the earlier experiment. Its model and configuration are separate from the published 2B comparison.

Run the identical base and adapted model family locally through two OpenAI-compatible endpoints. Match quantization, chat template, context size, thinking disabled, hardware, server build and decoding. Use the exact original Qwen3.5-4B revision and a compatible trained export. If the export is adapter-only, merge it with the recorded base before making equivalent quantized artifacts. Record server commands and revisions separately. The harness verifies local file digests but cannot attest that a server serves those exact files.

```json
{"deadlineMs":30000,"base":{"endpoint":"http://127.0.0.1:8001/v1/chat/completions","alias":"ownwords-base","artifactFile":"path/to/base.gguf","artifact":"<actual sha256>"},"adapted":{"endpoint":"http://127.0.0.1:8002/v1/chat/completions","alias":"ownwords-adapted","artifactFile":"path/to/adapted.gguf","artifact":"<actual sha256>"}}
```

```
node second_pass/ownwords/v2/evaluation/paired.test.cjs
node second_pass/ownwords/v2/evaluation/paired.cjs config.json path/to/frozen/train.jsonl .local/fresh-paired.json fresh
node second_pass/ownwords/v2/evaluation/paired.cjs config.json path/to/frozen/train.jsonl .local/historical-paired.json historical
```

Create the output directory first. The 96 synthetic tasks cover four views of 24 authored situations. They were written after the provider aggregate was known and before individual model outputs were reviewed. The diagnostic checks exact prompt overlap with the frozen training file. Report development-exposed historical tasks separately and retain the exclusion list. Exact reference matching cannot establish semantic quality. Timeouts, abstentions and transport errors count against exact recovery. Raw invalid responses and legal displayed candidates are separate measurements.

For the production model, use the [2B release record](../release/PUBLISH.md). The provider's win rate and the prospective Taskmaster-2 results measure different things.
