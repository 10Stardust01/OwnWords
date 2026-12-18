# OwnWords · Run the editor

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

## Browser

Open the [live writer](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=space) and choose **help**. Type **n** to begin the next word. To test automatic punctuation boundaries, type “Thanks!” and select the next word. Undo restores “Thanks!”. For the neural model, open [the typo example](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) and select **Load model**. The verified model runs on the device.

## Desktop from a source checkout

From the repository root with Node 24, run

```sh
node second_pass/ownwords/v2/ui/build.cjs .local/demo
```

Open `.local/demo/editor.html` for local predictions. To add neural assistance, download model.json, chat_template.jinja and OwnWords-2B-Q4_K_M.gguf from the same model revision into MODEL_DIR. Install a llama.cpp server with Qwen3.5 support, keeping its libraries together. Replace the two paths below.

```sh
node second_pass/ownwords/v2/release/start.cjs MODEL_DIR LLAMA_SERVER_PATH cpu .local/demo
```

## Desktop from the extracted kit

Open `Writer/release/writer/editor.html` for local predictions. To run with the same model files, start in the extracted **Writer** folder.

```sh
node release/start.cjs MODEL_DIR LLAMA_SERVER_PATH cpu
```

For either launcher use `arc` for Intel Arc Vulkan. Open http://127.0.0.1:18784/ once the writer address appears. Stop the server with Ctrl+C. The kit includes neither model weights nor llama.cpp binaries.

For continuous suggestions on desktop, choose **More suggestions** and turn on **Space before the next word**. The browser starts with both enabled. In Selective mode some low-confidence offers stay hidden.

## A one-word change that reverses the instruction

1. Start on an empty page. Enable **Optional local neural assistance**. Select **Try a repair**. The synthetic draft includes an attachment. The writer intends to exclude it.
2. Select **Keep 4: with** to mark that word for replacement. The first local proposal can be wrong. Wait for the model check. The visible choice stays still.
3. Press **Check with local model**. This is an intentional new choice window. On the tested 2B build the full proposal was “Send the email without the attachment.” Verify every other word is unchanged. The example sets only context and draft. Neither suggestion is scripted. If the suggestion misses, extend the prefix to “witho” or return to full text.
4. Select the proposal. Check the draft and choose **Review message**, then **Keep editing**. Nothing has been shown. Review again, opt in to session saving and explicitly press **Show this message**. Only the reviewed text appears on this screen. No sending or speech is connected.
5. **Write another** starts a blank draft with no prior context. Expand **Personal phrases** and reuse the phrase. Saving a phrase switches neural processing off. Clear the phrases and explicitly re-enable the model before resuming neural assistance.
6. Try switch scanning. F8 selects a highlighted group then a control. F9 stops. A separate action is needed for final confirmation. Keep literal writing available at all times.

The engine label distinguishes local, hybrid and personal modes. Timing is a model request measurement. This is an English research prototype. It can make consequential mistakes and has no human-subject speed or clinical evidence.
