# OwnWords local model

This is the small language model that runs in the demonstrator. Its learned parameters are aggregate n-gram counts. It can run entirely in a local browser. The evaluated model does not call a server, retain state internally or run AutoScientist. Any future neural checkpoint needs separate attribution and evaluation.

## Training and provenance

[train.py](train.py) reads only `turk/turk_train_orig.json` from Keith Vertanen’s [Multilingual Turk archive v1](https://zenodo.org/records/23565608), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the original author, link the license and describe the changes if distributing derived material. No author endorsement is implied. See the [dataset paper](https://aclanthology.org/2026.mrl-1.31/).

The encoder lowercases, normalizes curly apostrophes, counts English words and contractions, identifies dominant mid-sentence casing and collects trigram counts with two start and end markers. It never reads the test split, the generated companion dialogues, or any real personal history. No custom starter phrases or evaluation strings are appended during fitting.

| Property | Observed value |
|---|---:|
| Dialogues | 859 |
| Utterances | 5,154 |
| Training tokens | 39,367 |
| Distinct lexical tokens | 3,573 |
| Distinct trigram triples | 31,743 |
| [weights.js](weights.js) size | 413,772 bytes |
| SHA-256 | `177453b7606974555b43c5d247324d18de9356b0b4540fdea97027008c8fffee` |

Rebuild using Python 3.12, standard library, from this directory. The default archive path points to the earlier study's local cache. A different location is accepted using `--archive`. The original file must match MD5 `c5aaad77983f902f87b70b746982a855`. Rebuilding overwrites the generated weights file. Verification is read-only.

```text
python train.py --archive /path/to/turk.zip --verify
node test.cjs
```

Tests run under Node 24, in CommonJS and a classic-script VM. They cover real counts, top suggestions, browser/Node equivalence, unseen personal vocabulary, preference reversal, memory reset, prefix and lock preservation, apostrophe-aware exclusions, contradictory constraints, all four operating modes and 724 generated proposals. These are software tests. The sibling evaluation harness supplies the cross-dialogue comparisons.

## Runtime API

Load `weights.js` followed by `engine.js` as classic scripts and use `window.OwnWords`, or load the engine in Node. No package installation is required.

```js
const ow = require('./engine.js');
const result = ow.suggest({
  cue: ['i', 'w', 'c'],
  locks: {0:'I'},
  rejected: {2:['coffee']},
  context: ['What would you like?'],
  memory: ['I want coffee.', 'I want chai!'],
  limit: 3, mode: 'adaptive', ranking: 'effort'
});
console.log(result[0].text); // I want chai!
console.log(ow.complete({left:'I want', prefix:'c', memory:['I want chai!']}));
```

- `suggest` accepts a string of initials or a list of nonempty word prefixes. It returns up to twelve objects with `text`, ordered `words`, natural-log `score`, `probability`, and `remembered`. Probabilities sum to one over the **returned options** and describe relative model scores, not a calibrated likelihood of the writer's intent. The utility selector can deliberately rank a less probable option first.
- `complete` takes the visible left context and current prefix and returns a word menu. `rejected` for completion is a string list. `tokenize` converts text to case-preserved words.
- `context` contains recent turns. `memory` contains opt-in confirmed utterances. Lists are oldest first. Only the last eight turns and last 100 memories are consulted. Omit both to remove all session history. The caller controls revocation, expiration, deletion and isolation. An exact cue match with a stored phrase uses its original text if it agrees with every lock. Without a stored phrase, suggestions are lexical drafts with approximate casing. Literal punctuation and final text are the editor's responsibility.
- Modes are `adaptive` for lookups and lexical learning, `static` for the same count model without history, `frequency` for a unigram control, and `likelihood` as shorthand for adaptive mode with likelihood ranking. In adaptive and static modes, `ranking:'likelihood'` removes the effort selector. An empty result means the editor should offer literal entry.

## Inference

Use token zero for boundaries and reconstruct forward and reverse bigrams and trigrams from the learned triples. For each direction form a base distribution with 42% predecessor diversity and 58% unigram frequency. For an observed prefix h interpolate

    q(w|h) = max(c(h,w) - d, 0) / c(h) + d × distinct_followers(h) / c(h) × q(w|suffix(h)).

An unseen prefix uses the shorter distribution. The fixed discounts are 0.74 on bigrams and 0.82 on trigrams. These are design choices, not fitted user parameters. The decoder adds recency bonuses for prior mentions, weighting rare words more than common words. Confirmed continuations influence the forward keyboard separately. Full phrase matches get a recency prior. None of these lookups changes the public model weights.

The phrase decoder uses an initial/prefix index, adaptive lexical candidates, observed continuations and lookahead to a known right neighbor. It retains at most 24 paths, reranks using 67% forward and 33% reverse log scores, and injects legal remembered phrases. The candidate pool is truncated. Every emitted position must match its typed prefix and omit every explicitly rejected word at that position. A literal lock overrides model casing. A conflict returns no slate. Constraints apply to words, not their semantic consequences. The editor must expose all substitutions.

For every hypothetical writer target y in the retained pool, define its spelling weight for position j as 2 + max(0, length(y_j) − length(prefix_j)). A draft earns that weight at positions it matches. For each y, value a slate by its best single draft. Average these maxima over the estimated pool distribution and greedily add the candidate with largest marginal gain. This favors menus that cover different recoverable messages, with no peeking at the intended target. For forward word completion the heuristic multiplies the lexical score by max(0.35, remaining characters − 1)^0.48, then adds any confirmed-continuation bonus. It is not a calibrated motor-cost model. Compare both against likelihood-only rankings.

## Limitations

The small corpus produces grammatical errors, awkward fragments, imperfect casing and occasional inappropriate associations. Initials alone cannot establish consent, emotional tone or private intent. Prefix matching does not establish factual accuracy. English data and simple lexical tokenization limit coverage of multilingual text, atypical spelling, names, numbers and symbols. The editor must allow unassisted entry and explicit review before any output. No clinical, device-speed or independent-user personalization claims follow from this model.
