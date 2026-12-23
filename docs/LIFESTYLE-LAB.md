# Lifestyle Lab

Address: `#/lifestyle`. It works without an account. It was not reviewed by a scientist, clinician or teacher, and
it has not been tested with children.

| Page | Address | What it does |
|---|---|---|
| Home | `#/lifestyle` | Eight categories; pointing at one previews it on the brain |
| Lesson | `#/lifestyle/<category>/<lesson>` | One of 38 lessons |
| A day in your brain | `#/lifestyle/day` | Plays 24 hours on the brain; three examples and a custom day |
| Compare | `#/lifestyle/compare` | Two whole days on one clock, totals up to 30 days |
| Plan | `#/lifestyle/plan` | A plan the person chooses and changes |
| Records | `#/lifestyle/progress` | What was entered, planned or measured |

Lessons: Move 7, Eat 3, Drink 3, Sleep 4, Relax 7, Learn 6, Connect 4, Focus 4.

Every lesson has the same order: headline, one plain explanation, something to do, the areas marked on the brain,
*Why does this happen?*, *Explore the biology*, *View the research*, things to try, and limits. Limits show in both
modes. Science mode adds the technical text.

## Where things are

| File | Holds |
|---|---|
| `lib/lifestyle/topics.ts` | Categories, lessons, links to experiments |
| `systems.ts`, `visual.ts` | Brain areas in plain words, and how a lesson becomes a view |
| `evidence.ts` | Sources and claims |
| `foods.ts`, `sleep.ts`, `stories.ts`, `strategies.ts` | Content for the activities |
| `day.ts`, `plan.ts`, `records.ts`, `store.ts` | The logic, with no React in it |
| `components/lifestyle/` | The screens |

Reused from the existing app: the canvas and engine, story graph, scene cards, claim notes, comparison brains,
cumulative chart, time planner, journal and read-aloud. Added: `lucide-react` for icons (ISC licence).

## Decisions worth knowing

- Reading, task switching, scrolling and deep focus link to the existing stories and experiments and are not rebuilt.
- Age guidance is only shown where an official source gives it by age. The app never asks for or saves an age.
- "Shared attention" and "relationships" are covered inside the Connect stories, not as separate lessons.
- "Imported" is shown as a data source that does not exist yet. Nothing can be imported.
