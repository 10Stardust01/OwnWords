# Writer interface and accessible input

**Decision.** Open the production editor in Full text, with a stable on-screen keyboard and optional suggestions. Give Initials, saved phrases and guided repair one-action entry points. The [word-entry study](../second_pass/ownwords/eval/RESULTS.md) found that even the strongest unconditional initials policy took 51.25% more simulated actions than a gain-filtered cache. Make a fresh start easy without imposing that route. Keep the existing [offline application](../second_pass/ownwords/OwnWords.html) and its example-first behavior intact for regression tests.

## Implementation boundary

Create the following files under `second_pass/ownwords/v2/ui/`. The functions below are proposed view interfaces. Import canonical types, reducer, verifier and policy from `../core/`. Derive view models from the reducer. Keep unsubmitted text in writer state, with only an IME composition buffer, caret, pending pointer gesture and focus anchor in the view.

| New file and interface | Implementation contract |
|---|---|
| `shell.ts` · `mount(root, store, effects): () => void` | Port semantic regions from [index.html](../second_pass/ownwords/index.html). Subscribe once. Return a teardown that revokes timers, modal handlers, listeners and requests. Route all user events through dispatch. |
| `editor.ts` · `renderEditor(view, previous): FocusPlan` | Port input, undo, mode and correction handlers from [app.js](../second_pass/ownwords/app.js). Reuse persistent DOM nodes keyed by slot ID. Use exact source substrings for unmarked tokens and separators. Render untrusted strings with text nodes. |
| `offers.ts` · `renderOffers(view, interactionLock): void` | Display up to three verified proposals, one optional question or a quiet state. Preserve position and identity during activation. Send the chosen ID, captured revision and input source to the reducer. |
| `access.ts` · `stepScan(state, event, enabledGroups): ScanState` and `bindDwell(root, getView, dispatch): () => void` | One activation pipeline for pointer, keyboard, dwell and switch. Test with a fake monotonic clock. Include dialog controls and its local keyboard. |
| `review.ts` · `openReview(snapshot, returnTo): void` and `confirm(snapshot, gesture): void` | Show exact text in a modal. Only the core can authorize a single transition into local message display. |
| `memory.ts` · `renderLibrary(entries, retention, status): void` | Add, use, prefer, remove, inspect, or clear saved wording. Surface storage failures and undo scope. Delegate persistence and deletion to the profile layer. |
| `compare.ts` · `openComparison(frozenInput, arms): void` | Freeze the writer revision. Run user-requested side-by-side comparisons with learning disabled. Label changes by component. Give the original editor focus on exit. |
| `evidence.ts` · `renderRun(verifiedRun, selectedPair): void` | Separate public experiment route. Only accept allowlisted, hash-verified, release-safe evidence. Never read current text, personal memory or a held-out answer file from the writing page. See [demo design](DEMONSTRATION_DESIGN.md). |
| `tokens.css`, `editor.css`, `access.css` | Extract the current [visual tokens](../second_pass/ownwords/style.css), separate responsive layout from access overrides and use native buttons, labels, textareas and dialogs. |

### The view cannot authorize a stale choice

~~~ts
type Ticket = Readonly<{
  requestId: string
  revision: number
  profileEpoch: number
  modelEpoch: number
}>
type OfferRef = Ticket & { candidateId: string }
type Gesture = 'keyboard' | 'pointer' | 'switch' | 'dwell'
type ReviewSnapshot = Ticket & { reviewNonce: string, literal: string }
type FocusPlan = { controlId: string, caret?: [number, number] }
type InteractionLock = 'none' | 'pointer' | 'dwell' | 'groupScan' | 'keyboardFocus'
~~~

These are projections of the shared contract. In review use the final ticket or mint a fresh local request ID for a manually typed message. Never require a successful inference to review literal text.

1. After an edit, selection move that changes completion bounds, committed composition, undo, context edit, preference change, model swap or deletion, invalidate outstanding tickets. Undo restores content with a **new** revision. No wraparound or ticket reuse within a session.
2. The controller chooses the bundled reader or the configured same-machine bridge at `POST /v1/propose`. Only the controller contacts that service. Keep the unmodified offline build network-denied. Use explicit engine labels such as “Local count model”, “Adapted model · local” or “Local fallback”. Never silently send a draft to a hosted service.
3. Render only a verified, current candidate set. On timeout, invalid response or worker failure, retain the editable literal and any still-valid local slate. Offer retry without blocking typing. On empty legal support explain “No matching suggestion. Keep typing or spell the marked word.” For a deliberate wait give a neutral “Keep typing” cue. Keep review reachable.
4. Once any option is targeted by focus, pointer press, dwell or scanning, lock the visible slate for that revision. Defer a newer result for the same revision until the entire group loses focus or the writer requests refresh. On input change, cancel the old gesture and disable its options immediately, even when the returned words look identical. Apply revocation immediately. Do not remap a pending selection by position.
5. At activation, resolve the original ID against the current ticket and rerun validation against authoritative writer state. A mismatch changes nothing. Announce “Suggestions changed. Choose again.” Suppress repeat events and duplicate click synthesis. A selection changes only the draft.

## Surface and transitions

Retain the ink `#20233f`, violet `#4e42c7`, white paper and pale `#f5f5fb` background. Use a 1,080 px content maximum, 16 px minimum body type, 28–44 px scalable writing line and 20 px offer type. Put the mode selector, one previous-turn control and undo above the editor. The writing surface, decision area and keyboard belong in that reading order. Keep comparison, evidence and account-like controls out of the typing path. Reserve the highest-contrast primary button for the next deliberate step. Use no automatic carousel, blinking countdown or score animation.

| State | Writer sees and can do | Required transition |
|---|---|---|
| Full text | Native caret and selection, context, completion, Repair words, Review | Replace only the active prefix at a collapsed caret. Preserve typed case and suffix. Suppress completion inside a word, during composition or over a selection. Make trailing auto-space provisional and remove it before punctuation or review unless the writer explicitly typed it. |
| Initials | One initial per word, optional context, editable drafts | A choice creates a guided draft. Empty or over-limit input gives a clear route to Full text without silently truncating or reinterpreting input. Keep the current 32-word guided limit until a longer route is tested. |
| Guided draft | Full literal preview plus focusable chips for words | Marking exposes that slot for replacement. A second activation reverses the mark. Unmarked words and separators remain fixed. Number occurrences from one for writers and zero for the model. |
| Repair | Marked words struck through with explicit “replace” labels. Locked words carry lock icons. The hint target has a ring and a numbered label. Each proposal underlines the exact changed spans. | For a profitable question preselect just the target, leaving physical focus where the writer put it. “Add one letter to word 2”, “Next marked word”, “Skip” and “Use literally” all remain reachable. A hint never commits a word. Allow further manual spelling, suppress repeated automatic questions within that repair round. |
| Literal override | A single-slot spelling field, original word and tentative replacement | Replacing a previously rejected word by hand is an explicit override. Show the literal result. To split words or edit separators use Full text. When leaving with unresolved marks, offer “Continue replacing” or “Restore marked words and switch” and preserve an undo snapshot. |
| Review | Complete exact text, optional visible-space overlay, “Keep editing”, unchecked “Save this phrase” and “Show this message” | Require nonempty writer text, no unresolved marks and no active composition. Cancel pending inference and dwell. Capture a nonce-bound snapshot, trap focus and start on a safe control. Require release of the opening key or switch before another gesture. |
| Local display | Only the approved wording, with a discreet “Write another” control | Require an explicit new pointer click, key or switch activation on Show. Check revision, epochs, exact text and nonce, then consume the nonce atomically. Escape returns to editing. Write another clears draft, context, outstanding requests and undo. No speech, send, clipboard write or background export. |

On a mark change keep keyboard focus on the same chip. When a hint already has input or the writer has chosen a slot, do not retarget it in response to delayed inference. On a selection, focus the first changed chip or the literal caret. Restore dialog focus by stable ID with an editor fallback. Reject a stale confirmation even if the literal was edited and undone to the same spelling. Invalidate the nonce on close, cancellation, profile switch or visibility loss. Dwell must never confirm, store, erase, export or switch profiles. An OS-generated deliberate click is a pointer input. The browser cannot establish the person's intent behind a synthetic device event, so support a switch-only confirmation setting.

### Interaction details that affect measured effort

- **Geometry.** Use at least 48 × 48 CSS px for primary actions, 64 × 64 in large mode and 8 px separation. At narrow widths stack messages. When a full keyboard row cannot meet the selected target size, use a 5-column wrapped alphabet grouped by QWERTY rows with separate punctuation and number pages. Keep the current key row and writing line reachable with a scrollable middle panel. Never clip a candidate, push the confirmation off-screen behind a sticky panel or require horizontal scrolling at 320 CSS px. Zoom, keyboard resize and orientation changes cancel active dwell.
- **Keyboard.** Support Tab, Shift+Tab, Enter, Space, Escape, Alt+1/2/3 for visible suggestions, Alt+Z for undo and Alt+S for scanning. Expose equivalent buttons and allow remapping or disabling shortcuts. Do not intercept native selection, clipboard shortcuts, IME composition or AltGr. Keep the activated key stable while updating text. Use grapheme boundaries for virtual backspace, convert to DOM offsets at the input adapter, and preserve Unicode and repeated spaces. Route unsupported segmentation to literal entry.
- **Single switch.** Cycle active groups in fixed order through suggestions, marked words, typing rows, edit actions and navigation. Within a chosen group cycle enabled controls, then Back. Return to groups after two passes. Offer 850, 1,250, 2,000 and 3,200 ms steps and pause/resume. Keep a distinct scan highlight and mode indicator separate from DOM focus. Enter or Space selects once per press-release. Esc stops scanning before closing a dialog. Modal entry restricts scanning to that dialog. On blur pause and require deliberate resume. Optional two-switch mode maps Next and Choose separately. Count each group and item activation and each interval waited.
- **Gaze-compatible input.** Support native pointer clicks and optional app dwell at 900, 1,500 or 2,200 ms. Start off. Use one dwell mechanism at a time. Cancel on target exit, blur, modal transition, pointer press, hidden tab, revision change or scroll. Require exit before rearming the same target. The progress indicator is local to the target, with a static border under reduced motion. Do not collect camera images or gaze coordinates. [Windows Eye Control](https://support.microsoft.com/en-us/accessibility/windows/eye-control/eye-control-basics-in-windows) is a candidate hardware path. Check launchpad occlusion, calibration, accidental activations and deliberate confirmation on a compatible device before claiming compatibility.
- **Accessible names.** Announce the action, slot and current value, including repeated words. For a correction name the changed slots first, then the complete sentence. A polite status region announces one stable change, such as “Two replacements available”, with its own region inside dialogs. Avoid reading full menus or reannouncing unchanged content on each keystroke. Provide opt-in spoken scan labels via the user's assistive technology. Respect forced colors and reduced motion. Target text contrast at least 4.5 to 1 and control/focus contrast at least 3 to 1. Audit against [WCAG 2.2](https://www.w3.org/TR/WCAG22/) before any conformance statement.
- **Profiles.** Reuse the six full-text frequency settings and show their plain-language effect. Frequent is the current product default. The selected simulation price of 0.25 corresponds to Fewer. Never infer medical ability. Retain only explicit phrases and individually enabled feedback summaries. Session-only is the new default at shared-device startup. Do not silently migrate the old unencrypted browser library. Offer import, discard or leave untouched. Forget must invalidate candidate caches and previews. Explain when wording remains in a current draft. Clear session independently purges it. If a write or deletion fails, show the actual persistence state and prevent further use of a revoked entry in memory.
- **Events.** Record menu presentation once after paint per ticket and visible slate, item count, exposed word count, decisions, corrections, switch steps and timestamps in volatile aggregate counters. A view event does not prove reading. Keep literal text, keystrokes, phrase hashes and arbitrary URLs out of telemetry. Separate observed duration, simulated effort and model inference timing. Benchmark mode uses authorized public fixtures only.

## Frontend release checks

Place deterministic controller, fake-clock and UI integration tests in `v2/ui/tests/`. Assert all of the following before release.

| Fixture | Required result |
|---|---|
| Two model completions resolve out of order while a candidate is targeted | Zero unintended text changes. The old ticket cannot activate. The current key and caret remain stable. |
| Paste “No,  I love you!” with two spaces after the comma and change only love | Exact two spaces, capital I, comma and exclamation survive acceptance, undo and review. A payload containing markup is rendered literally. |
| Press and hold Enter from Review through modal open, then dwell on Show | Zero displays. A fresh deliberate selection produces exactly one display and at most one approved memory write. Changing the profile invalidates the snapshot. |
| Use only one switch from an empty editor | Enter a word, add context, choose an offer, reject a word, spell an alternative, undo, review, cancel, reopen and display. Every enabled target and exit is reachable. |
| Dwell target moves during a model update, viewport change or lost focus | The old countdown is cancelled. No click can transfer to a different control. |
| Save a fictional phrase, reload, prefer, revoke, reload, then try storage denial | Startup examples reveal no saved text. Revoked memory contributes no prediction. Failed persistence is reported without losing the draft. |
| Test 320, 375, 768 and 1,280 px widths, large mode, zoom, high contrast and keyboard-only input | No hidden authority controls, focus loss, forced horizontal scrolling or color-only distinctions. Record actual browser/device versions. Manually check a screen reader and physical access devices separately. |

The [existing browser checks](../second_pass/ownwords/README.md) support only the listed prototype behaviors. Treat these production requirements as open tests until executed.
