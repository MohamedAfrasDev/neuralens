# Release report, 2026-12-24

Implementation, QA, scientific and AWS status for the hackathon release. Written by Claude Code. **The work described
here is deployed to Amplify preview and production.**

## Before submitting

| Blocker | What is needed | Who |
|---|---|---|
| `neuralens.afras.dev` is served by Vercel, and the entry must be live on AWS Amplify | Submit `https://neuralens-ys3ra4.amplify.app`, or move the domain ([AWS-AGENT-TOOLKIT-USAGE.md](AWS-AGENT-TOOLKIT-USAGE.md)) | Owner |
| "An application that has not been previously published": NeuraLens is already public | Ask AWS whether this entry qualifies | Owner |
| Demo video (under 3 minutes, spoken mention of the competition, `#AWSAmplifyCompetition`), article on AWS Builder Center with the running cost, one category tag, a builder.aws.com profile | Not started or not verifiable from here (`COMPETITION_ARTICLE.md` is a draft in the repository) | Owner |
| Excluded countries and Amazon employment | Read the eligibility list in the rules | Owner |

Rules read 2026-12-24 from the
[competition page](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules)
(last updated December 9, 2026). Submissions close 2027-01-15, 11:59 PM PT.

The rules also require the Amplify skill to have been "used to build your app". It was used for hosting, the backend,
optional accounts and this check. The core application was built before any AWS work, and the toolkit record says so.

## Problems reproduced, causes and fixes

| Problem | Cause | Fix |
|---|---|---|
| In a lifestyle comparison, Turn changed its label and the brains stayed put; a later choice turned them | The illustrated renderer used a fixed pose, ignored view requests and picked a view from the marked areas | It now follows the requested pose for both brains; "Reset view" added |
| A view turned by hand was overridden by the next automatic framing | No record that the person had taken the camera | `lib/camera.ts`: the person's view holds until they change lesson, pick a preset or reset |
| The yellow word in the attention activity was unreadable | Yellow on a light background | Four colours with enough contrast |
| Attention and focus results made statements from very few trials | No minimum | Minimum counts, "about the same" for small differences, cautions shown |
| A hidden page could record a trial twice | No guard | Each trial is answered once |
| Equal routines were described as a difference; a capped value could be rounded past its cap | Comparison wording and rounding | Fixed |
| Guided paths were hard to find and lost their place with Back | A link low on the page; history was not pushed per step | Hero button, seven question-based journeys, a bar with stage, reason, previous, next and leave |
| The journey bar covered view presets and story playback on wide screens | Introduced and found during this pass | Those controls sit above the bar |
| Headline overlapped the brain on a 360 px phone | Introduced during this pass | Smaller type under 380 px |
| Opacity and section sliders had no accessible name | Their labels attached to the number beside them | Named directly |
| Journal entries could not be edited or removed one at a time | Missing | Edit and Delete per day, delete per result |
| "Nothing is sent anywhere" was untrue with an account | Wording | Says so unless you sign in |
| The Research page claimed amygdala responses rose after sleep loss | Only the paper's title could be checked | Limited to what the title states |

No new modules, accounts, analytics or AI features.

## Science

[CLAIM_REGISTER.md](CLAIM_REGISTER.md) now lists study design and where each of the 100 claims is used.
On 2026-12-24 `node tools/check-sources.mjs` checked 82 DOIs and 22 pages with 0 problems, and the abstracts of the
Scenario Lab sources that the index holds were read against their claims. No wording needed changing there.

Still resting on titles only: `sleep-emotion` (Yoo 2007) and `digital-batch` (Fitz 2019); the publisher refused
automated reading. The other Lifestyle claims rest on the earlier abstract and page comparison, not re-read today.

**Needs a domain expert:** every claim; the choice of brain areas per activity (`lib/lifestyle/systems.ts`,
`topics.ts`); the simplified wording for beginners; the nutrient pathway diagrams. Nothing here is clinically validated.

## QA

Final run on 2026-12-24, after the last change:

| Check | Result |
|---|---|
| Unit tests (`npm test`) | 271 of 271 passed (264 before this work) |
| Browser tests (`npm run test:e2e`) | 24 of 24 passed (15 before), including axe at desktop and phone size and the no-WebGL project |
| Type check, lint, production build | Passed |
| Horizontal overflow, console errors | None on 11 routes at 7 widths (taken before the last headline spacing change, rechecked at 360 px) |

The same 24 browser tests also passed against the live preview, deployment `8mref8opn5`
([evidence/2026-12-24-deploy-preview-release.txt](evidence/2026-12-24-deploy-preview-release.txt)). Account sign-up and sync were not retested.

They passed again against production, deployment `73iv0ow2u6`
([evidence/2026-12-24-deploy-production-release.txt](evidence/2026-12-24-deploy-production-release.txt)).

`tests/e2e/release.spec.ts` covers the guided journey with back, forward and refresh, the explorer, two stories with
comparison and experiment, a lifestyle visit, direct links, the journal and the no-WebGL comparison.

Coverage: installed Chrome on Windows 11 with a Direct3D GPU, and Chrome with WebGL
disabled. Screenshots at 360, 390, 768, 1024, 1280, 1440 and 1920 px are in [screenshots/release/](screenshots/release/).

**Not tested:** Firefox, Safari, real phones and touch rotation, screen readers, 200% zoom, WebGL context loss, and
users with disabilities. Automated checks are not a claim of WCAG conformance. Anatomical registration, left and
right, and section caps were not re-verified by eye in this pass; the existing mapping tests pass.

### Performance

Local production build, headless Chrome, decoded bytes, one run each; not a measure of a phone or a slow network.

| Page | Before | After |
|---|---|---|
| Most pages | 6.2–6.6 MB | 6.2–6.6 MB |
| Scenario comparison | 24.6 MB | 24.6 MB |
| Lifestyle comparison | 10.5 MB | 10.5 MB |
| JavaScript heap | about 60–67 MB, comparison 136–143 MB | about 50–75 MB, comparison up to 162 MB |

The scenario comparison is the heaviest page and was not optimised here.

## Known limitations

- Cerebellum surface pits; fixed views without 3D; three buried regions appear in no ready-made picture.
- No content security policy.
- Browser task timing depends on the device; few trials.
- Journal and progress stay in one browser and are lost if site data is cleared.

## Cost

Expected $0 a month on the Amplify Basic plan at demo traffic: [COST-ESTIMATION.md](COST-ESTIMATION.md). It is an
estimate, not a bill. Backend use this month was 1.08 of 100 BCU-hours when read.
