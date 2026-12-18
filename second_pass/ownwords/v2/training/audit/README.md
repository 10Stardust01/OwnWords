# Rechecking the training export

Use the selected dataset export in JSONL form with original_prompt and original_completion. Keep the file outside the repository. From this directory run the following with Node 24 and Python 3.12.

```sh
node dataset.cjs PATH_TO_EXPORT.jsonl
python -B compare-training.py PATH_TO_EXPORT.jsonl
```

[Aggregate counts](counts.json) · [Digest comparison](comparison.txt)

The provider export uses different field names and row order. The Python check matches unchanged rows to the public curriculum and resolves reviewed repair rows by unique conversation history and target. It restores the documented curriculum ranking and canonical JSONL format. The digest is compared to the original lock. The pre-review curriculum is distinct from the separately matched experimental control.

The Node check uses the release tokenizer. Reply lengths list the 10th, 50th, 90th, 95th and 100th percentiles in characters. Cue groups cover 1–3 and 4+ letters. Each lists distinct cues, total rows, ambiguous cues and affected rows. Ambiguity ignores conversation context. The gate diagnostic tries the known answer’s capitalization solely to classify a rejection. It does not measure model accuracy. Reproducing the full check requires authorized access to the export.
