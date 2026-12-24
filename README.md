# NeuraLens

**Understand the brain behind your behavior.** An interactive neuroscience lesson in the browser, with one 3D brain
throughout. Educational only: not for diagnosis or any clinical use.

Live on AWS Amplify: https://neuralens-ys3ra4.amplify.app

## The problem

Questions such as "why is it so hard to stop scrolling?" are usually answered either by a textbook diagram or by
confident claims that go further than the research. NeuraLens starts from the everyday question, shows where in the
brain researchers have looked, lets you try a small task yourself, and says what is not known.

## Guided journeys

Seven optional routes, each starting from a question and moving through Understand, Experience, Experiment, Apply
and Reflect where the content exists: distraction, scrolling, memory, sleep, movement, food, and a tour of the
anatomy. Nothing is locked, and progress records where you are, not what you have mastered.

## What is inside

- **Explorer**: 102 regions, lobes and structures, search, ghosting, isolation, cross-sections with MRI.
- **Scenarios**: doomscrolling, deep focus, task switching and sleep loss, with choices that change the path.
- **Lifestyle**: 38 lessons on moving, eating, drinking, sleeping, stress, learning, people and phones; a playable
  24-hour day, a comparison of two days, a personal plan and private records. See [docs/LIFESTYLE-LAB.md](docs/LIFESTYLE-LAB.md).
- **Experiments**: reaction time, Stroop, spatial memory and task switching.
- **Research**: references and limitations.
- **Without 3D**: ready-made pictures and words stand in for the model (`?visual=static` or `?visual=text`).

## Run it

Node.js 22.12 or later.

```powershell
npm install
```

```powershell
npm run dev
```

Accounts are optional and appear only with a backend (see Deployment). Everything else works without one.

```powershell
npm test
```

```powershell
npm run build
```

```powershell
npm run test:e2e
```

The browser tests need the build and an installed Google Chrome.

## Architecture

Next.js (App Router, one page with hash addresses), React, Three.js, GSAP ScrollTrigger, Zustand.

- `engine/`: framework-agnostic Three.js renderer and view rules (no React dependency).
- `components/experience.tsx`: scroll story and page layers.
- `components/brain-stage.tsx`: the single canvas and camera. A view the person turns by hand is kept until they
  move to another lesson or ask for a preset or reset (`lib/camera.ts`).
- `components/`: one file per lab module.
- `lib/`: shared store, anatomy grouping, scenario and reference content, experiment scoring.
  `lib/connections.ts` holds the journeys and links between modules.
- `public/assets/`, `public/draco/`: model, cross-section data and local Draco decoder.

`public/assets/isolation/` holds one closed volume per region, loaded only when it is isolated. To refresh the model
from the prototype (the engine and assets come from `brain_standalone`; its build tools and QA reports stay there):

```powershell
npm run sync:model
```

See [docs/VISUALIZATION-ARCHITECTURE.md](docs/VISUALIZATION-ARCHITECTURE.md).

## Deployment

AWS Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3`), region `ap-south-1`. Details, rollback and the production
approval rule are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). How the AWS Agent Toolkit was used, and when, is in
[docs/AWS-AGENT-TOOLKIT-USAGE.md](docs/AWS-AGENT-TOOLKIT-USAGE.md). Costs: [docs/COST-ESTIMATION.md](docs/COST-ESTIMATION.md).

## Scientific method

Every claim the lessons make names one source, the kind of evidence, who was studied and what the study cannot show.
[docs/CLAIM_REGISTER.md](docs/CLAIM_REGISTER.md) is generated from the app and fails the tests if it drifts.
An AI assistant compared wording with abstracts and guidance pages; **no domain expert has reviewed it**.
Check DOIs and pages again with:

```powershell
node tools/check-sources.mjs
```

## Privacy

Journal entries, scores and journey progress stay in this browser. Clearing site data removes them, and they do not
follow you to another device. Signing in to the optional account sends saved comparisons and progress to the
project's own database. No analytics or advertising scripts are included.

## Limitations

- Highlighted regions show where research has focused. They are not measurements or predictions of activity.
- The anatomy is one person, averaged over 12 scans, and boundaries are automatic reconstructions.
- Browser experiments have uncontrolled timing and hardware, and few trials.
- Accessibility is checked by automated rules and keyboard tests, not yet by disabled users.

## Licence

Brain geometry derives from [Brain for Blender](https://brainder.org/brain-for-blender/) by A. Winkler,
CC BY-SA 3.0 (`public/assets/LICENSE.txt`). Modified or redistributed versions keep the same licence.
The application code is under the MIT licence ([LICENSE](LICENSE)). That licence does not cover the brain geometry and
the data derived from it in `public/assets/` (CC BY-SA 3.0, above), or the Draco decoder in `public/draco/`, which is
Google’s, under Apache 2.0.
