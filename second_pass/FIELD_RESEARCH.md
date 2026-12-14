# Field research · accessibility and changing intent

## First choice in this branch — communication with fewer corrections

**Target.** Help a literate person who uses switch or gaze input compose their own sentences with fewer motor actions. For a wrong suggestion, learn whether to offer another completion, request one more letter at a particular position or leave the person in direct typing mode. Never speak or send on behalf of the writer. Let them see and confirm the exact phrase, delete memories and override suggestions immediately.

**Measured need and competitive bar.** [Cai et al., Nature Communications](https://www.nature.com/articles/s41467-024-53873-3) describe gaze typing often below ten words per minute. Their SpeakFaster study reports 29–60% faster entry than baselines for two eye-gaze users. This small study shows that changing the interface can help and that an impressive competitor already exists. [Their earlier work](https://aclanthology.org/2022.naacl-main.91/) reports over 70% exact expansion by a 64B model in a restricted reply setting. [Character-based prediction](https://aclanthology.org/2025.findings-emnlp.826/) already combines subword models with domain adaptation. [SPICA](https://doi.org/10.1145/3742413.3789116) already retrieves dynamically organized personal context. Neither memory nor abbreviation expansion alone is a defensible novelty claim.

**Where even a powerful reader has a problem.** “I can go” and “I can't go” both give ICG. Even a perfect general model cannot observe which phrase the writer privately intends from identical evidence. A stale preference can make the wrong one more likely. This is an information constraint, not evidence that a specific frontier model fails a measured fraction of actual AAC requests. A good menu may resolve this without training. The hypothesis to test is that learning from corrected phrases improves *future interaction cost* under distribution change, especially for new phrasing that a cache cannot reproduce.

**Available inputs.** [Keith Vertanen's data release](https://zenodo.org/records/23565608) lists COMM2, Turk and Imagine under CC BY 4.0. Attribute, link terms, describe modifications and preserve upstream group splits. Exclude DailyDialog, which carries different conditions. During this pass the English files in Imagine's train, dev and test splits were located in a 3,221,130-byte archive matching the published MD5 ce5e71fec13925619e9fdcdc1e5610d4. No corpus is bundled here. The [paper](https://aclanthology.org/2026.mrl-1.31/) describes crowdsourcing, LLM editing and machine translations. These data do not establish longitudinal behavior of actual AAC users. Do not infer a disability, identity or longitudinal continuity from a row. Use an explicitly simulated stream and keep original unseen dialogues as a separate transfer test.

### Actual corpus probe

Within the English Imagine train split, 622 of 4,413 distinct normalized messages (14.1%) shared initials with another message. On the much smaller test split, 37 of 541 (6.8%) did. All test groups contained at most three alternatives. A three-choice menu with impossible foreknowledge of the test dictionary could therefore cover all normalized messages. This is an important argument against optimizing an elaborate question strategy on this dataset alone. The genuine challenge is proposing unseen expressions cheaply. These are within-split counts, sensitive to sample size, with no evidence about the frequency of ambiguity or user intent in the wild.

Local measurement on the identified archive gave the following results. To replay, place the verified imagine.zip in the working directory. The diagnostic uses ASCII English normalization only.

```python
import collections, json, re, zipfile
with zipfile.ZipFile('imagine.zip') as archive:
    for split in ['train','dev','test']:
        x = json.loads(archive.read(f'imagine/en/imagine_{split}.json'))
        d = collections.defaultdict(set)
        for r in x:
            w = re.findall("[a-z]+(?:'[a-z]+)?", r['text'].lower())
            if w:
                d[''.join(v[0] for v in w)].add(' '.join(w))
        print(split, len(x), len(d), sum(map(len,d.values())),
              sum(len(g) for g in d.values() if len(g)>1),
              sum(min(3,len(g)) for g in d.values()))
# split   raw   initials  unique  ambiguous  oracle top-three
# train  5019   4044      4413    622        4365
# dev     557    522       533     19         532
# test    566    521       541     37         541
```

### Prototype and disproof

1. Split by source dialogue before abbreviation, augmentation and translation. From each target derive initials, observed prefixes and multiple partial reveal states. Keep exact target hidden from predictors. Preserve punctuation, negation and names in the final composer. Expose prior turns only, with no future context. Report general-population outcomes separately from a tagged subset of naturally colliding initials. No artificially ambiguous cases in the headline.
2. Generate proposed expansions with a compact reader. Check every visible letter and any locked words deterministically. Partition surviving suggestions by next letters. Keep an explicit “none of these” and direct spelling path because a finite beam can miss the intended sentence. MetricWitness's finite completeness proof cannot transfer to arbitrary language.
3. Compare direct typing, predictive keyboard, phrase cache, adaptive character n-gram, frequency-ranked menu, nearest previous corrections, strong prompted reader and adapted reader under identical information and menu size. Compare an identical active-letter controller across models. Use offline dynamic programming on logged replay states to estimate lowest action cost given each candidate slate. Train only on observable states. An oracle that knows the future target cannot select the live next letter.
4. Keep accepted corrections in a local, revocable, time-stamped index. Replay the same chronological prefix for every method. Change topic or retire a phrase only on recorded evidence or a declared simulation intervention. Compare global tuning alone, personal retrieval alone, both and full reset. Never learn from a suggestion merely displayed. Evaluate first-use, unseen recombinations, repeated phrases and recovery after reversal separately. Keep personal communications out of shared training or hosted memory.
5. Use Adaptive Data to vary non-private conversation context with frozen targets and abbreviation checks. Verify every change to turn meaning. Use Visualize to trace failures by phrase rarity, language, edits, negation and cache age. Use AutoScientist for a global proposal model trained on verified correction traces. Separate any later weight update from instantaneous local memory. An optional hosted memory arm can use fictional streams only, subject to permission and cost.
6. Primary endpoints are total selections per exact final character and the fraction requiring full spelling. Charge suggestion scans, repairs, confirmation and fallback. Include p95 wait, rejected proposals, tone drift and negation errors. Bootstrap entire dialogues. Report time under multiple dwell-cost assumptions as simulation. A label-preserving final confirmation makes output accuracy a misleading headline. Report candidate coverage before confirmation. No human speed or accessibility claim without actual user evidence.

**Gate.** Prefer this over MetricWitness for human importance and a natural reason to evolve. Demote it for this competition unless a fresh, strong prompt plus personal retrieval leaves an interaction deficit and the learned reader beats the best conventional alternative on unseen phrases. If the cache wins, ship the cache. Software replay alone cannot establish the right motor-cost model.

## Second choice — accessible transit disruption review

**Use case.** Help a transit agency review whether a new text alert invalidates a step-free transfer or supersedes an older detour. Show the operator a previously valid journey rendered impossible by the proposed graph edit. Keep it an offline quality-assurance tool, never route live travelers from an unverified prediction.

[Interviews with 12 blind and low-vision transit riders](https://www.sciencedirect.com/science/article/pii/S2667091726000701) examine recovery from disruptions. [TripTide](https://aclanthology.org/2026.findings-acl.2002/) reports worsening disruption handling on longer itineraries. [TurnBack](https://aclanthology.org/2025.emnlp-main.440/) reports poor geospatial reversal. These findings concern itinerary revision and spatial reasoning. Neither measures extracting an elevator closure from a notice. Give route search to a deterministic graph solver. The open research question is text-to-edit fidelity across changing notices.

[GTFS service alerts](https://gtfs.org/documentation/realtime/feed-entities/service-alerts/) already support time ranges and entity selectors. Apply them directly. Test only whether learning can recover missing scope, exceptions and revisions in human text or flag conflicts with structured fields. Existing [GTFS alert processing](https://github.com/hdia/LLM_PT_Alerts) already covers normalization and summaries. [New York equipment inventory](https://data.ny.gov/Transportation/MTA-Subway-Elevator-and-Escalator-Asset-Inventory/94fv-bak7) and [outage aggregates](https://data.ny.gov/Transportation/MTA-NYCT-Subway-Elevator-and-Escalator-Availabilit/rc78-7x78) can inform schema and plausibility. They do not constitute a paired text-to-graph benchmark. Confirm agency-specific reuse terms and record-level event availability before training.

**Experiment.** Replay incident threads chronologically with independently checked edits keyed by facility, direction, start, end, replacement ID and uncertainty. Restrict memory to accepted local aliases with expiry. Score false reachable journeys, unnecessary exclusions and time to recover after a restoration. Hold out entire stations, agencies and future incidents. Compare structured-only, template extraction, retrieval and prompted or adapted readers with identical routing. Require a licensed archive with independent labels and a real residual error beyond structured feeds. Without it, this remains weaker than MetricWitness on evidence despite a compelling public benefit.

## Overall judgment

The strongest opportunity here is preserving personal agency under a costly communication channel. Its advantage is that ownership, local inference and personal history have natural value. The central unresolved question is whether a model update improves over retrieval, active elicitation and existing predictive interfaces on real inputs. Neither candidate has been shown to beat a contemporary frontier system in a controlled comparison. Treat any such claim as premature.
