# Blind comparison against a general reasoning assistant

**A strong general reader can solve most of these simulated repairs.** This is a high bar for a local specialist. The same assistant family recovered only five of the 24 exact replies from initials alone. Supplying additional evidence changes the problem dramatically.

| Literal replies recovered out of 24 | Initials only | Wrong words marked | Two-letter clues |
|---|---:|---:|---:|
| General reasoning assistants, raw | 5 | 22 | 23 |
| Qwen3.5-2B Q4, raw | 0 | 4 | 5 |
| Local count model, context and likelihood, raw | 0 | 1 | 1 |
| Same count model with mechanical layout restoration | 0 | 9 | 13 |

On 14 December 2026 three fresh Codex agent contexts, each without parent conversation history, received one file of 24 prompts. Each was instructed to read only that file, answer once per ID with the most likely reply, preserve the writer's formatting, use no references, inference tools, labels or other agents, and save a JSON map. [Initials](../preflight/initial.json), [marked](../preflight/marked.json) and [prefix](../preflight/prefix.json) tasks went to separate instances. The original answer maps are [initial](initial.json), [marked](marked.json) and [prefix](prefix.json). No prediction was edited or retried. [Replay](replay.py) matches every prompt to [the same 24 development dialogues](../preflight/PRELIMINARY.md) and invokes the same independent lexical and layout checks. The file answer counts as a finished response. No unobserved API values are imputed.

All 72 general responses passed the structural checks. Normalized exact was 8, 22 and 23. Across 29 editable positions in the repairs, 27 and 28 matched. Full details are in [results.json](results.json). Run `python -B general/replay.py` from the OwnWords directory to verify them.

These are batched, exploratory probes of one assistant family. A new model process per item, fixed inference budget, checkpoint hash, exact prompt envelope, measured costs and latency were unavailable. Earlier local conditions used independent requests or structured constraints. Do not infer comparative efficiency, a model ranking or a causal effect of fine-tuning. Prior corpus exposure is unknown. This sample is small and lacks long-term individual preferences.

The next useful test concerns competing *plausible* completions that differ in the writer's meaning. Collect genuine mistakes from matched readers, preserve grammar, record the correction that the writer intended and compare effort including clarification. Benchmark strong general inference and a reusable phrase list with identical permitted evidence. Repeating this easy repair slice at larger scale would leave the central question unresolved.
