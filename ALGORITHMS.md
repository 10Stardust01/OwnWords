# Metric semantics and the three-question control

## Problem

An ordered log contains rows (ticket, requester, solved_after_update, human_author). Requester is immutable per ticket. Order is total. There are no nulls or tied positions. Each row is a state observation, so two successive solved rows are possible. A transition to solved would require different semantics. No joins, changing owners or implicit date range. An empty log returns zero.

| Position | Values | Meaning |
|---|---|---|
| grain | E, T, P | Number of retained events, distinct tickets, distinct requesters |
| status | S, A | Keep solved observations only, or all statuses |
| author | H, A | Keep human edits only, or all authors |
| history | L, A | Take latest per ticket before filters, or scan all rows |

Each position also permits ? for unspecified. An explicit “all” is evidence. Silence leaves the slot unresolved. A complete code h defines a function f_h(D). Current defaults can fill unmentioned positions. Explicit changes override a default on that position only. Explicit indecision clears it. Retired notes have no authority. Conflicting active clauses, partial disjunctions and outside concepts require review in the extended system. A four-slot mask represents a Cartesian product, so it cannot encode arbitrary correlations. Never silently widen a disjunction or narrow uncertainty to a preferred guess.

## Exhaustive behavioral equivalence

[Implementation](lab/metric.py) enumerates 24 codes and 108 masks. Relabel tickets in first-occurrence order, then requesters in first-ticket order. This canonicalization preserves equality and all counts. With n rows there are 4^n times the sum over k of S(n,k) B(k) histories, where S is a Stirling number of the second kind and B a Bell number. This gives 4, 48 and 768 at sizes one, two and three. Empty logs add no distinctions.

A code signature is its vector of counts over these worlds. Across the 52 worlds of size one or two there are 18 distinct signatures. That proves at least 18 globally distinct functions. There are at most 18 because, for each of four filters, latest-first leaves at most one entry per ticket, making E and T equal. With no filters, taking the latest also preserves the distinct tickets and, by immutable ownership, the distinct requesters. Those two further independent merges complete the upper bound. Thus equality of signatures is equivalent to equality on **all finite legal histories** for this grammar. Any inequivalent pair has a witness of at most two rows. This proof must be redone if the grammar changes.

The SQL implementation uses COUNT, COUNT DISTINCT and a grouped MAX(rowid) for latest. It checks all 24 × 820 executions. Python computes signatures separately. They share the specification and inputs. This cross-check does not certify the reader's interpretation of English.

## A compact executable definition

[Exact set cover](lab/suite.py) indexes the 153 unordered behavior pairs. Each table covers the pairs whose counts differ. Collapse identical coverage bitsets and drop strict subsets because cost is one per question. Search depths in increasing order, branching on a missing pair with the fewest options. Any valid solution must include a table separating it. The pilot found 171 coverage patterns, 117 maximal ones and this separating set. Rows below are chronological.

| Card | Ticket, requester, status, author |
|---|---|
| I | a/u/open/human, b/u/solved/human, c/u/solved/human |
| II | a/u/solved/human, a/u/solved/human, a/u/open/bot |
| III | a/u/open/human, b/v/open/human, c/w/solved/bot |

Every response is an integer 0 through 3. Two questions admit at most 16 answer patterns, even with adaptive selection. The three cards uniquely identify all 18 classes, proving optimal worst-case cardinality under this **specific** bound and response channel. This is a local result, with no priority claim. A dropdown or a larger table changes the lower bound. An analyst who gives inconsistent answers must be allowed to correct them. A valid but unintended triple is undetectable without further evidence.

Store the chosen behavior's triple beside a human-readable definition as a regression test. Example TSAA gives (2,1,1) while TSAL gives (2,0,1). The second card catches a reopened ticket. Matching three tests certifies equivalence between codes inside the grammar only. Arbitrary SQL can pass these examples and diverge elsewhere.

## Two scopes, identical reader

Let G be the set of distinct signatures admitted by a request. Compute P analogously from the prediction. For one-off use return the number if the set of current counts has cardinality one. Otherwise clarify. For saving, require a single behavior and retain the original constraints and unresolved distinctions in the audit record. If alternatives are equivalent, show that fact. Even then a human confirms publication. A one-off agreement supplies no authorization to save.

For ambiguous definitions, partition P by the answer on table w. Choose w minimizing the tuple (largest remaining bucket, row count, canonical enumeration index). This greedy minimax criterion uses distinct behaviors to avoid over-weighting synonyms. It is optimal for the largest one-step bucket only. For two meanings it finds a shortest separator. For many meanings it may prefer a longer, better split. A minimal example for two candidates is not necessarily the best next question. [Dialogue](lab/metric.py) filters by the selected answer, detects an empty set as conflict and defers at the budget. Simulator truth is a held-out code used only to answer questions and score the result. In the pilot the episode is for saving only. One-off evaluation measures the initial decision.

For one-off follow-up, allow direct clarification on the real table if the owner can choose a definition, otherwise select the synthetic question minimizing worst remaining **distinct current counts**, breaking ties by largest behavior bucket, then length. Stop when all remaining current counts agree. Avoid asking users to perform the full analysis themselves. Provide a “neither / unsure” path.

## Implemented adaptive control

[Dynamic program](lab/optimal.py) and [uniform tree](evidence/optimal.json) implement the first two ideas below in the truthful simulator. For prior p and set S, minimize total weighted remaining question count

    D(S, d) = mass(S) + min_w sum_b D(S_b, d-1)

over strict splits. Singletons cost zero. Sets larger than 4^d are infeasible, including non-singletons at depth zero. Equivalent partitions share a representative. The lower bound used for pruning adds the mass of every non-singleton child because each needs another question. Trace every path to its true singleton. With a uniform prior over 18 meanings and a three-question cap, the optimal external path length is 46, giving **2.556 questions** on average. One class takes one, six take two and eleven take three. That distribution is a model assumption. Reweight the tree on each evaluation population.

For the reader-guided variant use p = 0.5 Uniform(18) + 0.5 Uniform(P). Integer mass scales by 36|P|. The prior ranks questions and never deletes an interpretation. The result remains exact within three questions for every predicted mask given truthful answers in the grammar. The mixture is a design choice, with no calibration claim. Pilot values are exploratory. This separates two experiments, one that measures the consequences of trusting a reader, another that measures its usefulness even when no proposal is trusted.

## Research extensions in priority order

1. **Separate a fast proposal from a certified fallback.** Start a shadow set of all 18 behaviors. Apply only user-confirmed constraints and actual question answers to it. Never prune this shadow set with model guesses. Show when the proposal would have stopped and how many possibilities still remain. A verified mode stops only on shadow agreement. Simulate a wrong prior, a missed interpretation and one erroneous answer. Record how often the extra check prevents a wrong commitment. Assume correct answers only in the formal claim.
2. **Optimal adaptive baseline.** Precompute answer partitions on each class bitmask S. With a uniform prior on classes, C(singleton)=0 and C(S)=1+min_w sum_b |S_b| C(S_b)/|S| over strict splits. For a depth cap add a remaining-turn state and define terminal failure explicitly. Memoize reachable subsets. For a learned prior retain positive mass for every class, integrate posterior probabilities instead of cardinalities and compare questions at the same certification policy. Reweight intent only with cross-fitted development calibration. If a proposal saves turns by pruning the true meaning, count the loss.
3. **Versioned amendments.** Keep all old examples as regression cards. Generate a new separating row history between previous and revised definitions, or certify equivalence. Score both applying the requested change and preserving untouched slots. A new rule in context is information, training teaches its interpretation.
4. **Broader catalog.** Add explicit codes for bot-only, open-only, earliest, and a selectable first/last filter order. Begin with allowed-ID subsets in a supplied catalog. Derive constraints and independently revalidate every identity. Until a completeness proof exists, call signatures bounded tests and decline to equate unseen programs. Move to counterexample-guided search or SMT for longer histories. Keep this secondary track isolated from the proved result.

The exhaustive suite is small enough to precompute and serialize. The main opportunity for weights is better interpretation and reduced interaction effort on independently phrased cases. The checker itself already works without a model.
