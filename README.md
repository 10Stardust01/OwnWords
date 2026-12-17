# OwnWords

[Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) · [Kaggle](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) · [Demonstration](second_pass/ownwords/v2/release/SUBMISSION.md)

**Change one word. Keep the rest of the sentence yours.**

“Send the email **with** the attachment” and “Send the email **without** the attachment” ask for opposite actions. OwnWords lets a writer mark one word, give a spelling cue and consider a replacement while every other word, space and punctuation mark stays locked.

OwnWords is a local English communication editor for people who find each selection costly. A lightweight predictor offers immediate help. An adapted Qwen3.5-2B reader works in parallel. Writing stays available. A later answer must still fit what the writer has typed, and it cannot replace an active choice. Only the writer can confirm what appears on the message screen. There is no sending or speech integration.

## Try the editor

Use Node 24. From the repository root run

    node second_pass/ownwords/v2/ui/build.cjs .local/demo

Open .local/demo/editor.html for the lightweight editor. For hybrid mode download the model folder with model.json, chat_template.jinja and OwnWords-2B-Q4_K_M.gguf together. Install a compatible llama.cpp release (tested b13171) with its libraries. From the same directory run

    node second_pass/ownwords/v2/release/start.cjs MODEL_DIR LLAMA_SERVER_PATH cpu .local/demo

Use arc with the Intel Arc Vulkan build. Open http://127.0.0.1:18784 and enable optional neural assistance. Keep both ports local and stop with Ctrl+C. For the packaged Writer use the [demo walkthrough](second_pass/ownwords/v2/release/DEMO.md).

1. Choose **Try a repair**. Mark **with**. Observe which proposal arrives first.
2. Use **Check with local model** to deliberately open another selection window. Extend the hint or choose **Use my spelling** if neither prediction is right.
3. Accept an edit, undo it or return to full text. **Review message** lets you inspect the exact text and cancel. Only **Show this message** confirms it.
4. Try F8 to select a scanning group and control. F9 stops scanning. Saving a personal phrase is opt-in, session-local and disables neural processing.

## What we measured

On the frozen 1,120-task Taskmaster-2 comparison, OwnWords matched **647 references (57.77%)** versus **218 (19.46%)** for the unadapted model. The primary simulated effort saving was **0.81%** [0.56, 1.09], below the 3% target. Completion saved 13.13% in simulation. Initials were difficult for both models, and the shared initials fallback accounted for 86% of baseline effort.

The [locked 2B model](second_pass/ownwords/v2/release/MODEL_CARD.md) used a 16,384-example curriculum. We tested whether shorter outputs, mixed training or a dedicated reply specialist made a better editor. On 200 previously examined Taskmaster-1 repairs screened for prompt and reply overlap, RC1 recovered 105 eligible exact replies versus 35 for the public base. The faster word specialist produced 104 eligible mismatches versus 30 for RC1. The full [selection report](second_pass/ownwords/v2/evaluation/SELECTION.md) includes losses, retention checks and timing.

[Prospective comparison](second_pass/ownwords/v2/evaluation/TM2-REPORT.md) · [Pre-access amendment](second_pass/ownwords/v2/evaluation/TM2-AMENDMENT.md) · [Artifact verification](second_pass/ownwords/v2/release/VERIFICATION.md)

A reference match does not prove intent. A legal suggestion may be wrong. Effort estimates simulate a writer who recognizes errors perfectly. No clinical, eye-tracking hardware or human communication-speed claim is made. Use synthetic examples on a trusted device.

## Repository guide

- [Editor and controller](second_pass/ownwords/v2/ui) · [Neural reader](second_pass/ownwords/v2/inference) · [Validation](second_pass/ownwords/v2/core)
- [Training studies](second_pass/ownwords/v2/training) · [Paired evaluation](second_pass/ownwords/v2/evaluation) · [Attribution](second_pass/ownwords/v2/release/NOTICE.txt)
- [Earlier MetricWitness research](METRICWITNESS-README.md) is preserved separately. Earlier plans document historical proposals. Use the locked configuration and final evaluation for current results.
