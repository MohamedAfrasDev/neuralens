# Refinement report, 2026-12-24

Work on branch `lifestyle-lab`. Nothing in this report has been deployed.

## Fixed problems

### 1. Fibre was shown being digested
- **Problem:** the fibre road's "Eating" and "Not broken down" steps drew enzymes cutting a large molecule. Every
  nutrient's "Eating" step had the same drawing.
- **Root cause:** one helper gave every "Eating" step the digestion drawing, and fibre reused it.
- **Change:** each step now holds its own words, place, picture, claims and limit, and the diagram is drawn from
  that record (`lib/lifestyle/pathways.ts`, `components/lifestyle/pathway-scene.tsx`). Fats now leave through
  lymph; vitamins and minerals have their own steps.
- **Checked:** content-integrity tests in `lifestyle.test.ts`; fibre and fat steps viewed in Chrome.
- **Limit:** diagrams are conceptual, not to scale. No specialist has reviewed them.

### 2. Controls that did nothing without 3D
- **Problem:** "Drag to rotate", opacity and joining-line controls appeared over still pictures.
- **Root cause:** the text and controls did not look at which visual was in use.
- **Change:** they depend on it now. A "Turn to show more" button picks the picture showing most marked parts, and
  both sides of a comparison use the same view.
- **Checked:** `visual-support.test.ts`, the no-WebGL browser tests, screenshots.
- **Limit:** three buried parcels (left and right transverse temporal, right banks of the superior temporal
  sulcus) show in no ready-made picture. The page says so.

### 3. Wording that suggested measurement
"Lit up on the brain" and "Would be lit" became "Brain areas involved" and "Areas in this moment".

### 4. Mapping gaps
- The ventral diencephalon could not be reached by browsing. It now sits under subcortical structures.
- Parcels that only roughly match a function are labelled "Approximate on this model".

### 5. Modules that did not lead to each other
- `lib/connections.ts` links each of the seven functions to stories, experiments and lessons, and defines six
  optional learning paths. `#/explorer/<function>` opens a function directly.
- The landing page has a fourth destination (Lifestyle) and "Start from a question"; experiment results link to
  the plan.
- Path progress stays in this browser, can be forgotten, and is erased when saving is switched off.
- **Checked:** `connections.test.ts` follows every address; a path was walked in Chrome.

### 6. Pictures
29 foods and each kind of activity have original drawings, shown on phones too.

### 7. Layout and navigation
- Menu order is Lifestyle, Understand habits, Try experiments, Explore the brain, The science, My journal.
- The explorer shows the full names. Its menu sits beside the logo so the toolbar no longer covers "My journal";
  below 1360 px it folds into one button.
- At 360 px the explorer toolbar cut off "View". Fixed.
- On a phone held sideways the brain was squeezed out. It now takes the left half and the panels the right.

### 8. Response headers
`next.config.ts` sets `nosniff`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. Seen on a local
production server, not yet on Amplify.

## Test results

| Check | Result |
|---|---|
| `npm test` | 264 of 264 passed (152 before this work) |
| `npx tsc --noEmit`, `npx eslint .` | clean at the last run |
| `npm run build` | succeeded |
| `npm run test:e2e` (Chrome, with and without WebGL) | 15 of 15 passed, including the automated axe checks |
| Sideways overflow and console errors, 7 pages at 9 sizes (360 to 1920 px, one landscape) | none, run before the last two layout fixes |
| `node tools/check-sources.mjs` | 82 DOIs and 22 pages, 0 problems |

The overflow sweep does not detect overlap or clipping. Only some of its screenshots were looked at.

## Anatomy and mapping

`mapping.test.ts` checks the 102 structure ids, that every function, group and system list names real structures,
that left and right names differ, that only the two "unknown" parcels cannot be browsed to, and that scenario and
experiment ids exist. This shows the data is consistent. It does not show the choice of areas is scientifically
right. Sections and isolation volumes were not changed or revalidated.

## Accessibility

The automated checks pass on the pages they visit. They do not open the learning-path dialog. **Not tested:**
screen readers, 200% text size, reduced motion for the new parts, keyboard use of the path dialog and reminder,
real touch devices, browsers other than Chrome. This is not a WCAG 2.2 AA audit.

## Performance

Files in `.next/static/chunks` total 2,581,782 B. [RELEASE_AUDIT.md](RELEASE_AUDIT.md) recorded 2,537,758 B for
"all build chunks" before; if it counted the same files, this pass added about 44 kB. Loading and frame times were
not measured.

## Scientific content

Four digestion and absorption claims and three sources were added, checked against abstracts or guidance pages
([CLAIM_REGISTER.md](CLAIM_REGISTER.md), [SCIENTIFIC-EVIDENCE.md](SCIENTIFIC-EVIDENCE.md)). Goodman 2010 was read
as an abstract only. Existing research milestones were not re-read. **No domain expert has reviewed anything.**

## AWS and the competition

See [AWS-AGENT-TOOLKIT-USAGE.md](AWS-AGENT-TOOLKIT-USAGE.md). The full rules text would not load; the requirements
read came from the competition's overview page. Still open: deploy, a demo video under three minutes, a category
tag, and asking the organizers what proof of the skill's use they accept.

## Known limits and what a specialist should review

- On a phone held sideways, the landing heading lies over the brain.
- Hidden-tab and interrupted experiment handling exists in the code but was not exercised this time.
- The journey from a habit through to a journal entry was not run as one continuous test.
- No Content-Security-Policy yet.
- For review: the areas chosen for each function and activity, the simplified wording, the digestion diagrams.
