# Test report: Lifestyle Lab

2026-12-23. Windows 11, Node 22.23.5, Chrome (headless, real GPU).

| Check | Result |
|---|---|
| Unit tests | 139 of 139 (96 before this work) |
| Type check, lint, production build | Pass |
| Sources (`tools/check-sources.mjs`) | 81 DOIs, 20 pages, 0 problems |
| Browser journeys, local build | 72 checks pass |
| Browser journeys, preview site | Pass; two failed when three browser runs shared the machine, and passed when run again alone |
| Browser journeys, production site | 72 checks pass |
| Page or console errors | None |

## Browser journeys

Whole day: play, pause, scrub, jump, arrow keys, end of day, edit, blocked moves, removing, refresh, empty day.
Plan: build, refuse 200 days, mark, reflect, own activity, extend, delete. Records: refuse bad values, gaps, export,
edit, saving off and on, reset. Compare: totals, day zero, milestones, refresh. Activities: recall, pattern practice,
breathing, exam story, meal, food search, sleep stages. Links: unknown addresses, refresh, and every older section.
Reaction experiment: two complete runs, saving, the earlier-run note, and the link to the sleep lesson.

These scripts were run from a temporary folder and are not in the repository. The unit tests are.

## Screen sizes

1920×1080, 1440×900, 1366×768, 768×1024 and 390×844, for the main pages. Checked by script for overlap, clipping and
sideways scrolling; screenshots were looked at for most, not all, of them. Screenshots are in
[`screenshots/`](screenshots/): `lifestyle-before-*` were taken before any change, `lifestyle-after-*` after.

## Found and fixed

- Two failing tests: sources without a DOI, and an unstable order for equal activities.
- Day panels overlapped the timeline at 1366×768.
- The Explorer's menu and toolbar overlapped at 1280–1300 px.
- The first preview deployment failed; see [AWS-AMPLIFY-INTEGRATION.md](AWS-AMPLIFY-INTEGRATION.md).
- One engine test could pass its 5-second limit on a busy computer; it now has 20.

## Not tested

Safari, Firefox, real phones, screen readers, children, long use, other experiments run to the end, and speech output
by ear. Signing in was not tested again.
