# Refinement round for the hackathon submission

Date: 23 December 2026. In the working tree, not committed. The previous round's report follows below.

Words used here: **tested** means an automated test covers it; **checked** means it was exercised in the built-in browser on a production build; **implemented** means written and compiling, but neither.

## Causes found

| Problem | Cause |
| --- | --- |
| Brain and labels under panels | Framing used hard-coded panel widths; labels only avoided each other vertically |
| Muddy, patchy transparency | The surface shader always darkened back faces, so the inner side of every open parcel showed through the ghosted cortex |
| Connections hard to see | Thin world-space tubes in a light teal |
| "Numbers or letters" text | Stale scenario copy |

The transparency fix is one shared shader value: inner faces darken only in the Explorer or when a cut exposes them. The model file is unchanged.

## Changes

| Area | What changed | Status |
| --- | --- | --- |
| Framing (`lib/layout.ts`, `brain-stage.tsx`) | The brain is fitted to the area panels leave, measured from the page and re-measured on resize; labels stay inside it | tested, checked |
| Focused workspace (`workspace.tsx`) | Full-screen task, page behind inert, brain not drawing | checked |
| Quick demonstration | 4 practice and 13 mixed trials, labelled as too small a sample; not saved as a result value | tested, checked |
| Interruptions | A trial that was on screen is dropped, not replayed; feedback and sums also pause | checked (switching) |
| Reaction time, spatial recall | Responses over 5 s left out; a sequence interrupted by leaving the window is replaced | implemented |
| Results | One primary figure, cautions, median and error bars, trial plot, "Explore the brain behind this task" | verdict tested, checked |
| Brain step | Camera angle per region, relationship meaning, an everyday example | checked |
| One-session compare (`tracks.tsx`) | Two event tracks on one time scale with playhead, previous/next event | segments tested, checked |
| Summaries | Largest difference in minutes leads; table of time, longest stretch, phone, breaks, changes | tested, checked |
| Over days (`cumulative-chart.tsx`) | Both routines added up, with day marks and click to choose a day | totals tested, checked |
| Scene drawings (`scene-card.tsx`) | Page, phone, planner and notification redrawn | checked |
| Connections (`engine/network.ts`) | Screen-width lines with a pale edge; choosing one brings its two ends forward | checked |
| Content | Switching wording fixed; doomscrolling now leads to task switching and says it does not measure doomscrolling | implemented |

## Switching protocol and calculation

Digits 1, 2, 3, 4, 6, 7, 8, 9; rules odd/even (F/J) and below/above five (F/J). Short: 78 trials. Full: 138. Demonstration: 17. Switching cost = median correct switch time minus median correct repeat time, inside the mixed block only; practice and the first trial of a block are excluded. Trials under 150 ms or over 5 s, or hidden, are invalid. Accuracy = correct / valid. A difference is shown only with at least 8 correct trials of each kind (3 in the demonstration). Under 25 ms is described as "about the same": a disclosed rule of thumb, not a statistical test.

## Test results

- `vitest`: 70 of 70 pass. `tsc`, `eslint`, production build: clean.
- Layout sweep at 1920×1080, 1440×900, 1440×852 and 1280×720 over seven routes: no label on a panel, outside the window or over another label; no sideways scroll. Compare tracks on screen at all four.
- 768×1024 and 375×812: spot-checked (switching intro, workspace on mobile, compare on mobile). Not a full sweep.
- Switching interruptions: held key ignored; rapid presses recorded once; blur pauses and keys do not resume; navigating away removes the workspace and restores the page. No console errors.
- Browser responses were scripted. None of those times are human data.

## Rendering measurement

1440×852, one machine, 240 animation frames each.

| State | Brain frames drawn | Frame interval median / p95 / max |
| --- | --- | --- |
| Experiment introduction | 240 | 8.3 / 8.4 / 8.5 ms |
| Task workspace | 0 | 8.3 / 8.4 / 8.5 ms |

Suspending the brain removes its drawing work. It made **no measurable difference to frame stability** on this machine, which had headroom either way; slower devices were not measured. Screen and keyboard latency are not measured or corrected.

## Screenshots (`screenshots/round2-*`)

Before and after: `before-experiment` / `after-experiment`, `before-materials` / `after-materials`. Also workspace, mobile workspace, demonstration results, brain step, compare tracks, cumulative chart, connections.

## Not completed or not verified

- Tab switching and minimising were simulated with a blur event, not performed by hand.
- Reaction, attention, memory and focus were not re-run in the browser this round.
- Keyboard-only and screen-reader passes, and reduced motion, were not re-tested.
- The demonstration was not timed with a person; "about 40 seconds" is an estimate.
- Inner surfaces of open parcels still show as faceted where parcels overlap; that is the mesh, which was not edited.
- Relationship curves are conceptual, and anchors are parcel centres, not tracts.
- The inferior frontal junction is approximated by pars opercularis; the atlas has no exact label.

---

# Scenario Lab, Compare and Cognitive Lab: implementation report

Date: 23 December 2026. The work is in the working tree and is not committed.

## Problems found

- **Compare:** at 1280×720 the timeline covered the input fields (`screenshots/before-compare-1280.jpg`). The flex grid was allowed to shrink below its content.
- **Scenarios:** a fixed list of stages. Choices did not change what happened next.
- **Network:** heavy tubes drawn over everything, anchored to the middle of whole structure groups.
- **Task switching:** a number rule and a letter rule on a two-part stimulus, not two comparable numeric rules.
- **Experiments:** losing window focus was not handled, and stopping a run had no confirmation.
- **Brain explanation:** results led to a static list of regions.

## Architecture decisions

| Decision | Reason |
| --- | --- |
| Scenarios are data: a directed graph of moments (`lib/scenarios.ts`) walked by pure functions (`lib/graph.ts`) | Branching, rewind, the session clock and both comparison patterns share one tested source |
| Relationships and their anchors are a registry (`lib/relations.ts`) | Each has a meaning, a supporting claim and a stated limit; a test checks every anchor exists in the model |
| Compare is a normal scrolling page | Nothing is positioned over anything else |
| "Over days" shows one reference brain | Two identical brains would suggest a difference that no study supports |
| The engine stops drawing while a trial is timed | Rendering does not compete with response timing |
| The address holds the place (`lib/route.ts`) | A scenario, mode or experiment can be linked and reloaded |

No new 3D engine or assets were added. Compare shares geometry with the main model.

## Files

**New:** `components/compare-view.tsx`, `scene-card.tsx`, `scenario-parts.tsx`, `experiment-panel.tsx`, `experiment-results.tsx`, `journal-view.tsx`, `trial-runner.tsx`, `engine/network.ts`, `lib/claims.ts`, `compare.ts`, `graph.ts`, `journal.ts`, `relations.ts`, `route.ts`, `routine.ts`, `trials.ts`, `docs/`.

**Changed:** `app/globals.css`, `components/brain-stage.tsx`, `cognitive-lab.tsx`, `evidence-library.tsx`, `experience.tsx`, `experiment-tasks.tsx`, `scenario-lab.tsx`, `engine/BrainEngine.ts`, `engine/state.ts`, `lib/experiment-guides.ts`, `experiments.ts`, `lib.test.ts`, `scenarios.ts`, `store.ts`, `next.config.ts`.

Some new files come from the previous, also uncommitted, round of work.

## What changed

### Scenario Lab

- Four scenarios, each a branching graph with its own mechanism, decisions and consequences worded as possibilities.
- A drawn scene (phone, document or schedule) for each moment.
- Decisions stay pinned below the scrolling text. Autoplay stops at them.
- A path timeline with rewind, restart, previous and next.
- At the end of a path: time by activity, task changes, and "Compare as A / B".
- Primary and supporting regions in two ambers, thinner curves that grow in, and a numeric cortex opacity with reset.

### Compare

- **One session:** two paths on a common clock, each with its scene, task, regions, relationships, task changes and time by activity.
- **Over days (1 to 30):** totals, editable inputs, a 24-hour bar for doomscrolling and sleep, and study cards shown only on the day measured.
- Inputs cannot make a day exceed 24 hours. Freed time stays unallocated.

### Cognitive Lab

- Introduction, Experiment, Results, Brain, Apply.
- "Understand your results" reveals regions one at a time with their relationships.
- Apply links to the related scenario.
- Trial-level tables, spread of response times, and exclusion counts.

## End-to-end flow

Walk a scenario → compare your path with another → try the related experiment → see your measured result → see the systems involved → apply it → return to the scenario → optionally save to the journal.

## Sources

Claims live in `lib/claims.ts` with authors, design, population, findings, limits and DOI. Main ones shown in Compare:

- Castelo et al. 2025, mobile internet block, 2 weeks. It did not target doomscrolling.
- Belenky et al. 2003, 7 days of restricted time in bed.
- Van Dongen et al. 2003, 14 days at 4, 6 or 8 hours.

These were checked mainly against abstracts and indexing records, not full papers. No subject expert has reviewed the content.

## Experiment methods

| Experiment | Method | Reported |
| --- | --- | --- |
| Reaction time | 5 or 20 valid trials, random 1.2 to 3.5 s wait | Median, fastest, slowest, middle-half spread, early presses |
| Task switching | Digits 1–4 and 6–9; odd/even and less/greater than five; practice, single, single, mixed, single, single; 78 or 138 trials | Switch cost, mixing cost, accuracy, spread, every trial, order number |
| Attention | Colour-word task, 4 practice and 24 main trials, half matching | Interference, errors, accuracy by condition |
| Spatial recall | Repeat a sequence of squares (serial recall) | Longest span reached |
| Focus | Symbol search, with and without interruptions, order randomised | Times, accuracy, cost after an interruption |

Response times under 150 ms or over 5 s are left out. Trials are discarded when the window loses focus. Display onset is estimated from the prepared animation frame, not measured at the screen.

## Formulas and assumptions

- Days totals: daily figure × days.
- Session totals: sum of each moment's illustrative minutes up to the clock position.
- Uninterrupted block: session length ÷ (switches + 1).
- Restart overhead: count × the person's assumed seconds.
- Switch cost: median correct switch − median correct repeat, within mixed blocks.
- Mixing cost: median correct repeat in mixed blocks − median correct single-rule trial.
- Nothing forecasts brain change, activity, health or ability.

## Performance

Intel Core Ultra 7 255H, Arc 140T (ANGLE D3D11), Windows 11, in-app Chromium browser, 1440×900 at device pixel ratio 2 (2850×1800). One 4-second rotation run each.

| View | fps | Median frame | p95 frame | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| Explorer | 120 | 8.3 ms | 8.4 ms | 102 | 905,099 |
| Understand, with network | 119 | 8.3 ms | 8.4 ms | 183 | 2,087,536 |
| Compare, two brains | 111 | 8.3 ms | 16.6 ms | 186 | 2,512,560 |

Over 1.5 s, the engine drew 0 frames on the experiment's start screen and 0 during a reaction trial. Camera transitions, network animation and timeline scrubbing were not measured separately. Earlier runs on this device varied widely, so these are not evidence of a speed-up.

## Test results

- 60 unit tests pass: graph validity and reachability, branching and rewind, session clock, routine limits, anchors against mesh ids, trial generation and balance, scoring, invalid responses, links.
- Type check, lint and production build pass.
- Camera linking has no automated test.

### Browser checks

- Layouts at 1920×1080, 1440×900, 1280×720, tablet and 375×812. No horizontal overflow at 375 px.
- A scripted switching run (short) and reaction run (quick) from start to results.
- A full switching-scenario path, then "Compare as A".
- Explorer loads and renders as before.
- One console error was found (region volumes requested before the model loaded on a direct link) and fixed.

## Screenshots

In `docs/screenshots/`.

| Before | After |
| --- | --- |
| `before-understand-1440.jpg` | `after-understand-decision-1440.jpg`, `after-understand-1280.jpg` |
| `before-compare-1440.jpg`, `before-compare-1280.jpg` | `after-compare-session-1280.jpg`, `after-compare-days-1440.jpg` |
| — | `after-results-1440.jpg`, `after-results-to-brain-1440.jpg` |

## Limitations

- Labels do not test whether their region is hidden behind tissue. They avoid overlapping each other vertically and hide when zoomed far out.
- Curves join representative points on parcels. They are not tracts.
- Compare brains show regions, with relationships as text. No curves are drawn on them.
- Scenario minutes are illustrative.
- Laboratory-style tasks on an uncalibrated browser are not clinical tests.

## Not completed or not verified

- **No AWS Amplify persistence or sign-in.** No Amplify project is set up. The journal stays in this browser only and is not synced or protected by an account.
- Attention, spatial recall, focus, the extended reaction run and the full switching run were not run in the browser in this round.
- No human has taken the experiments.
- Independent (unlinked) cameras, reduced motion, screen reader use and keyboard-only use were not tested in the browser.
- The journal's new observation field was not tried in the browser.
