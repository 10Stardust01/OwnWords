# OwnWords | local demonstration

Open release/writer/editor.html for a local count predictor without any server. For hybrid inference use Node 24 and llama.cpp b13171. Keep the server executable with its original DLLs. Start in the Writer folder and use a verified model folder. For example, on Windows with a Vulkan build in C:\llama run

    node release/start.cjs ../HuggingFace C:/llama/llama-server.exe arc

Use cpu instead of arc for the CPU build. Open http://127.0.0.1:18784/ once the terminal reports the writer address. Stop with Ctrl+C. Neither model weights nor llama.cpp binaries are inside Writer.zip. Verify packages against a trusted manifest. Do not use a shared server or real personal data for a demonstration.

## A one-word change that reverses the instruction

1. Start on an empty page. Enable **Optional local neural assistance**. Select **Try a repair**. The synthetic draft includes an attachment. The writer intends to exclude it.
2. Select **Keep 4: with** to mark that word for replacement. The first local proposal can be wrong. Wait for the model check. The visible choice stays still.
3. Press **Check with local model**. This is an intentional new choice window. On the tested 2B build the full proposal was “Send the email without the attachment.” Verify every other word is unchanged. The example sets only context and draft. Neither suggestion is scripted. If the suggestion misses, extend the prefix to “witho” or return to full text.
4. Select the proposal. Check the draft and choose **Review message**, then **Keep editing**. Nothing has been shown. Review again, opt in to session saving and explicitly press **Show this message**. Only the reviewed text appears on this screen. No sending or speech is connected.
5. **Write another** starts a blank draft with no prior context. Expand **Personal phrases** and reuse the phrase. Saving a phrase switches neural processing off. Clear the phrases and explicitly re-enable the model before resuming neural assistance.
6. Try switch scanning. F8 selects a highlighted group then a control. F9 stops. A separate action is needed for final confirmation. Keep literal writing available at all times.

The engine label distinguishes local, hybrid and personal modes. Timing is a model request measurement. This is an English research prototype. It can make consequential mistakes and has no human-subject speed or clinical evidence.
