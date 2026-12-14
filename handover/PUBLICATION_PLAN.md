# Release the model the judges can reproduce

**Status on 14 December 2026.** Design only. No trained Adaption export, remote model release, public repository or HackCulture submission is established. The [ledger](../second_pass/ownwords/adaption/ledger.json) covers one pilot import and estimates. No further upload, training, paid evaluation, publication or submission is authorized. The coding agent prepares the package offline. The participant approves exact destinations, visibility and a digest of the reviewed files before any external write.

Use the existing [release notes](../second_pass/ownwords/RELEASE.md) for context and [local model card](../second_pass/ownwords/MODEL_CARD.md) for the count baseline. Create a **separate neural model card**. The engineering handover contains private records and answer keys. Publish only a reviewed allowlist generated from a clean directory.

## 1. Resolve the artifact before spending

1. Reconcile the [platform plan](ADAPTION_OPERATIONS.md) with the actual training catalog, export entitlement, resolved model identity and terms. Record a full upstream commit, model class, processor, template digest and chat format. Obtain a baseline on that revision **before** training as [the organizer recommends](https://hackculture.io/blog/build-your-own-ai-model-adaptive-intelligence-challenge). If the platform base revision cannot be established, record a comparison to a named public reference. That comparison cannot establish a change attributable solely to adaptation.
2. Test the exact base loader, local resource envelope, export format support and capacity on both hubs. Start with [Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B). The [9B](https://huggingface.co/Qwen/Qwen3.5-9B) and [2B](https://huggingface.co/Qwen/Qwen3.5-2B) branches need independent baselines. A 4B model at two bytes per parameter is roughly 8 GB just for parameter storage. Allow for simultaneous base, merge workspace, output, download verification, runtime overhead and activations. Measure actual peak usage on the declared device.
3. All three model cards currently indicate Apache-2.0. Verify the pinned revision and every shipped component. Apply [Apache License §4](https://www.apache.org/licenses/LICENSE-2.0) including the license copy, prominent modifications, applicable notices and upstream NOTICE attributions where present. Document the training, merge and any conversions. Credit [Keith Vertanen's original dialogues](https://zenodo.org/records/23565608) and link [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with changes described. Preserve software dependency notices separately. The [Adaption terms page](https://adaptionlabs.ai/terms-of-service) did not expose readable redistribution clauses to this check. Verify the agreement in force for the actual account, export and generated rows. Record rights for data, weights and code separately. Remove uncertain examples from the publication tree. If permission to release the weights remains unclear, resolve it before relying on that branch.

## 2. Create one canonical model

[Adaption's export](https://docs.adaptionlabs.ai/autoscientist/download-the-model/) selects the best iteration, which may differ from the final one. Retrieve the completed run metadata and verify download availability. Stream the archive to an isolated private path, compute SHA-256 and record actual selection. Reject traversal, duplicate or absolute paths, links, special files and oversized extraction. Do not load untrusted executable code or pickle state. Treat missing assets as an export error.

| Observed export | Decision |
|---|---|
| Complete checkpoint | Verify architecture, shapes, dtype, embedding size, processor and every indexed shard. Reload with no network dependency. |
| Adapter configuration and safetensors | Require the exact compatible base and target modules. Attach in unquantized training-compatible precision. If the method supports [PEFT merging](https://huggingface.co/docs/peft/developer_guides/checkpoint), merge a copy and save standalone sharded safetensors plus processor, tokenizer and configuration. Retain the original adapter privately. |
| Incompatible adapter, unknown base or unsupported merge | Quarantine the conversion. Resolve the mismatch or obtain organizer confirmation that the tested adapter plus explicit base dependency qualifies. If necessary re-evaluate the full-tuning branch under separate authorization. |
| Quantized runtime | Version the quantized file and converter separately. Pair it with the same conversion of the unmodified base, run evaluation again and label the demo artifact exactly. Never transfer unquantized scores to the mobile or desktop build. |

For Qwen3.5 inspect the actual multimodal wrapper and text-only chat template. The [4B card](https://huggingface.co/Qwen/Qwen3.5-4B) demonstrates AutoProcessor with AutoModelForMultimodalLM. Confirm installed library compatibility and the exported architecture. Keep explicit reasoning controls identical across arms. Reject unexpected dropped keys, missing image-related components required by the wrapper, mismatched token IDs or an implicit base download.

**Parity procedure.** Before opening any sealed outcomes, run the attached adapter and clean standalone reload on the same fixed development probes. Include initials, several simultaneous marks, explicit rejection, names, punctuation, negation, contradictory constraints and empty output. Save input bytes, rendered prompt IDs, generated IDs, raw and verified suggestions, selected assistance and timings. Investigate every changed decision, including changes due to rounding. Freeze the exact distributable before primary evaluation. If a post-evaluation conversion changes behavior, report separate results and any loss of confirmatory status. A failed test cannot be fixed by changing the reference output.

## 3. Build a clean release directory

Implement the following under the new project's `release/` directory. The functions operate on plain files. They never start training, upload or submit.

| Proposed entry point | Contract | Required tests |
|---|---|---|
| `stage.py::stage(source, allowlist, empty_dest) -> Manifest` | Copy only reviewed regular files. Preserve exact relative paths. Include every model shard and index, tokenizer assets, processor, templates, inference configs, licenses, modification record and a reviewed example. Parse model indexes and resolve file references inside the directory. | Reject missing shards, case collisions, links, non-local paths, example logs with personal data and unrecognized files. |
| `verify.py::verify(root, manifest, env_lock, probes) -> Verification` | Hash, check complete inventory, load with network disabled and empty model caches, then run fixed probes and the released evaluator. Save environment, peak memory, outputs, probe digest and metrics. | Fail on an HTML response, LFS pointer, extra dependency, truncated weights, wrong template, missing processor or altered prediction. Separate platform metadata from common files. |
| `promote.py::compare(local, hf, kaggle) -> ReleaseRecord` | Compare both reconstructed payloads to the immutable local manifest. Require matching probe decisions on the same host, decoded settings and release scores. Keep one record per remote revision. | Reject a mutable branch alias, missing version, private listing, changed payload digest, cached base dependency or unverifiable download. |

Use SHA-256 over raw bytes. The canonical manifest is UTF-8, LF, no BOM, lines of lowercase digest, two spaces and normalized relative POSIX path, sorted by path bytes with a final newline. Exclude the manifest itself, hub-specific cards, transport packaging and remote IDs. Reject colliding or ambiguous paths before hashing. Hash the manifest separately. Keep identical model bytes on both hubs.

A local draft of `release-record.json` starts incomplete. Nulls block promotion. For a full checkpoint mark the adapter field inapplicable explicitly in the final record. Public run references may use a redacted stable identifier with a private mapping.

~~~json
{
  "version": 1,
  "release": null,
  "base": {"id": "Qwen/Qwen3.5-4B", "revision": null, "template_sha256": null},
  "intervention": {"train_sha256": null, "recipe_sha256": null, "iteration": null, "export_sha256": null, "adapter_sha256": null},
  "payload": {"format": null, "dtype": null, "manifest_sha256": null, "files": null},
  "evidence": {"code_commit": null, "environment_sha256": null, "protocol_sha256": null, "results_sha256": null, "probe_sha256": null},
  "hf": {"url": null, "commit": null, "retrieved_sha256": null, "offline_pass": false},
  "kaggle": {"url": null, "version_handle": null, "retrieved_sha256": null, "offline_pass": false},
  "rights_reviewed": false,
  "public_access_verified": false
}
~~~

Keep the source commit, model manifest and test result digests fixed before uploading. Add hub links and receipts to a separate release record after verification to avoid circular hashes. Exclude signed URLs, tokens, billing, service logs, raw optimizer state, participant identifiers, personal memory, confidential notices and active holdout keys. Scan staged content including documentation, notebook outputs and archive members. Use a clean reviewed repository history. Never publish the working review ZIP.

## 4. Publish only after approval and check independently

- **Hugging Face.** Prepare a model repository with [card metadata](https://huggingface.co/docs/hub/model-cards), declared base and relationship, license, training method, data changes, assistance disclosure, evaluation setup, subgroup failures, usage example and limitations. Use the [Hub upload workflow](https://huggingface.co/docs/huggingface_hub/guides/cli) on the staging tree. Save the exact commit. [Retrieve by full revision](https://huggingface.co/docs/huggingface_hub/guides/download) into a second empty directory.
- **Kaggle.** Check for the intended [parent model](https://github.com/Kaggle/kaggle-cli/blob/main/docs/models.md) before creating one. Create a [framework variation](https://github.com/Kaggle/kaggle-cli/blob/main/docs/model_variations.md) for the actual runtime. The metadata files are `model-metadata.json` and `model-instance-metadata.json`. The default directory mode skips subfolders. Use a flat self-contained export if possible or test a documented directory packaging mode and its unpacking procedure. Record and inspect the [specific version](https://github.com/Kaggle/kaggle-cli/blob/main/docs/model_variations_versions.md) using the returned owner, model, framework, variation and version. Download into a third empty directory.
- **Access test.** Open both final links without owner privileges. Verify anonymous access where supported. If a platform requires sign-in, also verify with a non-owner account and state that requirement. Check listing visibility, artifact availability, hashes and offline load independently. A transport archive can have a different hash. Compare the extracted model files. Treat gating or acceptance terms that obstruct judging as unresolved until checked.
- **Recovery.** On a timeout inspect the remote version and checksums before retry. If one mirror fails, preserve the verified version, correct the other under applicable approval, then repeat both checks. Never overwrite a submitted artifact to repair its score. Keep a dated record of any later release.

The public project repository should expose a quick offline replay on cleared examples and an end-to-end rerun guide with immutable inputs, training recipe, runtime lock, resource needs, licenses and full results. For restricted test material disclose exactly which results outsiders can reproduce and provide a separate public check. Link the [competition checklist](COMPETITION_STRATEGY.md) to the actual release record when complete. Only the participant submits through the event portal.
