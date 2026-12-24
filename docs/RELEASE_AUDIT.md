# Release audit, December 2026

Branch `lifestyle-lab`. Dates 2026-12-23 and 24.

**Status words used here:** *tested* (run and passed), *not fully tested*, *checked against source*,
*needs expert review*, *not implemented*, *known limitation*.

## Initial audit

Before any change: 139 unit tests, type check, lint and build all passed. In the browser:

| Confirmed issue | Fix | Status |
|---|---|---|
| Without WebGL the centre of the app was empty and a raw renderer error was shown | Illustrated and words-only versions | tested |
| See-through surfaces looked hollow and muddy | Surface by default; see-through only for hidden parts; Surface, Inside, Cut | tested, see limitations |
| Lines between areas made the brain see-through, so highlighted patches showed their hollow backs | Lines no longer open the surface | tested by eye |
| Outer-brain slider turned the brain navy between about 60% and 90% | Faded colour now blends back to ivory | tested by eye |
| In see-through views, marked areas looked like torn, loose sheets | Outer areas are tinted glass on the whole shell; inside areas use their closed shapes | tested by eye |
| Nutrient roads were one generic sequence in a narrow panel | A road per nutrient, different lengths, in the central workspace | tested |
| Sport step said "You follow the game" for any exercise | Wording covers any sport | tested |
| Comparison did not state its result; redistributed time changed the table but not chart or timelines | Computed headline; one schedule for all; Original and Edited | tested |
| A sleep study appeared in a scrolling comparison | Studies shown only for the measure selected | tested by eye |
| Reaction task could not be answered with Enter or a screen reader | Keyboard activation added | tested |
| Three claims said more than their source | Reworded or relabelled | checked against source |

## Also changed

A warmer, brighter colour theme for the app and brain, and a much larger spatial recall grid.

Lesson chapters (During, After, Over time, Try it) for lessons with timed research results. "A day in your brain" is
the recommended start, with a small drawing per activity and the day as a list. Records ask what to record. A chosen
activity links straight to the plan.

## Regression results

| Check | Result |
|---|---|
| Unit tests | 152 passed |
| Type check, lint, production build | Passed |
| Browser tests on the deployed preview (Chrome, desktop) | See `evidence/2026-12-24-preview-e2e.txt` |

Browser tests cover: context loss and recovery, no WebGL, words only, all five experiments, records (save, export,
turn off, delete), plan, meal and nutrient road, comparison, and an automated accessibility scan.

## Accessibility

axe-core, WCAG 2.0 to 2.2 A and AA, 16 routes at 1440×900 and 390×844, reduced motion: no violations, apart from one
accepted case. Short activities make timeline blocks narrower than 24 px; the slider, step buttons and list do the
same job. Also looked at: 1920×1080, 1366×768, 768×1024 and 720×450 (like 200% zoom), with no sideways scrolling.

*Not tested:* screen readers, Safari, Firefox, real phones, browser text-only zoom.

## Performance

Local production build, headless Chrome, Intel Arc 140T. Single runs.

| Measure | Before | After |
|---|---|---|
| JavaScript transferred (decoded), with WebGL | 1,923,868 B | 1,934,702 B |
| All build chunks | 2,498,743 B | 2,537,758 B |
| Ten-route tour, total resources, with WebGL | 24,580,005 B | 6,134,155 B (cut sections no longer load on that route) |
| Same, without WebGL | 2,113,140 B | 2,264,514 B |
| JS heap after 1 to 11 rounds of six screens | not measured | 63 to 64 MB, flat |

Phone-size heap readings varied from 143 to 249 MB between runs (170 MB before, one run), so no claim is made.
Frame rate was not measured in this round.

## Fallback assets

See [VISUALIZATION-ARCHITECTURE.md](VISUALIZATION-ARCHITECTURE.md). 18 pictures, 1.8 MB, rendered from the same model.

## Science

[CLAIM_REGISTER.md](CLAIM_REGISTER.md): 96 claims. Compared with abstracts or guidance pages, not full texts.
`sleep-emotion` and `digital-batch` rest on titles only. **All of it needs expert review.**

## AWS

AWS CLI 2.44.7; `aws-amplify` skill installed (`aws agent-toolkit list-installed-skills`) and loaded in Claude Code
for this round. App `neuralens`, ap-south-1. Commands run: `app list`, `app get`, `env list`, `deploy` to preview and production.
No new migration or backend change. Log: `evidence/2026-12-24-deploy-preview.txt`. Database use this month
was 0.45 BCU-hours of 100 when read; no bill has been seen. Costs: [COST-ESTIMATION.md](COST-ESTIMATION.md).
Production and rollback: [DEPLOYMENT.md](DEPLOYMENT.md). **Deployed to production on 2026-12-24 with the owner's approval** (7t7kci7pid); all 15 browser tests passed there.

## Known limitations

- The cerebellum has pits and the underside has gaps. They are in the source model; no geometry was invented.
- Inside areas (insula, cingulate) keep the model's uneven edges. Where one has no closed shape it stays an open sheet.
- The illustrated version has fixed views: no rotation, zoom, moving cut or relation lines.
- At 200% zoom on a small window the brain becomes very small; the lesson text stays usable.
- Local-only data: anyone using the same browser can see it.

## Not implemented

- Food photographs or illustrations (icons only).
- Larger timeline segments when selected.
- Sleep and nutrition lessons keep their own order rather than the four chapters.

## Hackathon readiness

| Item | State |
|---|---|
| Public URL, no sign-in | Yes (preview and production) |
| Deployed on Amplify with the skill used | Yes; which plan the account is on was not checked in the console |
| GitHub repository with README | Repository exists; this work is not committed or pushed |
| Demo video under 3 minutes | Not made |
| Article, 500 words or more | Not written |
| Category tag | Not chosen |
| Eligibility | **Not confirmed** |

The [competition page](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas),
read on 2026-12-23, asks for "An app that has not been published before", and NeuraLens already has a public
production URL. The full rules could not be opened, so the country exclusions are unknown. Ask the organisers.
Deadline: 2027-01-15, 11:59 PM PST.

## Demo path

Home → A day in your brain → open an activity → its lesson (During, After) → Compare two days → Try experiments →
Choose for a plan. Example days are labelled as invented.

## Screenshots

`screenshots/release-before-*.jpg` and `release-after-*.jpg`.

## Modified files

`git status` on the branch lists them. The main ones: `components/brain-stage.tsx`, `static-brain.tsx`,
`components/lifestyle/*`, `engine/BrainEngine.ts`, `engine/state.ts`, `lib/visual-support.ts`, `lib/static-views.ts`,
`lib/lifestyle/pathways.ts`, `lib/lifestyle/day.ts`, `lib/claims.ts`, `tools/render-fallback.mjs`, `tests/e2e/`.
