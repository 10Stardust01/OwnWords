**OwnWords v1** · [Current editor and verification](../../OWNWORDS_RELEASE_READINESS.md) · [Shared controller and training](v2/README.md)

This page describes the original offline predictor and its experiments.

# OwnWords

**Keep the words you chose. Spend the next letter where it helps.**

Open [OwnWords.html](OwnWords.html) in a modern browser. It runs locally, with its trained model, likelihood and effort comparisons, optional saved phrases and interactive correction. The file needs no server or account. If a browser limits persistence for local files, start `python -B serve.py` in this folder and open [the local build](http://127.0.0.1:8783/OwnWords.html). Close the server with Ctrl+C. Keep a single browser tab for the same phrase library.

This is the 14 December 2026 implementation update to [the earlier study](../README.md). Use this page as the current entry point. The historical demo in the parent directory is a replay. The current app runs inference with new input. **No Adaption training or public submission has occurred.** One approved 25-row pilot upload is awaiting input. The account showed 1,250 credits before and after the estimate. See [the ledger](adaption/ledger.json).

## A two-minute demonstration

1. **Try a repair.** A real development utterance has two simulated substitutions. Notice the highlighted second word. Type **c** after **s**. The leading candidate changes to “My schedule is pretty full but maybe sometime this summer?” Check the two highlighted replacements and the unchanged punctuation. Accept it or keep editing. This curated example uses the final previous turn from dialogue 229. The scorer evaluated the entire eligible split with all previous turns.
2. **Take control.** Choose Full text, enter your own draft and choose **Repair words**. Mark two words. Try **Next marked word**, type a prefix, or use your own spelling. Undo reverses an edit. Review stays disabled while marks remain. The full-screen message appears only after **Show this message**. There is no send or speech action.
3. **Change your mind.** Save “I want coffee.” in My phrases, enter **iwc** yourself under Initials, and compare modes. Save “I want chai!” and see the new wording take priority. Prefer the older phrase, then forget the test phrases. The opening example excludes saved phrases. Anyone with this browser profile may see saved wording. Use fictional examples on a shared device.
4. **Try fewer suggestions.** Under Access choose Fewer. In Full text a blank prompt can show no words. Enter “I would li” to see a focused completion. Frequent, Often, Balanced, Fewer, Occasional and Rare select profiles with assumed display costs 0, 0.05, 0.10, 0.25, 0.50 and 1 respectively. A profile is a choice, not a measurement of a person's ability.

## Read the results

| Question | Answer and evidence |
|---|---|
| Can one well-placed letter help? | [One-letter study](clarify/README.md) recovered 171/354 literal replies in three choices, versus 145 at the first marked word and 163 at the last. The comparison against last was uncertain at top three. |
| Does fewer errors mean less work? | [Paired replay](eval/RESULTS.md) found 683 fewer actions despite 20 fewer exact normalized recoveries before spelling. Unconditional initials were substantially more expensive than word completion. |
| When does a quiet keyboard help? | [Timing experiment](timing/README.md) shows 18.53% lower simulated cost than an always-offer menu at 0.25 inspection cost. The difference against a tuned cache was 0.51%. |
| How strong is the competition? | [Blinded assistants](general/README.md), [local Q4 preflight](preflight/PRELIMINARY.md) and [15,656 paired local predictions](matched/README.md) separate model output from deterministic formatting. |
| Which intelligence is trained? | [Scientific design](SCIENCE.md), [model card](MODEL_CARD.md) and [training data](data/DATASET_CARD.md) distinguish local training, correction feedback, explicit memory and neural work still to come. |
| What remains for the competition? | [Operations](adaption/OPERATIONS.md), [submission draft](SUBMISSION.md) and [release plan](RELEASE.md) cover actual approvals, experiments, training evidence and verified release on both model hubs. |

These are simulations on previously explored public English dialogues. Spelling fallback guarantees lexical completion by assumption. No effect on human communication speed, fatigue or clinical outcomes has been demonstrated.

## Access and privacy

Use Tab and Enter, Alt+1 through Alt+3 for suggestions, Alt+Z for undo or Alt+S to begin row and control scanning. Space or Enter selects the highlighted item. Esc stops scanning. A keyboard row opens a second scan through its keys. Pointer dwell is off initially. It cannot activate the confirmation dialog's controls. Large targets and high contrast are available. Screen readers can access the changed positions and the complete proposed message. Physical switch access, screen-reader behavior, gaze tracking and human usability remain unvalidated.

[Windows Eye Control](https://support.microsoft.com/en-us/accessibility/windows/eye-control/eye-control-basics-in-windows) provides a practical pointer and click path using a compatible calibrated device. Leave app dwell off when the operating system generates clicks. Test accidental activation, launchpad occlusion, zoom, switch timing and access to confirmation on the target device. This browser app acquires no gaze coordinates or camera stream. Review [WCAG 2.2](https://www.w3.org/TR/WCAG22/) with affected users before making accessibility conformance claims.

Browser storage is local, unencrypted and can be unavailable or cleared. Drafts, context and undo history are held in the tab. Clear is undoable. Write another after showing a message clears the edit stack. Forget removes a saved item from the app's library independently of the current draft and undo history. Counts persist only if enabled. Use Clear feedback counts separately. Closing the tab removes the current editor state. A browser, extension, accessibility service, input method or device backup may have its own data practices.

## Reproduce

From this directory with Python 3.12 and Node 24.19.0, no third-party packages are needed.

~~~text
python -B verify.py
~~~

This runs 15 offline tests and scorers on the packaged outputs, verifies the standalone bundle and checks both estimate configurations. It also checks the package manifest when present. Local app tests covered the desktop and 375-pixel layouts, explicit review, marking and reverting, two-space preservation, switch start and stop, profile switching, phrase save, recall after reload and revocation.

To regenerate fitted models and predictions, put the [original public archive](https://zenodo.org/records/23565608/files/turk.zip) in `../.cache/turk.zip` relative to this directory. SHA-256 is `c260b5fa367ce6bc56eec5b5e3070abdae21fb74dabf9be17920026c5c3571be`. The [data verifier](data/verify_data.py) also accepts a different path. Use a scratch extraction for fresh experimental outputs.

~~~text
python -B data/verify_data.py --corpus
python -B eval/replay.py --rebuild
node timing/fit.cjs --verify
node timing/run.cjs --verify
node timing/cache.cjs --verify
python -B verify.py
~~~

See [paired predictions](matched/README.md) and [clarification](clarify/README.md) for separate regeneration commands. [Q4](preflight/PRELIMINARY.md) requires an external GGUF and local runner to infer anew. The general assistant can be rescored exactly from saved answers. Repeated inference is not deterministic. Run `python -B bundle.py` after changing any app assets. The archive excludes credentials, local services, raw source archive, GGUFs and caches. It includes answer keys and internal diagnostics for review. **Do not publish the review archive as a model or upload it as training data.**

Derived English dialogues and count tables credit Keith Vertanen, Michigan Technological University, [Multilingual Datasets for Augmentative and Alternative Communication](https://zenodo.org/records/23565608), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We tokenized, filtered, constructed simulated repairs and fitted local models. See [attribution and modifications](data/DATASET_CARD.md). AI assistants contributed to code, testing and research. The participant remains responsible for review and submission.
