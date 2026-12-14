# Local pilot and reproduction

**13 December 2026 · exploratory only.** We measured an existing quantized model, a separate blinded assistant, conventional baselines and exact controllers. No Adaption model was trained or served. There is no measured fine-tuning gain, deployment result or competition score.

## Findings that change the decision

1. A four-character answer was a poor small-model interface. The instruction-only constrained run repeated E?A? on 28/32 cases. Named slots and decomposed requests improve different metrics. Use a strong decomposed baseline even though it costs four calls.
2. A general reasoning assistant solved every reference label in a single blinded batch. A compelling contribution would be a small owned model approaching that quality on independent requests with lower deployment requirements. A claim that powerful assistants cannot do this is untenable.
3. A fixed form can identify any supported definition with three small examples under truthful answers. A learned proposal can be wrong. The most credible workflow keeps every possible meaning until user evidence rules it out and uses model predictions only to order questions.
4. The language gap is large enough to investigate. There is no evidence yet that SFT transfers beyond the generator. Testing on templates alone would strongly favor the template parser.

## Exact computations

The Python and SQLite implementations agreed on all **19,680** code-history combinations. There are 820 histories up to length three, 24 concrete definitions, 108 partial masks and 18 distinct functions. The proof in [Algorithms](ALGORITHMS.md) extends equivalence to arbitrary length for the stated grammar. [Set cover](lab/suite.py) found three separating cards. [Dynamic programming](evidence/optimal.json) found a minimum mean of 46/18 questions under a uniform prior and three-question cap. The challenge mixture differs from uniform. It takes the same uniform-policy tree 2.632 questions on average there.

## Reading the pilot results

[All cases and predictions](evidence/cases.json) · [metrics and certificate](evidence/results.json) · [32 paired-language inputs](lab/challenge.txt) · [training seeds](evidence/seed.jsonl)

Each of the 32 challenge requests has a gold set of allowed definitions. Exact means equal sets after grouping behaviorally identical definitions. F1 is the mean set F1. False commit is the fraction of all requests initially settled incorrectly for a saved definition, including premature commitment. It does not measure later errors after clarification.

In the **two-answer experiment**, the system trusts its predicted set, asks at most two minimax questions and commits when one interpretation remains. A truthful simulator answers for every possible gold behavior, equally weighted within each request. Remaining outcomes are conflict or deferral. In the **certified experiment**, the reader supplies half the prior mass, all 18 behaviors remain possible, and answers alone eliminate them. Every simulated path must recover the true meaning within three questions. The last column measures mean effort for that different controller.

| Reader | Exact /32 | Set F1 | False commit | Correct in ≤2 | Wrong in ≤2 | Certified questions |
|---|---:|---:|---:|---:|---:|---:|
| All interpretations | 1 | .235 | 0% | 23.8% | 0% | 2.632 |
| Training lexicon rules | 1 | .240 | 0% | 28.5% | 0% | 2.609 |
| Averaged perceptron | 1 | .298 | 3.1% | 48.3% | 31.0% | 2.439 |
| Nearest seed | 2 | .252 | 18.8% | 33.9% | 45.6% | 2.489 |
| Qwen basic code | 0 | .157 | 0% | 22.3% | 75.6% | 2.740 |
| Qwen four fixed examples | 1 | .134 | 62.5% | 11.1% | 88.9% | 2.740 |
| Qwen four retrieved examples | 1 | .272 | 18.8% | 41.7% | 53.4% | 2.437 |
| Qwen named fields | 4 | .268 | 59.4% | 29.7% | 66.1% | 2.482 |
| Qwen four separate questions | 3 | .434 | 3.1% | 62.5% | 28.1% | 2.335 |
| Blinded general agent, batched | 32 | 1.000 | 0% | 97.9% | 0% | 2.076 |
| Gold set supplied | 32 | 1.000 | 0% | 97.9% | 0% | 2.076 |

No Qwen variant got both members of any of the 16 pairs exactly right. The named reader got 3 raw masks right and 4 behavior sets right. Case 8 is evidence for behavioral scoring. PAAL and PAAA agree because latest-only preserves all requesters when there is no filtering. In cases 24 and 25 a vote changes whether only the final ticket state matters. The named model predicted TSAA twice. [Try the example](demo.html). Even a gold set leaves some requests unresolved at two questions, so episode performance is not solely a reader score.

The four-call reader saves 0.297 simulated questions relative to the uniform tree on this pilot, only 0.104 versus the perceptron. A subsequent [frequency control](lab/frequency.py) distributes each seed's vote equally over its compatible classes, adds one pseudocount per class and builds a single fixed decision tree without reading new text. It takes [2.416 questions](evidence/frequency.json) on the same requests, shrinking the four-call advantage to **0.081**. Comparing 2.335 to 2.076 suggests limited additional savings along the same prior design even with a perfect reading. These differences are descriptive. Measure whether savings outweigh model latency. A truthful simulated answer has zero cognitive cost here.

### Conventional stress tests

Averaged perceptrons use token and bigram features, five passes and one predictor per slot. Retrieval uses lowercase token-set Jaccard, with seed order breaking ties. Rules know the training grammar. Seeds are generated before evaluation, and exact text duplicates cause whole paired groups to be removed. The shift deliberately changes vocabulary while preserving much of the scaffold. These are diagnostic comparisons. The lexical rule is deliberately tied to the original expressions.

| Exact set | Controlled, 240 | Reworded, 238 |
|---|---:|---:|
| Training lexicon rules | 100.0% | 0.42% |
| Perceptron | 73.75% | 2.94% |
| Nearest seed | 15.83% | 0.84% |

One reworded pair was removed for training overlap. The rules passed all 1,600 seed labels. This is an implementation check and evidence that a rules engine can solve structured input. The renderer and rules share a lexicon. The shift is artificial, not a prevalence estimate. A stronger parser could recognize additional expressions.

### Provenance, runtime and limitations

- Local [Unsloth Qwen3.5 2B Q4_K_M](https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/tree/f6d5376be1edb4d416d56da11e5397a961aca8ae) on [llama.cpp b13171](https://github.com/ggml-org/llama.cpp/releases/tag/b13171), Windows CPU x64, six threads, single slot, context 2,048, greedy seed 11, reasoning off, constrained grammar. Model SHA-256 aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223. Runtime archive SHA-256 5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef. Both hashes verified. This is a third-party quantization, not the original Adaption training checkpoint.
- [Basic, fixed and retrieved](evidence/probe.jsonl), [named](evidence/named.jsonl) and [decomposed](evidence/slots.jsonl) logs contain the actual prompts, indices, model hash, predictions, usage and timing for **256 local requests**. Basic, fixed, retrieved, named and decomposed modes reported 4,640 / 10,289 / 11,598 / 7,392 / 12,930 total tokens across 32 cases each. Median milliseconds per case were 1,852 / 3,499 / 4,110 / 3,153.5 / 4,835. Four-call latency is the sum of individual request times. One sequence each, with prefix caching, sequential mode order and no server startup in timing. These are observed costs, not production benchmarks. Named and per-slot prompts were added after inspecting early failures. They are exploratory.
- [Blinded input](evidence/blind_input.txt) and [agent-returned labels](evidence/blind_original.txt) record a fresh-context Codex reasoning agent asked to read only the shuffled unlabelled requests. No gold supplied. It saw both members of every pair together, had a different decoding and reasoning budget, and belongs to the same assistant environment that wrote the requests. Its 32/32 establishes a serious prompt-only objection. It is not an independent human annotation, a controlled API result or a result for all commercial assistants.
- Some wording is debatable. For example “a human write counts” may leave automated writes unresolved. Current labels are author-intended conventions. A stricter dataset must mark or adjudicate those cases before training. There are only 16 challenge groups. No inferential significance, multilingual, new-industry, production impact or real user-time claim. No hosted stack, retrieval index, persistent memory, adapted weights, larger open checkpoint, exported adapter, release parity or release rights were tested.

## Reproduce offline from project root

Python 3.12.14 ran the standard-library evaluation. Any compatible Python 3.12 installation can replace the runtime path. The replay uses saved predictions, regenerates training features and diagnostics, checks the actual prompt strings and reruns the exact controllers. The three generated files were reproduced byte for byte in a second directory.

```powershell
$python = "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
& $python lab/evaluate.py
& $python lab/optimal.py
& $python lab/frequency.py
foreach ($f in 'results.json','cases.json','seed.jsonl') {
  (Get-FileHash "evidence/$f").Hash -eq (Get-FileHash "private/replay/$f").Hash
}
```

For fresh local inference, keep the verified binary folder and model under .local as on this machine or pass --server and --model. Use fresh output names. The runner starts and stops its own loopback-only process on port 18847. Reproduction across systems may differ. The saved pilot is immutable input to the scorer. For a new experiment copy the project to a separate run directory and place the new logs under the expected evidence names there.

```powershell
& $python lab/probe.py --out private/probe.jsonl
& $python lab/probe.py --modes named --out private/named.jsonl
& $python lab/probe.py --modes slot0 slot1 slot2 slot3 --out private/slots.jsonl
```

Keep the [evaluation plan](EXPERIMENT_PROTOCOL.md) separate. Replaying these same cases after training would provide development evidence only.
