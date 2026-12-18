# OwnWords

### Fewer keystrokes. Every word yours.

[**Open the writer**](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=space) · [Run OwnWords-2B](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) · [Kaggle](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Results & charts](https://ownwords-2b.afloatdolphin9.chatgpt.site/#results)

**When you type one switch press at a time, a wrong guess shouldn’t make you start over.**

Say you want to write “I need help.” You enter [**Inh**](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=initials). If OwnWords guesses wrong, choose **Build word by word**. Keep the **I**, use **n** to start “need” and **h** to start “help”. You can finish each word yourself or pick a suggestion.

Sometimes the whole sentence is right except for one word.

> Send the email ~~with~~ **without** the attachment.

Mark **with** and type **witho**. OwnWords locks every other word, space and punctuation mark. You choose whether to accept **without** and, separately, whether to show the message.

**429 more exact answers across 1,120 tasks.** Adapting Qwen3.5-2B raised exact recovery from **19.46% to 57.77%**. The largest gain came in word completion, from **5.00% to 73.93%**.

## Try it in a minute

| Start here | What to do | What to notice |
|---|---|---|
| [Finish a reply](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=space) | Pick **help** in “I need he”, then type **n**. | The next word starts with a space. A question mark would attach directly to “help”. |
| [Keep your initials](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=initials) | Start from **Inh**. Choose **Build word by word**. | Even when the whole reply is hard to guess, the writer can reuse each letter for “I need help”. |
| [Reverse the instruction](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=repair) | Mark **with**, extend the cue to **witho** and choose **without**. | Check the surrounding sentence, then undo or review. |

These examples work immediately. To try the **actual adapted model**, [open the marked typo](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) and choose **Load model**. The browser checks the 1.29 GB GGUF and runs it on your device. In a live Chrome test, the model proposed “queen of spades” for “queen of spadw”. The homepage also offers a labeled replay of that run.

## Why the model and editor work together

An instant local predictor keeps up with typing. The optional neural reader uses the draft and conversation after a pause. If the writer keeps typing, the editor discards stale answers. A validator checks spelling cues, locked words and separators before a candidate can be accepted.

The writer can save a phrase for the session and recall it by its initials. Saved phrases pause neural assistance until cleared. **Switch access** opens the on-screen keyboard when scanning starts. F8 selects a group or control and F9 stops scanning.

## What changed after adaptation

I built a balanced curriculum of **16,384 examples**, 4,096 per task. Adaption Adaptive Data contributed alternative draft errors. I used AutoScientist to specialize Qwen3.5-2B and compared candidate models before the prospective evaluation.

One decision mattered particularly for controlled editing. A faster specialist returned only replacement words. On 200 development repairs, **104 wrong suggestions** from that specialist passed the structural checks, compared with **30** from the selected full-reply reader. The selected model can reconstruct the sentence while the editor restricts what can actually change. [Model selection study](../second_pass/ownwords/v2/evaluation/SELECTION.md)

![Exact matches out of 280 attempts per task for the base and adapted models. The largest increase was in completion, from 14 to 207.](../browser/recovery.svg)

Each of 280 Taskmaster-2 conversations supplied four tasks. The base model recovered **218** references and OwnWords recovered **647**. The paired gain was **38.30 percentage points** (95% interval 35.09–41.52). Timeouts counted as misses and fell from 33 to zero. Median latency rose from 565.5 to 696 ms on the Intel Arc test system. Browser latency depends on the device.

## Why 0.81% changed the design

Completion alone saved **13.13%** simulated effort. Across all tasks, the initial hybrid system saved just **0.81%**, below the 3% target. Both systems used the same fallback for initials, which accounted for **86% of baseline effort**. Even a much better completion model could only affect a small part of that total.

That raised a different question. **When a guess fails, why should the writer lose the letters they already entered?**

| Later experiment | Result | Comparison |
|---|---|---|
| Guided recovery · 248 TicketTalk conversations | **11.28% less simulated effort** | Reusing initials versus restarting with identical autocomplete and spacing after a guess. Starting in full text was still cheapest. |
| Predictive spacing · 500 TicketTalk conversations | **8.25% less simulated effort** | Same predictor with deferred spacing and a pause after selection. Savings were 7.28% with 20% of useful suggestions missed. |
| Continuous suggestions · replay of those 500 turns | **1,411 fewer keyboard actions** | 15,326 to 13,915. Counting inspection at a quarter action per offer raised total effort by 3.40%. Balanced mode saved 2.98% of actions with essentially flat total effort. |

These local simulations answer different questions. Their percentages cannot be added. The current browser editor uses the later continuous policy. The original prospective model comparison remains unchanged. Human typing speed and clinical benefit have not been measured.

After training, I used **Adaption Visualize** to examine 5,000 curriculum examples. Of 2,475 repairs, 1,847 marked just one position (74.6%). The median repair reply still spanned 35 characters. A later audit of all 8,192 training repairs found that **83.5% of word positions stayed unchanged**. The editor checks every proposed repair against the writer’s locks. [Explore the charts](https://ownwords-2b.afloatdolphin9.chatgpt.site/#training)

## Run and verify

[Release guide](../OWNWORDS_RELEASE_READINESS.md) · [Demonstration walkthrough](../second_pass/ownwords/v2/release/SUBMISSION.md) · [Publication record](../second_pass/ownwords/v2/release/PUBLISH.md)

- **Browser** · [Source, build commands and tests](../browser/README.md) · [Verification notebook](../browser/OwnWords-Verification.ipynb)
- **Desktop** · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip) · [Native walkthrough](../second_pass/ownwords/v2/release/DEMO.md)
- **Study** · [Training](../second_pass/ownwords/v2/training) · [Prospective report](../second_pass/ownwords/v2/evaluation/TM2-REPORT.md) · [Pre-access amendment](../second_pass/ownwords/v2/evaluation/TM2-AMENDMENT.md) · [Artifact checks](../second_pass/ownwords/v2/release/VERIFICATION.md)

From the extracted evidence kit, run `node Evidence/verify.cjs` with Node 24. Add `--gguf PATH_TO_GGUF` to verify the weights. The public checks validate the packaged aggregates and controller. They do not rerun the original neural evaluation. See `Evidence/README.md` for the separate replay commands.

<details>
<summary>Build the native editor from this branch</summary>

From the repository root with Node 24, run

```sh
node second_pass/ownwords/v2/ui/build.cjs .local/demo
```

Open `.local/demo/editor.html` for local predictions. For the native hybrid, download model.json, chat_template.jinja and OwnWords-2B-Q4_K_M.gguf together. Install llama.cpp with its libraries (tested with b13171). Substitute the two paths below.

```sh
node second_pass/ownwords/v2/release/start.cjs MODEL_DIR LLAMA_SERVER_PATH cpu .local/demo
```

Use `arc` for Intel Arc Vulkan. Open http://127.0.0.1:18784 and enable local neural assistance. Stop with Ctrl+C. The native editor and the browser build use different inference runtimes and controls.

</details>

## Credits

[OwnWords-2B model card](../second_pass/ownwords/v2/release/MODEL_CARD.md) · [Attribution and licensing](../second_pass/ownwords/v2/release/NOTICE.txt) · [SCOWL dictionary](../browser/SCOWL.txt)

Built with Qwen3.5-2B, Adaption, [Google Taskmaster](https://github.com/google-research-datasets/Taskmaster) and [Keith Vertanen’s English dialogues](https://zenodo.org/records/23565608). AI assistants helped with implementation, evaluation and documentation. [Earlier MetricWitness research](../METRICWITNESS-README.md) is archived separately.
