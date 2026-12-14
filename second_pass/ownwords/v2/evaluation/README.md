# Paired neural diagnostic (frozen before case-level predictions)

Run the identical base and adapted model family locally through two OpenAI-compatible endpoints. Match quantization, chat template, context size, thinking disabled, hardware, server build and decoding. Use the exact original Qwen3.5-4B revision and a compatible trained export. If the export is adapter-only, merge it with the recorded base before making equivalent quantized artifacts. Record server commands and revisions separately. The harness verifies local file digests but cannot attest that a server serves those exact files.

```json
{"deadlineMs":30000,"base":{"endpoint":"http://127.0.0.1:8001/v1/chat/completions","alias":"ownwords-base","artifactFile":"path/to/base.gguf","artifact":"<actual sha256>"},"adapted":{"endpoint":"http://127.0.0.1:8002/v1/chat/completions","alias":"ownwords-adapted","artifactFile":"path/to/adapted.gguf","artifact":"<actual sha256>"}}
```

```
node second_pass/ownwords/v2/evaluation/paired.test.cjs
node second_pass/ownwords/v2/evaluation/paired.cjs config.json path/to/frozen/train.jsonl .local/fresh-paired.json fresh
node second_pass/ownwords/v2/evaluation/paired.cjs config.json path/to/frozen/train.jsonl .local/historical-paired.json historical
```

Create the output directory first. No hosted endpoint, no additional paid calls, no weights in Git. The 96 new synthetic rows are 4 views of 24 authored situations; these are diagnostic not independent human observations. They were authored after the provider aggregate first-iteration score was known, before case-level outputs. Exact prompt overlap with the frozen training file must be zero. Historical data is development-exposed and separately reported; excluded contract-incompatible rows are listed, never counted as successful. Exact reference agreement is not semantic quality. Raw invalid responses are counted separately from legal displayed candidates; timeout, abstention and transport errors count against exact agreement. Report latency as observed diagnostic latency, not deployment performance. One deterministic candidate is a practical transport test, not the preregistered beam-3 communication-effort experiment. No efficacy or clinical claims. Complete the fresh independent human-source holdout, full controller replay, calibrated slate comparison, and matched-data model comparison separately; do not claim these tasks done.

The provider run is recorded in training-run.json. The best provider win rate is not the independent evaluation score. No inference has been performed by this commit.
