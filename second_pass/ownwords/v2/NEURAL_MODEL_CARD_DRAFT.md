# OwnWords-2B · Model development notes

**For the released model, use the [current card](release/MODEL_CARD.md), [verification guide](release/VERIFICATION.md) and [public weights](https://huggingface.co/Div0110/OwnWords-2B).** The notes below record the 16 December candidate review. The release and prospective study followed on 17 December.

<details>
<summary>Original candidate notes and pre-release checklist</summary>

# OwnWords 2B — candidate neural model card (internal release draft)

Status: 16 December 2026. Proposed release candidate, not a public release or proof of final artifact verification. Do not publish this draft as-is until the license, weights, model hub versions and cold reload are verified.

## Model and purpose

OwnWords is a local-first English assistive text-entry research system. Its specialist neural reader proposes a writer's likely intended text from dialogue, marked errors and partial spelling. The editor preserves locked words, separators and typed prefixes, rejects stale or invalid proposals and requires explicit review and fresh confirmation before display. The model itself is not the editor and does not enforce all of these safeguards. It is not a clinical device, autonomous communication system or substitute for writer control.

- Candidate: Qwen/Qwen3.5-2B with a supervised LoRA adapter trained using Adaption AutoScientist.
- Run: f80ceebb-01cc-4cdb-8aa3-99f8a770e1ce; one completed iteration; provider internal win rate 85.9%, **not** independent accuracy.
- Recorded public reference revision: `15852e8c16360a2fea060d615a32b45270f8a8fc`. Exact provider training revision remains unverified; do not represent the public reference as the proven training revision.
- Adapter receipt SHA-256: `4181a3bb7c0b0cfcb526ee8314f6bfc6a01e1bc43ed5d7e5425022139657e939`; tensor bytes were not supplied to the independent coordination audit.
- Q4_K_M deployment conversion receipt SHA-256: `105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950` (1285207552 bytes); template SHA-256: `d78de6bee4c952ca3145eb161921560a6ede7b59a34e7e4be815f3c5386b4364`. These are reported conversion hashes, not independent public download verification.

## Training and data

16,384 supervised instruction rows from 843 training conversation groups; four equally sized task categories (initials, marked repair, prefix-guided repair, completion). Original English crowdsourced dialogues: Keith Vertanen, Michigan Technological University, Multilingual Datasets for Augmentative and Alternative Communication, [Zenodo](https://zenodo.org/records/23565608), CC BY 4.0. Cues, synthetic errors, locks and prompts were derived; source utterances retained as targets. The reviewed curriculum records 336 platform-derived rows (2.05%), not 16,384 independently generated utterances. Confirm the actual uploaded digest against the training receipt before finalizing this attribution. Data are not records of actual AAC device use. See [dataset card](../data/DATASET_CARD.md) and [quality evidence](training/task-specific-quality-evidence.json).

Recorded resolved recipe: LoRA rank 64, alpha 128, dropout .05, three epochs, learning rate 1e-4, completion-only loss, cosine schedule, max batch, no claim of an independently verified seed or exact provider split. Report the platform settings as receipts, not a fully reproduced training run.

## Evaluation

Development-exposed external Taskmaster-1 dialogue suite: 800 correlated cases in 200 conversation groups. Exact reference match, removing terminal CR/LF only. Independent re-score of archived predictions, not a prospective test or direct clinical measure.

| Task | Public 2B reference | Adapted 2B |
|---|---:|---:|
| Initials | 0/200 | 5/200 |
| Marked repair | 29/200 | 124/200 |
| Prefix-guided repair | 44/200 | 133/200 |
| Completion | 7/200 | 121/200 |
| Overall | 80/800 (10.00%) | 383/800 (47.875%) |

Paired difference +37.875 percentage points; descriptive group interval +33.75 to +42.125 points. This measures the difference to the named public reference under the archived setup, not an isolated Adaptive Data effect. The 4B matched intervention did not demonstrate a material overall advantage over its fine-tuning control. Do not compare provider win rates across experiments.

The 32-case development conversion smoke test recorded 18 exact outputs for each of unmerged, merged and quantized versions, with imperfect output parity. Do not transfer the 800-case exact score to the GGUF without a matched evaluation of that artifact. On 48 exposed synthetic repairs, strict boundary ranking was 430.5 ms median versus 552 ms full generation, but p95 rose to 829 vs 650 ms; simulated effort improvement was inconclusive. Full-reply generation remains the production choice.

## Intended and out-of-scope use

Use only as optional suggestions, with literal typing available, local validation and deliberate user acceptance. Exact match does not measure semantic usefulness, fatigue or communication speed. Weak initials recovery, ambiguous intent, rare words, capitalization, timing and multi-token fragments remain limitations. Do not use unattended to send, speak or make decisions on someone's behalf. The model's training and current evaluation are English-only; no accessibility conformance or medical efficacy claim.

## Release verification gate

Before making a model hub public: check adapter bytes and actual base compatibility; verify original model license and notices and training/export distribution rights; complete clean allowlist, model card metadata and attribution; provide exact load instructions for the verified artifact; reproduce a cold load and representative predictions; publish the same canonical weights to Hugging Face and Kaggle with immutable version identifiers and compare downloaded hashes. Keep credentials, raw private ledgers, prospective answers, internal logs and unrelated files out of both releases. The newer three-arm format experiment remains optional and untrained; the frozen Taskmaster-2 benchmark is not used for tuning.

Evidence: [external audit](evaluation/2b-external-audit.json), [conversion receipt audit](evaluation/2b-deployment-smoke-audit.json), [boundary study](evaluation/BOUNDARY_STUDY.md), [release readiness](../../../OWNWORDS_RELEASE_READINESS.md). AI assistants contributed to implementation, research, review and documentation; participant review and submission responsibility remain explicit.


</details>
