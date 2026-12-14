# OwnWords · one letter, two corrections

**Working competition narrative · 14 December 2026**

A writer is arranging a visit. The draft has two wrong words. They want to say that their schedule is full, and that they may be free this summer. OwnWords keeps the words they approved and finds the spot where one more letter can separate competing meanings. With a single **c** after **s**, “schedule” and “this” rise together. The writer checks both changes and decides whether to show the message.

The demonstration uses an actual development reply with simulated errors. **Try a repair** in the [offline app](OwnWords.html) runs the local model live. A writer can bring their own text, reject a suggestion at one position, keep a name or expression exactly as written, and change what the keyboard remembers. A quieter keyboard can wait for another letter if its offers are unlikely to justify the effort of reading them.

We evaluate what remains for the writer to do. In [354 simulated multi-error repairs](clarify/README.md), one extra letter at the recommended word put the exact intended reply among three choices 171 times. The same letter budget at the first marked word yielded 145 successes. A stronger last-word rule reached 163. The advantage over that rule was clearer for the first choice than for three choices.

In [1,400 simulated replies](eval/RESULTS.md), the same phrase model saved 683 correction and input actions with effort-based ranking even as exact recovery before spelling fell by 20 replies. A [separate word-entry experiment](timing/README.md) showed why offering fewer choices can matter. At one quarter of a keypress per displayed word, its learned timing policy cut simulated effort 18.53% against its fixed menu and 0.51% against a tuned cache. These figures measure modeled work. Testing with people and assistive hardware is a separate step.

## Evidence to complete before submission

| Criterion | Evidence available | Still required |
|---|---|---|
| Performance gain | Matched local ablations, strong general and cached controls, raw logs and paired intervals | Independent unmodified versus exported adapted checkpoint with decoding and history held constant |
| Dataset originality | 12,460 verified cue and repair states, train-only error generation, held-out labels, review gate | Actual Adaptive Data results, acceptance and exclusions, platform contribution to final training rows |
| Impact | A functioning communication editor with confirmation, direct input, editable memory and switch access | Keep impact claims at the level measured. Seek consented sessions for actual speed and agency outcomes |
| Platform implementation | Free 25-row pilot import and estimate, exact saved configuration and audit script | Approved processing, Visualize finding tied to rows and a decision, AutoScientist run, export and evaluation |
| Open release | Model and dataset cards, offline replay, release checklist | Participant authorization, model licenses, both model links and anonymous clean downloads with matching hashes |

The strongest objection is that a capable general assistant already recovers 22 of 24 marked development replies. A cached word keyboard also outperforms the current unconditional initials route. The competition case depends on showing that the exported specialist gives writers useful assistance at lower cost under realistic conditions. A local demo alone cannot establish that result.

## Parallel work and handoffs

- **Data** owns train-only source lineage, canary intake, corrected draft distribution and acceptance. Its output is a hash-locked instruction file and a separate analysis table.
- **Models** owns the offline reader, the base and export manifests, and inference logs with exact input IDs. It must never read the answer file during prediction.
- **Interaction research** owns candidate constraints, one-letter policies and display timing. It consumes candidates and approved history. It has no power to authorize communication.
- **Evaluation** joins held-out IDs to gold only after predictions are fixed. It measures full-string errors, effort and uncertainty by dialogue. A new source is required for a prospective claim.
- **Product** owns browser behavior, accessible input, opt-in persistence and manual device trials. **Release** waits for both the model manifest and the independent report.
- **Platform** has one authorized operator. The other ChatGPT thread acknowledged the public-documentation check and a hold on launches. [Operations](adaption/OPERATIONS.md) records the approval boundaries and dependencies. All roles are engineering workstreams assisting one participant.

Follow [the model-hub release plan](RELEASE.md). The participant verifies the live portal and timezone against the captured 17 December 2026, 11:59 PM cutoff. Replace this internal checklist with actual links, evidence and the required participant disclosures before submitting.
