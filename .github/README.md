# OwnWords

**Keep writing while the model thinks. Choose every change before anyone sees it.**

OwnWords is an English assistive text-entry research prototype. A local predictor offers a word or repair immediately. A separately enabled model can check the same draft on this computer. Once a suggestion appears it stays still until the writer deliberately starts a new selection window. A writer can type another letter, ask for a model check, accept, undo, or ignore an offer. Only a fresh confirmation displays a reviewed message on this screen.

The project is evaluating whether this reduces the work of composing a message for people using direct typing or switch scanning. It has no clinical validation or demonstrated human speed benefit.

## Run the editor

From the repository root, use Node 24.19. No package installation or hosted API is needed for the editor.

    node second_pass/ownwords/v2/ui/build.cjs .local/writer

Open .local/writer/editor.html in a modern browser for local-only use. For the hybrid writer, obtain a verified model directory containing the GGUF, template and model.json. Use the llama.cpp b13171 server with its matching libraries. From the root, substitute the paths for your computer.

    node second_pass/ownwords/v2/release/start.cjs MODEL_DIRECTORY LLAMA_SERVER cpu .local/writer

On Intel Arc with the Vulkan build use arc instead of cpu. Open http://127.0.0.1:18784/ when the launcher prints its address. Stop with Ctrl+C. The launcher verifies hashes against the selected manifest, starts and warms a dedicated inference process on port 18783 and serves the editor only on loopback. Verify the manifest against a trusted release before running. Use a trusted single-user machine. A loopback endpoint is not a security boundary against other local processes.

## Try a one-word reversal

Enable **Optional local neural assistance** and choose **Try a repair**. The writer wants to exclude an attachment. Mark “with” in “Send the email with the attachment.” The first proposal can be wrong. Use **Check with local model** or extend the prefix. On our tested 2B build the local model proposed “Send the email without the attachment.” Inspect the unchanged surrounding text.

Select the suggestion and open **Review message**. Cancel once, then review again and press **Show this message**. No message leaves this screen. To reuse a phrase, explicitly save it during confirmation. Neural assistance turns off when personal phrases are saved and must be enabled again after clearing them. Nothing is remembered across a page reload by the application.

F8 selects the highlighted group or control during single-switch scanning. F9 stops scanning. Literal entry remains available. [Detailed demonstration](../second_pass/ownwords/v2/release/DEMO.md)

## What the evidence supports

**17 December update.** [The original checkpoint receipt](../second_pass/ownwords/v2/release/original-2b.json) now verifies the 2B adapter bytes. The three matched experiments have launched. See the [four-model protocol and training-overlap warning](../second_pass/ownwords/v2/evaluation/FOUR_WAY.md). The development editor adds **Use my spelling** for a marked word when no suggestion captures the writer's intent. This changes only the draft, retains punctuation and still requires review. RC1 packages are unchanged.

* Against a named public 2B reference, the [adapted model's archived development score](../second_pass/ownwords/v2/evaluation/2b-external-audit.json) was 383/800 vs 80/800 exact. This comparison precedes quantization. Only five of 200 initial-only utterances were recovered.
* [Development replay](../second_pass/ownwords/v2/ADAPTIVE_INFERENCE.md) estimated 3.84% lower effort than local-only at one simulated cadence. Device timing matters. CPU predictions can arrive too late. No independent benefit was established for calibrated ranking over neural priority.
* [Boundary-verified ranking](../second_pass/ownwords/v2/evaluation/BOUNDARY_STUDY.md) reduced median latency but worsened tail latency in a synthetic study. Production keeps full-reply repair and neural priority. The three matched training arms remain experimental.

[Model card](../second_pass/ownwords/v2/release/MODEL_CARD.md) · [Release verification](../second_pass/ownwords/v2/release/VERIFICATION.md) · [Matched evaluation](../second_pass/ownwords/v2/evaluation/FORMAT_PROTOCOL.md) · [Coordination checklist](../OWNWORDS_RELEASE_READINESS.md)

## Verification

    node second_pass/ownwords/v2/ui/window.test.cjs
    node second_pass/ownwords/v2/ui/broker.test.cjs
    node second_pass/ownwords/v2/core/background.test.cjs
    node second_pass/ownwords/v2/training/paired-format.cjs --check

For a real server check run the launcher, then use a second terminal.

    node second_pass/ownwords/v2/release/live.cjs MODEL_DIRECTORY/model.json

No checkpoint is embedded in the research repository. The hub packages are private staging candidates. The main coordination chat controls training and publication. See the [attribution notice](../second_pass/ownwords/v2/release/NOTICE.txt) for data and base-model credits. AI assistants helped with code, analysis and documentation. The [original MetricWitness README](../README.md) and earlier research files are retained for reproducibility.
