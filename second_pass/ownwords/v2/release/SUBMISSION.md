# OwnWords 2B • Change one word. Keep the rest yours.

## HackCulture description

“Send the email with the attachment.” One wrong word can reverse a message. For someone selecting letters through a switch, correcting it can take many actions. OwnWords lets the writer mark **with**, give a spelling cue and consider **without** while every other word, space and punctuation mark stays locked.

I built an English communication editor around an open 2B model adapted through Adaption AutoScientist. The 16,384 training examples turn dialogue into four editing tasks with known intended text. Adaptive Data contributed alternative draft errors. A lightweight predictor responds locally while the neural model works in parallel. The editor checks every proposed repair against the writer’s current spelling, rejected words and preserved text. It keeps an active choice stable and requires explicit review and confirmation. The writer can always keep typing.

On a frozen prospective evaluation of 1,120 tasks from 280 Taskmaster-2 conversations, OwnWords matched 647 references versus 218 for unadapted Qwen3.5-2B. Completion rose from 14 to 207 exact matches out of 280. The primary simulated effort reduction was 0.81% (95% interval 0.56–1.09%), below the 3% target. Completion alone saved 13.13% in simulation. Initials remained difficult, and the shared initials fallback dominated total effort. These are simulation and reference results. Human communication speed remains unmeasured.

## Public weights

[Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) · [Kaggle model](https://www.kaggle.com/models/divach0110/ownwords-2b) · [Kaggle GGUF](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m)

Apache 2.0, English, text-only Q4_K_M. Both hosts carry the same GGUF. Download the GGUF, chat_template.jinja and model.json together. Verify weight SHA-256 105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950.

## A 90-second demonstration

- **0–20 seconds.** Open Writer/release/writer/editor.html for offline assistance. For neural mode follow Writer/README.md with Node 24 and llama.cpp. Start on a synthetic example with **Try a repair**. Read the intended instruction aloud before showing a prediction.
- **20–45 seconds.** Mark the fourth word, **with**. Let the first suggestion settle. Use **Check with local model** to open a deliberate new selection window. Show that the attachment and punctuation remain unchanged. If the model misses, enter **witho** or supply the intended spelling directly. The model answer is live.
- **45–65 seconds.** Select an edit. Choose **Review message**, then **Keep editing**. Point out that accepting a prediction never communicates it. Review again and choose **Show this message** only when the text is right.
- **65–80 seconds.** Opt in to remembering a synthetic phrase during review. Reuse it from **Personal phrases** in a new draft. Explain that saving switches neural processing off. Demonstrate one F8 scanning selection and stop with F9.
- **80–90 seconds.** Show the prospective table. Explain why exact answers must arrive in time and save enough actions to justify inspection.

## What the experiments changed

I tested specialist models trained to return only a replacement, a full reply or both. Shorter answers were faster. On screened development repairs the word specialist returned 104 wrong eligible suggestions against 30 for the selected full-reply model. I kept the model that preserved broader capabilities. An earlier matched 4B control also showed no clear aggregate advantage from the specific Adaptive Data intervention, which changed 332 of 16,384 prompts. The prospective comparison tests the complete selected deployment against base. It does not attribute the improvement to that intervention alone.

The accompanying Evidence folder separates development and prospective aggregates, with the amended comparison and uncertainty estimates. The prototype runs locally after setup. No clinical efficacy or hardware eye-tracking validation is claimed. AI assistants contributed to implementation, evaluation and documentation.
