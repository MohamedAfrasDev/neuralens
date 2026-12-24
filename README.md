# NeuraLens

A scroll story that turns into an interactive neuroscience lab, with one 3D brain throughout. Educational only,
not for clinical use.

- **Explorer**: 102 regions, lobes and structures, search, ghosting, isolation, cross-sections with MRI.
- **Scenarios**: doomscrolling, deep focus, task switching and sleep loss, as explanatory stages.
- **Lifestyle**: 38 lessons on moving, eating, drinking, sleeping, stress, learning, people and phones; a playable
  24-hour day, a comparison of two days, a personal plan and private records. See [docs/LIFESTYLE-LAB.md](docs/LIFESTYLE-LAB.md).
- **Experiments**: reaction time, Stroop, spatial memory and task switching. Scores stay in the browser.
- **Research**: references (DOIs checked against Crossref) and limitations.
- **Learning paths**: six optional routes through the same places, starting from a question. Nothing is locked.
- **Without 3D**: ready-made pictures and words stand in for the model.

What changed in the latest pass, how it was checked and what is still open: [docs/REFINEMENT-REPORT.md](docs/REFINEMENT-REPORT.md).

```powershell
npm install
npm run dev
```

```powershell
npm test
npm run build
npm run test:e2e   # needs the build; uses the installed Google Chrome
```

- `engine/`: framework-agnostic Three.js renderer and view rules (no React dependency).
- `components/experience.tsx`: scroll story (GSAP ScrollTrigger) and page layers.
- `components/brain-stage.tsx`: the single canvas and camera. Browser-only.
- `components/`: one file per lab module.
- `lib/`: shared Zustand store, anatomy grouping, scenario and reference content, experiment scoring.
  `lib/connections.ts` links functions, stories, lessons and experiments; `lib/lifestyle/pathways.ts` is the one
  definition behind each nutrient's words and diagrams.
- `public/assets/`, `public/draco/`: model, cross-section data and local Draco decoder.

`public/assets/isolation/` holds one closed volume per region, loaded only when it is isolated. To refresh the
model from the prototype:

```powershell
npm run sync:model
```

The engine and assets come from the `brain_standalone` prototype; its asset build tools and QA reports stay there.

## Licence

Geometry derives from [Brain for Blender](https://brainder.org/brain-for-blender/) by A. Winkler,
CC BY-SA 3.0 (`public/assets/LICENSE.txt`). Modified or redistributed versions keep the same licence.
