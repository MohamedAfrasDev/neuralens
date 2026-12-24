# Visualisation

There is one WebGL canvas for the whole app. The Lifestyle Lab adds no scene, geometry or renderer.

## Three ways to show the brain (2026-12-23)

`lib/visual-support.ts` decides once per attempt, so an unsupported device is never asked twice.

| Mode | When | What is shown |
|---|---|---|
| `3d` | WebGL 2 starts | The model, as below |
| `static` | No WebGL 2, the model cannot start, the graphics context is lost, or `?visual=static` | Pictures rendered from the same model (`components/static-brain.tsx`) |
| `text` | The pictures cannot load either, or `?visual=text` | Words only; lessons, timeline, experiments, plans and records keep working |

A lost context returns to 3D when the browser restores it; after two losses the pictures stay.

**Fallback assets.** `npm run render:views` (against the dev server) writes 18 views to `public/assets/views/`, 1.8 MB
in all, loaded one at a time: the surface from six sides, six see-through views, two medial views and three sections.
Each has a region-id map, so the picture can mark exactly the model's regions and take clicks. A structure hidden
inside the brain is shown only on see-through, medial or section pictures, never painted onto the outer surface. The
model and its licence are those in `public/assets/CREDITS.md`. Not available in pictures: free rotation, zoom, moving
the cut, relation lines.

**Views in 3D.** Each lesson chooses Surface, Inside or Cut; the viewer toolbar overrides it. Ivory lighting keeps the
folds readable. The cerebellum mesh has visible holes, a limitation of the source model; no geometry was invented.

**Central workspaces.** Eat (foods, nutrient pathways, meal) uses the middle of the screen for plates and diagrams
instead of the brain. `lib/lifestyle/pathways.ts` holds each nutrient's stages; roads have different lengths and end in
brain cells, the body or the gut.

```
activity -> VisualizationDefinition (systems, view) -> brainFor() -> labBrain -> brain-stage -> engine
                                        claim ids  -> ClaimNote
                              viewer toolbar -> lifeLook (opacity, cut, colours, names)
```

- `systems.ts` maps 20 systems to region ids that exist in the model. A test fails on an unknown id.
- Deep systems make the surface see-through (15% opacity), so marked parts can be seen in place.
- `lifeLook` changes the picture only. Leaving a page clears the marks, the look and the evening light.
- Comparison draws the same model twice in one canvas.
- The canvas draws on demand and pauses while an experiment runs.
- **Turn** rotates the brain without dragging.

## The whole-day player

One GSAP timeline moves the clock at 80 seconds a day (half, normal or double speed). The clock decides the activity,
the moment within it, the marked areas, the camera and the light. With reduced motion it shows one still picture
after another. Its order and speed are for telling the story, and the screen says so.

## Drawings

Synapse, vessel, blood-brain barrier, membrane, movement loop, stress network and practice cycle are SVG drawings in
`micro-scene.tsx`. Each is captioned as a conceptual diagram or molecular illustration, not to scale and not part of
the 3D brain. The brain-wave lines are generated and labelled "Schematic example — not a recording."

## Not shown

Blood flow, activity, hormone levels or change over time on the model. The suprachiasmatic nucleus and other parts
smaller than the model's regions are described in words.

## Measured, 2026-12-23

Local production build, headless Chrome, 1440×900, Intel Arc 140T, one run each.

| Page | Canvas ready, before → after | Scripts | Total download |
|---|---|---|---|
| Explorer | 907 → 737 ms | 512 → 545 KB | 4,307 → 4,342 KB |
| Doomscrolling story | 399 → 369 ms | 512 → 545 KB | 19,468 → 19,503 KB |
| Journal | 394 → 411 ms | 512 → 545 KB | 4,307 → 4,342 KB |
| Lifestyle home | new, 540 ms | 603 KB | 4,400 KB |
| Whole day | new, 533 ms | 603 KB | 5,255 KB |

All drew 121 frames in one second while turning. Single runs vary, so the time differences are not improvements.
The extra 33 KB is lesson and source text used by the address and evidence library; the screens load on demand.
