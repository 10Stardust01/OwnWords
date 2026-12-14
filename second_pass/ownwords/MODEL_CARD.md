---
language:
- en
tags:
- assistive-communication
- text-entry
- n-gram
- predictive-keyboard
- offline
---

# OwnWords · Local English model v1

OwnWords helps a writer enter and revise a message. It suggests words or whole phrases from initials, short prefixes and the surrounding conversation. The writer can preserve an exact word, reject a replacement at an individual position, correct spelling and review the final message.

**Artifact described here:** [local count weights](model/weights.js) with the [JavaScript decoder](model/engine.js). This is a trained, non-neural statistical language model. It works without an inference server. The demonstration can adapt its suggestions using user-provided history while the count weights stay fixed. This card covers the local model. An Adaption-trained checkpoint requires its own evidence and [release procedure](RELEASE.md).

## Model facts

| Attribute | Local model |
|---|---|
| Intended use | English text-entry research, editable suggestions and offline demonstrations |
| Training source | 859 original English training dialogues, 5,154 utterances |
| Representation | 39,367 training word tokens, 3,573 lexical entries, 31,743 observed trigrams |
| Artifact | 413,772 bytes including vocabulary, casing information and count tables |
| SHA-256 | `177453b7606974555b43c5d247324d18de9356b0b4540fdea97027008c8fffee` |
| Training runtime | Python 3.12 standard library, CPU |
| Inference | Browser classic scripts or Node.js 24, local CPU |
| Output | Ranked editable drafts or a word menu. Empty candidate lists require a manual entry option |

[Training source and algorithm](model/README.md) · [Fitting code](model/train.py) · [Model tests](model/test.cjs)

The fit learns word and trigram frequencies and common casing from the original training text. At inference, the decoder combines smoothed forward and reverse context, recent conversation words and optional remembered expressions. A bounded search considers legal completions. The effort selector rewards alternatives whose matching words would save more retyping. Its estimated probabilities are normalized over a candidate set. They cannot establish the writer's intent or consent.

The additional [word-keyboard ranker](eval/keyboard.js) has separate [calibration parameters](eval/calibration.js). The count model learns from the original training partition. The ranker fits 16 coefficients on 190 development dialogues and uses the other 90 development dialogues to select the length exponent. Any performance comparison for this extra layer must state the data access and identify the tested arm. Enabling it is a different system configuration.

## What changes with experience

The [timing policy](timing/README.md) adds five 27-coefficient profiles learned from 3,452 word trajectories in the 90 calibration dialogues. [The weights](timing/values.js) are used at positive display costs in the application. Frequent shows up to three eligible words with no display charge. [Clarification](clarify/README.md) uses information gain from the local beam. The experimental personal recalibration of timing is disabled in the app after small regressions at every tested price. The [general reasoning control](general/README.md) outperformed the local model on the small blind repair sample.

| Mechanism | Observable behavior |
|---|---|
| Current edit | Typed prefixes, exact locks and rejected alternatives narrow the next menu |
| Conversation | Supplying earlier turns can elevate a recently mentioned word |
| User-approved phrase history | The host can pass previous expressions into a request. A matching saved phrase can be recalled with its original text. Revoked entries must be removed by the host |
| Local interaction preference | [Writer policy](policy.js) can adjust advice from keep and reject events. These observational events can reflect timing or context |
| Learned count weights | Remain unchanged between requests. A new trained release would need a separate fit, export and comparison |

The model itself has no credentials, network client or persistent user store. An application using it is responsible for user consent, isolation, retention, revocation and shared-device privacy. Do not silently add private utterances to training or release logs.

## Try the model

With Node installed, run from the directory containing this card.

```js
const model = require('./model/engine.js')
const options = model.suggest({
  cue: ['i', 'w', 'c'],
  locks: {0: 'I'},
  rejected: {2: ['coffee']},
  context: ['What would you like?'],
  memory: ['I want coffee.', 'I want chai!'],
  mode: 'adaptive',
  ranking: 'effort',
  limit: 3
})
console.log(options[0]?.text)
```

Verified output is **I want chai!** This demonstrates recall from the supplied memory and an explicit exclusion. It is not a cold prediction or evidence of generalization. The engine returns text only. The caller must keep a manual fallback and require explicit user confirmation for any communication.

## Evaluation

The [evaluation report](eval/RESULTS.md) is the source for behavioral comparisons, paired uncertainty, baseline definitions and caveats. See the [recorded runtime](eval/results/runtime.json) for the tested host, model digest and timings. The [independent scorer](eval/score.py) replays logged outputs without making model requests. Check exact lexical matches and literal text separately. Letter counts and normalized word matches cannot prove preservation of punctuation, names, tone or speech intent.

The original English test dialogues and simulated preference changes are engineering probes. The reusable lookup history in a six-turn exchange cannot stand in for a real person's long-term use. Selection counts omit or approximate fatigue, navigation, error, reading and timing costs. No clinical validation, real-world communication speed improvement or performance on eye-tracking hardware is claimed.

For the reproducibility checks below, obtain [turk.zip](https://zenodo.org/records/23565608/files/turk.zip) or use an existing verified local copy.

```text
python model/train.py --archive /path/to/turk.zip --verify
node model/test.cjs
```

The package reproduced the learned bytes and passed its constraint checks. These checks cover program behavior. A grammatically possible sentence may still communicate the wrong thing.

## Limits and responsible deployment

- Unfamiliar words, multilingual turns, unusual spelling, numbers, apostrophes, proper names, negation and new topics can change suggestion quality. The decoder can produce implausible or inappropriate text. Do not infer a person's identity, ability, emotional state or needs from the menu.
- Display suggested changes before acceptance, preserve the unedited draft and provide undo and direct text entry. Silence, dwell or a high score cannot authorize a message. The writer must determine which words accurately represent them.
- Use this model for writing assistance only. It should not make decisions on behalf of users or act as a substitute for professional care or assistive-device assessment.
- The small source corpus contains incidental sensitive terms. Count tables may retain rare sequences. Review individual artifacts before public distribution. The [separate SFT dataset](data/DATASET_CARD.md) uses filtered dialogues and simulated repairs. It was **not** used to fit these counts.

## Attribution

Training source and derived aggregate counts credit Keith Vertanen, Michigan Technological University, [Multilingual Turk, v1](https://zenodo.org/records/23565608), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The fit tokenized the original English training file, counted lexical sequences and derived casing choices. Neither author nor institution endorsement is implied. See the [dataset publication](https://aclanthology.org/2026.mrl-1.31/). Preserve attribution and document modifications. Review the distinct license for software and any future base model before publishing. AI assistance was used in development and documentation.
