# OwnWords · Fewer keystrokes. Every word yours.

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

A writer enters “Inh” for “I need help.” If the first guess misses, why make them start over? OwnWords keeps the letters, lets the writer build a reply word by word, and waits for a separate decision before showing the message. No speech is required.

## Try three writing tasks

1. [Build from initials](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=initials). Choose **Build word by word**. Use the saved letters to start “need” and “help”. The writer can finish each word by typing or choosing a suggestion.
2. [Finish a reply](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=space). Choose **help** and type **n**. The draft reads “I need help n”. A question mark attaches directly to “help”.
3. [Change one word](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=repair). Mark “with” and extend the cue to “witho”. Choose “without” and verify every other word, space and punctuation mark. Undo, edit or review before showing the message.

## See what the model contributes

The instant predictor works locally. Load [OwnWords-2B](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) to run the adapted 1.29 GB model on the device. Try “Can you bring me a glass of ” with a trailing space and compare the offers. The [executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) shows actual model output without a local download.

I used Adaption Adaptive Data and AutoScientist to adapt Qwen3.5-2B on 16,384 examples. Across 1,120 prospective tasks, exact recovery rose from 218 to 647 (19.46% to 57.77%). Completion rose from 5.00% to 73.93%. Timeouts fell from 33 to zero.

Completion saved 13.13% simulated effort. Overall savings were 0.81% because the shared initials fallback consumed 86% of baseline effort. Reusing the letters after a guess saved 11.28% versus restarting in a separate 248-dialogue simulation. Another 500-dialogue simulation measured 8.25% savings from predictive spacing and the pause after a selection. These comparisons have different baselines. Human typing speed remains unmeasured.

After training, Adaption Visualize showed that 1,847 of 2,475 sampled repairs marked one position. The [public results and charts](https://ownwords-2b.afloatdolphin9.chatgpt.site/#results) explain what was measured and how.

[Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) · [Kaggle](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) · [GitHub](https://github.com/10Stardust01/OwnWords)
