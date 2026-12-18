# OwnWords training data

**One intended reply, four ways to ask for help.** The writer might know the first letter of every word, need to correct a mistake, or just want to finish typing. Each task gives the model different information about the reply the writer wants.

[Try the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Explore the training charts](https://ownwords-2b.afloatdolphin9.chatgpt.site/#training) · [Model selection](../evaluation/SELECTION.md)

## How a conversation becomes a task

The following examples illustrate the transformations with invented text. They are not training records or measured predictions.

| Task | What the model receives alongside context | Target | Curriculum rows |
|---|---|---|---:|
| Initials | “I n h” | I need help. | 4,096 |
| Marked repair | “I need heat.” with word 3 marked and cue **h** | I need help. | 4,096 |
| Prefix repair | The same draft with the longer cue **hel** | I need help. | 4,096 |
| Completion | “I need he” | help | 4,096 |

The project filtered and deduplicated [Keith Vertanen’s crowdsourced English dialogues](https://zenodo.org/records/23565608) and derived cues and simulated errors from the conversation turns. The intended reply anchors the task. A repair example changes the input while retaining the authored reply as its target. At inference time, the [validator](../core/bridge.cjs) checks the proposal against the writer’s locked text before it can be accepted.

## What Adaptive Data contributed

Adaption Adaptive Data supplied alternative errors for designated positions. A fluent sentence could still fail if it changed the wrong position. In the [250-row expansion](expansion-evidence.json), mechanical checks rejected nine wrong-position changes and one malformed response. Contextual review and duplicate removal initially retained 163 sources. A [second review](task-specific-quality-evidence.json) retained 151 expansion sources and 17 [pilot](pilot-evidence.json) sources.

These figures describe candidate preparation. Review was AI-assisted, and the local manifests do not independently establish the exact uploaded training revision. The [released model card](../release/MODEL_CARD.md) records the AutoScientist configuration. The observed model gain cannot be attributed to error rewriting alone.

## What Visualize showed after training

In a retrospective sample of 5,000 rows, 1,847 of 2,475 repairs marked just one position. The median repair target was 35 characters, compared with four for completion. Even a single-word repair asks the model to preserve a much longer reply.

Ignoring context, three short initial sequences each mapped to multiple replies. They accounted for six of 77 rows with one to three initials. The absence of repeats among 1,179 longer cues does not measure the difficulty of predicting a new reply.

The [prospective comparison](../evaluation/TM2-REPORT.md) used Taskmaster-2. The separate keyboard simulations used TicketTalk. Those evaluations are distinct from this training sample.

## Full curriculum cross-check

After training, a separate audit matched the selected Adaption export to the public source histories. Restoring the curriculum’s documented source and task order and serializing the prompt and completion pairs produced the [locked primary training digest](../evaluation/tm2-prospective-lock-plan.json), `d0bd8116408da76f33b96b4ecb45089922bb967fb118f9ac903a9abc5adb177f`.

Of 8,192 repair examples, 6,151 changed one word, 1,666 changed two, 275 changed three and 100 changed four. Across those examples, 54,330 of 65,038 corresponding word positions were identical (83.5%). Every changed index matched a marked position. Separators were preserved in all pairs. These are properties of the data. At inference the controller checks each proposed edit.

The two repair tasks can share drafts. Counts describe example rows, including those paired views. The [audit scripts and aggregate counts](audit/README.md) explain how to check the full export and reproduce the case diagnostics without publishing any private rows.

## Reuse and attribution

The source dialogues are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [notices](../release/NOTICE.txt) for credits and transformations. These are simulated tasks derived from crowdsourced conversations. They do not establish human communication speed or clinical outcomes.
