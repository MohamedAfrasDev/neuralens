# NeuraLens: implementation report

## Scroll story and beginner-first Explorer

### 1. What was there before

- The landing page was a 450vh spacer with fixed text over it. The brain made one full turn and only its position and angle changed.
- Two overlay lines ("Every habit has a biology", "102 regions") carried no new information.
- The Explorer opened on a list of anatomical names and an empty right panel.
- The ivory surface was close to clipping to white, so folds read flat.
- It already had one canvas, one model, the section system and the hash routes. All are reused.

### 2. Landing page

Real document sections scroll over the one fixed canvas. Each holds with `position: sticky` while the brain settles; scrolling is native.

| Chapter | Text | Brain |
|---|---|---|
| Hero | headline, "Start exploring", "Explore the brain" | centred, left side |
| Habit | "Why is it so hard to put your phone down?", still phone alert, "Explore this habit" | right half, ghosted cortex, noticing / rewards / choosing marked |
| Parts | four function choices, "Explore further" | centre, atlas colours until a choice |
| Inside | corpus callosum and brain stem | left half, sagittal cut sweeps in |
| Choose | explore, habits, experiment | above the three entries, front-right view |
| Explorer | panels slide in | anatomical, default camera |

### 3. Animation and state

- One ScrollTrigger (`components/experience.tsx`) turns scroll position into a chapter position from 0 to 5 (`lib/story.ts`, `chapterAt`).
- The stage reads it each frame for camera and framing. React state changes only when the chapter or the stepped cut position changes.
- Surface opacity fades between chapters. The cut moves in steps of 0.02 and is applied only once the capped section has loaded, so a hollow clip is never shown.
- Story state is separate from the Explorer's view state, so highlights, opacity and clipping do not leak into the Explorer. Once there, scrolling no longer sets the pose.
- Reduced motion: no scrub or interpolation; each chapter is a still picture.
- No idle rotation was added. The hero keeps its slight pointer parallax.

### 4. Rendering

- Softer key and fill, warm rim, lower exposure and environment light, rougher material.
- Fold shading: a per-vertex value baked at load from the surface's own shape darkens hollows. No geometry changes and no extra render pass.

### 5. Functional exploration

`lib/functions.ts` groups existing parts; research comes from the existing `PARTS` entries. No new citations.

| Function | Parts marked |
|---|---|
| Thinking and planning | superior and rostral middle frontal, frontal pole, caudal anterior cingulate |
| Learning and memory | hippocampus, entorhinal, parahippocampal |
| Paying attention | superior and inferior parietal, caudal middle frontal |
| Emotions | amygdala, insula, rostral anterior cingulate |
| Seeing and hearing | occipital parcels, fusiform, transverse and superior temporal |
| Movement | precentral, paracentral, caudate, putamen, cerebellar cortex |
| Sleep | brain stem, thalamus, ventral diencephalon |

The region panel shows name, one plain line, main roles and an everyday example, with location, related structures and research behind disclosures (open in Science mode). The plain lines and examples are new wording.

Navigation now reads "Explore the brain / Understand habits / Try experiments / The science / My journal" where there is room, with short names otherwise. The wordmark returns home.

### 6. Screenshots

`docs/screenshots/round5-before-*` and `round5-after-*`, at 1440 and 390 wide. `round5-before-explorer-1440` and `round5-after-explorer-1440` share a camera angle.

### 7. Performance

Production build, Chromium on Windows 11, Intel Arc 140T, one run each.

| | Before | After |
|---|---|---|
| Ready, 1440 / 390 | 0.54 / 0.83 s | 0.93 / 0.92 s |
| Frame while scrolling the story, median / p95 | 8.3 / 8.4 ms | 8.3 / 8.4 ms |
| Long tasks while scrolling | 0 ms | about 60 ms |
| Worst single frame | not measured | 58 to 92 ms |
| JS heap after scrolling, 1440 / 390 | 65 / 81 MB | 151 / 245 MB |

The longer load includes the fold-shading bake (not timed on its own). The story now loads the section assets and some closed volumes that were loaded on demand before; 11.6 MB of resources after a full scroll. No phone hardware was tested.

### 8. Accessibility

- axe (WCAG 2.0 to 2.2 A/AA rules): no violations on six story states and one Explorer function state, at 1440 and 390 wide.
- Keyboard: tab order from the wordmark through navigation to the hero buttons; "Start exploring" moves focus to the next chapter.
- Reduced motion and blocked WebGL were exercised. Without WebGL all text and the function panels work, under a notice.
- Not done: screen-reader testing, or testing with children or any users. This is not a claim of validation for children.

### 9. Tests and checks

- 90 unit tests pass (15 new in `lib/story.test.ts`), type check and lint clean, production build succeeds.
- Browser, at 1920x1080, 1440x900, 1366x768, 768x1024 and 390x844: all chapters, a function, a region, both browse modes keeping the selection, no horizontal overflow.
- Also exercised: rapid and reverse scrolling, refresh mid-story, resize in the Explorer, the landing entry points, deep links to scenarios, compare, experiments, research and journal, search, isolate and show all, a coronal cut, manual rotation.
- Not re-run: taking the timed experiments, saving to the journal, operating Compare.

### 10. Files

New: `components/story.tsx`, `lib/functions.ts`, `lib/story.ts`, `lib/story.test.ts`. Changed: `components/{experience,brain-stage,explorer,explorer-toolbar,icons}.tsx`, `engine/BrainEngine.ts`, `lib/store.ts`.

### 11. Limitations

- Function groups and everyday wording are not reviewed by a specialist.
- Fold shading is baked per part; faint pits show on the cerebellum and a few gyri.
- On a phone, only three navigation items show before the introduction ends.
- The story demonstrates the sagittal cut only.
- No AWS Amplify configuration exists in the repository.

---

# Earlier rounds

Direction: a printed anatomy monograph. Warm paper on a stone wall, hairline rules, square corners, serif running heads, Schibsted Grotesk for text, burnt sienna and petrol as the only pigments.

- Removed: blur and glass panels, pill shapes, boxed cards, side stripes, spaced uppercase labels, emoji, arrows on buttons and the pulsing scroll cue.
- Added: `components/icons.tsx`, a small set of line icons.
- The highlight and atlas colours are muted, and Research now shows the plain anatomical brain.
- Screenshots: `screenshots/round4-*.jpg`, at 1366x768 and 390x844.
- Checked: 75 unit tests, type check, lint and build pass; no horizontal overflow and no axe violations on the screens captured, except target size on the phone-width Compare timeline, where short events are 8 to 14 px wide. Back, Next and the time slider reach the same steps.

---

# Plain-language and accessibility round

Goal: a story simple enough to aim at a six-year-old, with the science one switch away. That is a design target. **No child or other user has tried it**, and nothing here shows it is suitable or validated for children.

## 1. Initial UX audit (build `7eb233d`)

| View at 1366×768 | Controls under 44 px | axe violations |
| --- | --- | --- |
| Understand | 36 of 37 | none |
| Compare | 46 of 46 | target-size ×3 |
| Task switching | 17 of 17 | none |
| Explorer | 58 of 58 | none |
| Research | 88 of 90 | none |

Also found: default screens led with technical names and "Stage n of 5" labels; research text sat beside the story; repeated events made the timeline long; Compare was dense; experiments had five steps before the point was clear; highlighted regions pulsed and a dot travelled along each connecting line, which redraws continuously and can read as a signal with a direction.

## 2. What changed

- **Science mode** (header switch, off by default) adds anatomical names, research and method detail. Qualifications stay visible with it off.
- **Understand** is a story: headline, under 35 words, an illustrated moment, one question. Areas and relationships have plain names. The timeline groups repeated events into chapters. The ending summarises time and offers one main next step, Compare, carrying the walked path.
- **Compare** states the main difference first, labels finished paths, separates "up to now" from "whole story", and offers two time bases.
- **Over days** has sliders with editable numbers, 1–30 day shortcuts, selectable brain systems on one unchanging brain, and "Where could your time go instead?", which updates the 24-hour bar.
- **Experiments** have three phases: Try it, See results, The brain. Method and full tables are expandable.
- **Access:** 44 px minimum on the main controls, Read aloud (never automatic), reduced-motion rule, a message and word equivalents when WebGL fails, shorter phone header, choice placed above the illustration on phones.
- **Rendering:** pulse and travelling dot removed.

## 3. Component architecture

- `lib/plain.ts` — every plain-language string (steps, areas, relationships, endings) and chapter grouping.
- `lib/systems.ts` — the selectable brain systems.
- `components/understand.tsx` — the story view; `scenario-lab.tsx` now only chooses between it and the experiment.
- `components/read-aloud.tsx`, `time-planner.tsx`, `try-demo.tsx` — speech, freed-time planner, experiment introductions.
- `lib/store.ts` — `science`, `system` and `moved` state.

## 4. Before and after

Before: `screenshots/round2-*.jpg`. After: `screenshots/round3-*.jpg` (the understand, compare, experiment, phone, zoom, science-mode and no-WebGL views).

## 5. Functional checks

75 unit tests pass, with new ones for plain-language coverage, chapter grouping, 0 and 1 day, 840 vs 140 checks, a 35 h difference over 14 days and allocation limits. Type check, lint and production build pass.

Exercised in a browser with one-off Playwright scripts (not committed; the project has no end-to-end suite):

- Two paths through each of the four scenarios to the ending and into Compare. Not every branch.
- Back, revisiting a grouped event, Restart, Compare playback and Restart, day shortcuts, the time planner.
- All five experiments open and close their full-screen activity. Only the reaction demonstration was completed through results and the brain step.

## 6. Accessibility checks

- axe (WCAG 2.0–2.2 A and AA rules): no violations on Understand, Compare, Task switching, Journal and Research at 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 and 683×384. Explorer had target-size violations in the first pass; none after the header fix, rechecked at 1366×768, 390×844 and 375×812.
- No horizontal page overflow at those sizes.
- Keyboard only: a whole doomscrolling story to Compare; the first 24 tab stops all showed a focus ring; focus did not leave the experiment dialog.
- Reduced motion emulated: no running animations on the experiment screen.
- WebGL blocked by overriding `getContext`: story and Compare usable, no page errors.
- Read aloud: silent until pressed, then Pause and Stop. The audio itself was not listened to.

Controls still under 44 px (1366×768, after): Understand 5 of 30, Compare 18 of 48, Task switching 3 of 18, Explorer 53 of 58, Research 78 of 91. So the 44 px preference is **not** met everywhere.

This is not a claim of WCAG 2.2 AA conformance. No screen reader was used, and 200% zoom was approximated with a 683×384 viewport.

## 7. Performance

Frames drawn in 120 animation frames on this development machine:

| View | Drawn while still | Median / p95 frame interval |
| --- | --- | --- |
| Story (before removing pulse) | 120 | 8.3 / 8.4 ms |
| Story (after) | 0 | 8.4 / 16.5 ms |
| Story after three steps | 0 | 8.4 / 16.2 ms |
| Explorer | 0 | 8.4 / 16.4 ms |
| Compare | 0 | 8.4 / 16.4 ms |
| Experiment activity | 0 | 8.3 / 8.9 ms |

No low-end or physical mobile device was measured.

## 8. Remaining limitations

- The plain wording simplifies what brain areas do and has not been reviewed by a domain expert.
- Explorer, Research and Journal were not rewritten; Science mode does not apply to them.
- At 1366×768 the Compare play controls sit just below the fold.
- At 200% zoom the brain picture is very small.
- The memory system view says no research in the app links these routines to memory change.
- No AWS Amplify configuration exists yet.

## 9. Modified files

New: `components/{understand,read-aloud,time-planner,try-demo}.tsx`, `lib/{plain,systems}.ts`.
Changed: `app/globals.css`, `components/{brain-stage,compare-view,cumulative-chart,experience,experiment-panel,experiment-results,experiment-tasks,scenario-lab,scenario-parts,tracks}.tsx`, `engine/{BrainEngine,network}.ts`, `lib/{compare,routine,scenarios,store}.ts`, `lib/lib.test.ts`.

---

# Refinement round for the hackathon submission

Date: 23 December 2026. The previous round's report follows below.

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

Date: 23 December 2026.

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
