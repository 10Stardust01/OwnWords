# MetricWitness research package

**Start with the [decision report](DECISION.md)** and open [demo.html](demo.html) in a browser. The demo runs offline. It contains a constructed example and a replay of measured base-model outputs. There is no trained model in this package.

| If you need to… | Open |
|---|---|
| Check the recommendation against the official rules and past entrants | [Competition intelligence](COMPETITION_INTELLIGENCE.md) |
| Challenge the selection | [Eight alternatives and premortems](CANDIDATE_ANALYSIS.md) · [Prior art](PRIOR_ART.md) |
| Reproduce the pilot | [Experiments and commands](FEASIBILITY_RESULTS.md) · [All metrics](evidence/results.json) |
| Implement and extend the model | [Architecture](ARCHITECTURE.md) · [Proof and algorithms](ALGORITHMS.md) · [Data](DATASET_DESIGN.md) |
| Freeze the comparison | [Experimental protocol](EXPERIMENT_PROTOCOL.md) |
| Plan platform actions | [Capabilities and release](ADAPTION_CAPABILITIES.md) · [Budget](CREDIT_BUDGET.md) |
| Schedule work, split responsibilities and check submission | [Execution plan](EXECUTION_PLAN.md) |

Run `python lab/evaluate.py` from this directory with Python 3.12. It regenerates the local controls and evaluates saved predictions in private/replay. Run `python lab/optimal.py` and `python lab/frequency.py` for the independent question policies. These commands use the standard library only. Fresh model inference needs the separate CPU runtime and model specified in the feasibility report.

The ZIP is a working handoff for the entrant. It contains the internal credit snapshot and planning material. Do not publish it wholesale. The ZIP excludes local models, binaries, private scratch files, personal attachments, credentials and caches. SHA256SUMS.txt covers the included project files except itself. All documentation, code and synthetic examples were prepared with AI assistance during this session. Review and disclose contributions and reuse before any release.
