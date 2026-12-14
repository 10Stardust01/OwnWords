# Which word deserves one more letter?

When a writer marks several words, OwnWords can suggest where an extra letter would separate the competing replies. The editor sets that word as the initial hint target and leaves keyboard focus on the mark. “Next marked word” changes the target. Asking does not change a word or accept a prediction.

**In a simulation with 354 test drafts, one correct letter at the recommended position put the intended reply among the first three choices 171 times.** Giving the same amount of information at the first marked word succeeded 145 times. The last marked word was a stronger alternative at 163. Its difference from the recommended position remains uncertain for the top three. Switching focus to follow a recommendation could cost extra actions.

## How the recommendation works

[clarify.js](clarify.js) exposes Clarify.recommend in the browser and exports the same method in Node. The inputs are a [writer state](../policy.js) with marked words and up to 12 legal repairs from Writer.repairs. The result is null or an object containing an integer **index** counted from zero and **bits** of expected information. Once any marked prefix has been extended, cleared or changed, the suggestion disappears. It also stays hidden with fewer than two marks or when all candidates agree on every next character.

The procedure removes duplicate normalized phrases, retaining the largest mass assigned to a copy, then renormalizes the candidate weights. For each marked position it groups phrases by their next Unicode character, including a separate possibility for a word ending. If p is the total probability of one answer, the sum of −p log₂ p over answers is its entropy. Each phrase determines exactly one answer, so this is the expected reduction in phrase uncertainty given an accurate answer. The largest value wins, with ties resolved left to right. The calculation uses the decoder's approximate probabilities within the selected 12. It makes no assumption that these are calibrated probabilities of the writer's intent.

An example from development dialogue 277, turn 2, illustrates the choice. The rejected words were “This” and “will” in “This is a good point. He will not scared at all.” Asking for the second character of the first word produced **th**, compatible with *that*, *there* and *those*. The recommended seventh word yielded **wa**, placing “That is a good point. He was not scared at all.” first. The rule can also lose. In development dialogue 99, turn 4, asking for **wa** recovered *was* but displaced the intended *set* from all three suggestions. Supplying **se** at the first marked word recovered the exact reply.

## Equal-letter comparison

Each row uses every [marked draft](../data/DATASET_CARD.md) with two to four substitutions. There are 348 development drafts from 206 dialogues and 354 test drafts from 199 dialogues. The model had earlier turns of the same dialogue, no saved phrases, no previous trials and no information about the target beyond the supplied draft and marks before selecting a position. All policies used the same local weights, adaptive context and effort ranking.

The [runner](run.cjs) freezes all positions from marked cases before looking up any second letters. It then supplies **one** letter from the corresponding longer clue at the chosen position, leaving all other marked prefixes unchanged, and runs the model again. No gold file enters generation. Every eligible case had a recommendation. Test choices differed from the leftmost position 246 times. The last-position comparison was added after inspecting the first-position results because it models the current focus when a writer marks words left to right.

| Split | One-letter policy | Literal first | Literal among three | Normalized first | Normalized among three | Correct marked words in first |
|---|---|---:|---:|---:|---:|---:|
| Dev | No extra letter | 88 | 137 | 95 | 146 | 420 / 778 |
| Dev | Leftmost | 110 | 157 | 119 | 167 | 476 / 778 |
| Dev | Rightmost | 116 | 173 | 123 | 183 | 474 / 778 |
| Dev | Recommended | 129 | 182 | 138 | 192 | 495 / 778 |
| Test | No extra letter | 92 | 124 | 96 | 129 | 438 / 813 |
| Test | Leftmost | 107 | 145 | 113 | 154 | 482 / 813 |
| Test | Rightmost | 123 | 163 | 130 | 172 | 499 / 813 |
| Test | Recommended | 133 | 171 | 140 | 179 | 517 / 813 |

The [scorer](score.cjs) checks every returned repair for locked words, rejected words, prefixes and preserved separators. Literal means the rendered phrase matches exactly, including the layout copied from the draft. Normalized scores compare lowercase word sequences with apostrophes standardized. These are whole-message counts except the last column.

Test changes in literal recovery are percentage points, with paired 95% percentile intervals from 3,000 whole-dialogue bootstrap samples. The same sampled dialogues appear in both policies in each draw. Intervals are descriptive and have no correction for multiple comparisons.

| Recommended versus | First suggestion | Among three |
|---|---:|---:|
| No extra letter | +11.58 [8.20, 15.07] | +13.28 [9.91, 16.94] |
| Leftmost | +7.34 [4.37, 10.31] | +7.34 [4.65, 10.35] |
| Rightmost | +2.82 [0.52, 5.34] | +2.26 [−0.53, 5.08] |

The benchmark constructs errors, identifies all incorrect positions and assumes a perfectly entered next letter. Candidate uncertainty can be high even when the correct reply is missing. One-letter target words were excluded by the corruption process, so end-of-word handling has a unit test only. This is a conditional comparison of how to use one character of feedback. It cannot establish time saved, fewer physical actions, better communication or usability for AAC writers. A real study would measure skipped suggestions, focus changes, reading and scanning costs, mistakes and successful communication.

## Offline reproduction

Run with Node 24.19.0 from this directory. The first two commands run controls and verify [recorded results](results.json) against both compressed logs. The last two produce an independent run in a fresh directory. Logs include the original candidate distribution, chosen position, actual hint, predictions and source hashes. Keep logs within the review package.

~~~text
node checks.cjs
node score.cjs
node run.cjs replay
node score.cjs replay
~~~

The [checks](checks.cjs) cover duplicate candidates, end-of-word information, ties, numerical entropy, edited prefixes, input immutability, the browser global and integration with the local decoder. Dialogue examples and simulated drafts derive from the [source data and transformations](../data/DATASET_CARD.md).
