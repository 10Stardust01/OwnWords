# Communication repair study

**The most useful finding** is that the same suggested sentence can be a small or large burden depending on how the writer can repair it. In this exploratory pilot, providing an extra letter at every wrong position brought three more phrases into the menu, yet saved no aggregate selections relative to just marking wrong positions and passing the rejected draft. A perfect per-reply choice between those two repair modes would still save only 38 selections out of 572. Train a better local proposal and repair model first. A routing algorithm alone has little measured upside here.

[Interactive replay](demo.html) · [First and second round results](aac/scores.json) · [Compact repair comparison](aac/controls.json) · [Forward word prediction](aac/memory.json) · [Cost-sensitive ranking](aac/rank.json)

## 1. Data, rights and limits

Source throughout is Keith Vertanen, [Multilingual Datasets for Augmentative and Alternative Communication](https://zenodo.org/records/23565608), Turk archive, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [dataset paper](https://aclanthology.org/2026.mrl-1.31/). The archive MD5 matched c5aaad77983f902f87b70b746982a855. We used only the **original English** files, before the packaged corrections, synthetic alternatives and translations. No DailyDialog. The included excerpts were sampled, lowercased, tokenized, converted to cues and used to simulate edits. Credit the author and link the terms and modifications if redistributing. Model guesses are separate research outputs, excluded from training.

The conversations are crowdsourced dialogue. There are no measured gaze trajectories, disability labels, sustained personal identity, real error logs, or speed measurements here. This is an engineering study, not a user trial. A/B identifiers are local to each six-turn dialogue. Never interpret these results as longitudinal personalization or treatment effects. All displayed content is inert.

## 2. General-agent pilot with blinded targets

[Sampling script](aac/prepare.py) takes a seeded random sample of 48 of 280 official test dialogues. For each, draw one of turns 2–6. [Input](aac/input.json) contains previous turns and the first letter of each target word. [Reference](aac/reference.json) is separate. Normalization retains ASCII letters, digits and internal apostrophes, with accents, punctuation, spacing and case limitations. There are 384 words and 1,545 token characters. None of the 48 normalized targets exactly matched a complete training or development utterance in a local check. The corpus is public, so prior exposure cannot be ruled out. **All 48 targets differ from their lowercased original string** after normalization. The study measures normalized wording. Exact punctuation and voice must be restored in a real writer.

Two fresh-context Codex reasoning agents received disjoint batches of 24 [first](aac/a.json) and [second](aac/b.json) items, no targets. Each supplied three likely expansions. We requested exact word counts, cue agreement and plausible variation. All 144 met the mechanical requirements. First suggestion matched 22/48. Top three matched 28/48. Picking the closest draft by minimum word mismatches left 54 of 384 positions wrong. The writer could in principle assemble only 31/48 whole phrases by mixing the available words across the three drafts. Missing content limits any reranker.

The [writer simulator](aac/repair.py) marks all mismatches in that closest draft. Correct positions lock. Each remaining position exposes either its initial or its first two letters (end for a one-letter word). Four separate fresh-context runs received only the history, signals and, in two arms, the rejected draft. Each returned three completions for the 20 misses. Locked words and negative feedback are *provided by the simulated writer*. They are not information inferred from the model. All predictions are saved. Fresh here means no rejected draft. It still sees approved words. This is an ablation of explicit information, not persistent memory.

| Workflow | Recovered /20 | Exact before spelling /48 | Residual wrong words | Total actions |
|---|---:|---:|---:|---:|
| Initial slate then spell every error | 0 | 28 | 54 | 767 |
| [Mark only](aac/masked_pred.json) | 13 | 41 | 17 | 620 |
| [Mark and show rejected draft](aac/marked_pred.json) | 15 | 43 | 11 | **572** |
| [Extra letter, no rejected draft](aac/fresh_pred.json) | 16 | 44 | 5 | 588 |
| [Extra letter plus rejected draft](aac/feedback_pred.json) | 18 | **46** | **4** | 573 |

For an n-word target, m marked words and p letters per marked word after hints (1 or 2), actions = n initials + 1 confirmation + p × m + sum over remaining incorrect words of (2 + length − min(p, length)). The final sum covers tapping the field, spelling the suffix and closing the word. Manual repair skips the middle hints, retains one initial and applies the last sum to the original errors. The first tap can select a word in a draft. There is no separate draft-selection fee. The same slates, not different model families, seed all four arms. The optimistic simulator knows which suggestion has fewest wrong positions, breaks ties in returned order, marks every mistake correctly, and never misclicks. It does not know future outputs when choosing a draft. The spell fallback makes eventual completion trivial. Score work and pre-fallback recovery. Real users can decline to type another letter.

### What the experiment rules out

- Supplying both the extra letters and the draft saved 194 selections relative to direct residual spelling. The 95% paired resampling interval was 2.02–6.48 actions per reply saved. **That comparison includes more evidence, another call and a different interface.** It is not an estimate of model training or memory benefit.
- Versus the same letters without draft, providing the draft saved 15 total actions, bootstrap interval −40 to +71. Only three replies became exact and one ceased to be exact. Removing item 21 eliminates the action gain. The no-draft arm repeated eight previously rejected word positions across five requests. Filtering such proposals locally leaves 16 exact recoveries. Test deterministic rejection plus refilling the freed slots before attributing value to a model's learned use of feedback.
- With the draft visible, marking without extra letters was cheaper on 16 misses, more expensive on three and tied on one. Total action difference −1, interval −46 to +55. A clairvoyant choice would take 534. A threshold fitted to these 20 examples is not evidence of a learned policy. The mark-only versus extra-letter comparison was added after inspecting early results.
- Intervals use 5,000 paired resamples of all 48 independent dialogue IDs, seed 724. They omit assistant sampling variation. Prompts were batched, with different fresh instances of one assistant family. No matched latency, reproducible model snapshot, independent commercial API, or general frontier-model ranking. Use these as falsification probes only.
- The separate cached keyboard used 1,000 selections on these same 48 target turns including confirmation. A 573-action interface with 68 slate presentations loses this apparent margin if each costs over 6.28 additional key equivalents and keyboard scanning is free. Real testing must charge attention, scan, error and latency on **both** sides. It must allow users to opt out. Credits and counts do not measure fatigue.

## 3. Local compact controls

We reused the separately verified [Unsloth quantization](https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/tree/f6d5376be1edb4d416d56da11e5397a961aca8ae) and [llama.cpp b13171](https://github.com/ggml-org/llama.cpp/releases/tag/b13171) from the first study. Windows CPU, six threads, single slot, 2,048 context, reasoning disabled. [Prompt implementation](aac/local.py) and [repair runner](aac/compact_repair.py) pin settings. No Adaption calls for inference.

- [Constrained initial expansion](aac/q4.jsonl) got zero exact replies, 59 distinct proposals out of 144 slots summed within replies, 38 matched words on the closest drafts, median 3,649.5 ms. [Unconstrained fixed examples](aac/few.jsonl) yielded no cue-valid suggestions among the first three lines per item, median 2,260 ms. Repetition and example copying are serious problems. Treat this as a failed configuration. It would be misleading to promote improvement over zero as the main result. Verify checkpoint, tokenizer, chat template, sampled decoding and plain-language sanity on the actual trainable model first.
- [Repair only](aac/compact.jsonl) used the strong agents' 20 missed drafts and two-letter clues. The local model generated only missing words in three calls per case. A deterministic merger copied locks. It recovered 1/20 phrases and offered 10/54 correct missing words. A [training-vocabulary control](aac/controls.py) using frequency, dialogue recurrence, adjacent bigrams and rejected-word exclusion recovered **3/20** and 20/54. The general agent with equivalent clues and draft recovered **18/20** and 50/54. These are proposals conditional on the same hard initial states. No end-to-end compact score can be derived from them. Collected 156 local requests altogether.

## 4. Scale test of conventional adaptation

[Forward keyboard](aac/memory.py) used all 859 training dialogues. Replayed turns 2–6 of all 280 test dialogues, 1,400 replies, 11,294 words, 43,768 token characters. Top three suggestions refresh with each typed prefix. The simulated writer accepts the first exact match if faster, otherwise types the word. The keyboard knows already-entered words. An additive score for previously mentioned words of length ≥3 decays by turn distance. Tune its weight from seven options on development only. Winner 0.03. State resets each dialogue. Speaker-only and partner-only categorize each word by the most recent mention.

| Word predictor | Simulated actions excluding final confirmations |
|---|---:|
| Frequency | 31,786 |
| Two preceding words with backoff | 28,097 |
| Plus speaker mentions only | 27,988 |
| Plus partner mentions only | 27,564 |
| Plus both | 27,447 |

The dialogue cache saved 650 selections, **2.31% relative**. The absolute reduction per character was 1.49 percentage points with a 95% dialogue-bootstrap interval of 1.22–1.75 points. Partner-only already accounts for 533 selections. These counts assume free word boundaries and no scans. This is a genuine effect of prior conversational information on this simulator. Claims of continual personalization would require an independent history of the same person.

### A local training experiment with an inconvenient result

[rank.py](aac/rank.py) fitted a small conditional log-linear word model from scratch, separate from the Adaption platform. It learned ten weights from 10,222 candidate-covered slots in 309 training dialogues, with lookup statistics from a disjoint 550. Lookup counts then used all 859 training dialogues. Features include prior accepted words, future *initials only*, frequency, local recurrence, neighboring initial patterns and length. Resolve slots left-to-right. After entering initials, accept a suggested word in one action or type the residual and close the word. For posterior p and word length L, ranking by p × (L−1) maximizes expected one-step spelling savings under this specific model.

With dialogue context, changing the ranking objective reduced word hit rate from 64.3% to 56.5% yet saved 1,029 selections (paired 95% bootstrap 827–1,239), from 40,821 to 39,792 including cues and confirmations. Compared with the same cost-based ranking without prior dialogue, context saved 824. [Full outputs](aac/rank.json). The improvement comes from scoring and context. No new neural weights were learned in these contrasts.

**Do not ship this word-by-word interface.** The ordinary cached keyboard took 28,847 including confirmations. Even charging every interword space would bring that control to 38,741. Per-word confirmation erased the gain. This is why the recommended system proposes complete drafts and repairs only marked spans. The full comparison remains to be run on the same future, independent corpus. All these results informed design and are development evidence.
