# OwnWords-2B · Public release and publication history

[Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) · [Kaggle version 1](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) · [Executed notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Release guide](../../../../OWNWORDS_RELEASE_READINESS.md)

Both platforms distribute the same Q4_K_M weights. The Kaggle v1 download keeps its original development card. Its public overview and the current Hugging Face card also describe the [1,120-task comparison](../evaluation/TM2-REPORT.md). For model identity, compare the GGUF digest in [Verification](VERIFICATION.md). README files and their checksums can differ by host and revision.

The 18 December check downloaded Kaggle version 1 anonymously. The [Visualize charts](https://ownwords-2b.afloatdolphin9.chatgpt.site/#training) describe a post-training subset. The [full curriculum check](../training/README.md) uses the selected run’s export. These analyses came after model selection.

## Completed 17 December 2026

Coordination approved aada4fa in Issue 1. The participant separately approved public Apache 2.0 model distribution. These approvals supersede the historical pending fields in selection.json and private staging manifests. No changes to the selected artifact.

- [Hugging Face](https://huggingface.co/Div0110/OwnWords-2B) initial upload 54ac29b6e6cc9c70175002d59dba9d07178057bb, prospective card and SHA256SUMS revision 6b881739dd603512666da534f96f838d45caf231. Verified anonymous API visibility and GGUF digest. Actual upload via authenticated web file chooser. CLI equivalent below.
- [Kaggle](https://www.kaggle.com/models/divach0110/ownwords-2b) model 805163, [GGUF variation](https://www.kaggle.com/models/divach0110/ownwords-2b/Gguf/q4-k-m) 801517, version 1. Verified anonymous listing, updated overview and Apache 2.0. A relative path with parent traversals and then missing ExternalVariant metadata blocked earlier attempts. Both corrected. On 17 December the initial archive request returned 404. Individual files worked through the authenticated Kaggle SDK using ApiDownloadModelInstanceVersionRequest.path. Each of the seven downloads matched the initial release byte for byte. A later anonymous KaggleHub download on 18 December retrieved all seven files successfully. Version 1 retains the original selection card and matching checksums. The public overview adds prospective results.
- Both GGUFs are 1,285,207,552 bytes. Initial SHA256SUMS digest 17a5dd67b0ab0aab47f65afeb57c5d6a1b1dfa96554a1acdbe122a6fb448c795. 17 December HF manifest c9a858bc782c9d96976ebf0154949f4c4a7cf38662d85bbf2e60f7465c2206d5. Use each host's own manifest.
- The packaged launcher and existing live.cjs controller smoke test ran against the final model on Arc. Load 7237 ms, warmup 505 ms, repair 656 ms. Local offered “Send the email whether the attachment.” Neural recovered “Send the email without the attachment.” Explicit review, cancellation, stale rejection and session recall assertions passed. This check did not automate browser interaction.

## Maintaining the release

For documentation changes, update the affected host’s card and its README checksum together. Verify the exact downloaded bytes against that revision. Keep the model file, template and source run unchanged. Check rendered links and rerun the [evidence verifier](VERIFICATION.md).

The initial upload instructions remain below for reproducibility. The existing listings are public. Use the host’s update workflow for subsequent changes.

## Prepare and verify

Use a clean destination. Supply the verified model directory from the private candidate and the actual authenticated Kaggle owner. From the project root run

    python -B second_pass/ownwords/v2/release/hubs.py ../OwnWords-Final-Candidate/HuggingFace ../OwnWords-Public KAGGLE_OWNER

The script checks the model, template and upstream license. It builds an overview metadata folder and two payloads with the identical six checksummed files and SHA256SUMS. The Kaggle variation has its own additional API metadata. Match the GGUF SHA-256 to 105a898a01756cc299dc88c2dfbf2584bd9e156cf9bcd371895437e92f699950. Writer.zip is separate.

## Hugging Face

Use the [official CLI](https://huggingface.co/docs/huggingface_hub/en/guides/cli) and participant account. Do not post keys in chat or source. Confirm the intended namespace and check for an existing repository first. For an unused destination run

    hf auth login
    hf auth whoami
    hf repos create HF_OWNER/OwnWords-2B --repo-type model
    hf upload HF_OWNER/OwnWords-2B ../OwnWords-Public/HuggingFace . --repo-type model --commit-message "Release OwnWords 2B Q4_K_M with card, license and checksums"

If resuming, inspect the existing repository instead of creating another. Verify anonymous access, the rendered card, license and the large-file digest. Record the canonical URL and commit.

## Kaggle

Use the [official CLI](https://github.com/Kaggle/kaggle-cli/blob/main/docs/README.md) and [metadata format](https://github.com/Kaggle/kaggle-cli/blob/main/docs/models_metadata.md). Confirm the authenticated owner. First create the public model once, then its GGUF variation.

    kaggle auth login
    cd ../OwnWords-Public
    kaggle models create -p Overview
    kaggle models instances create -p Kaggle

Check returned URLs and wait for processing. Confirm the variation is public with version number, downloadable weights, attribution and usage. Check a clean download against SHA256SUMS. A model overview without the variation is incomplete. On interruption inspect the remote state before retrying. Keep the public overview and variation links together.
