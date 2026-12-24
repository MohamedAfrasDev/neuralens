# Scientific evidence

The Lifestyle Lab has 80 claims from 79 sources. Every claim was checked by an AI assistant (Claude Code), 76 on
2026-12-23 and four about digestion and absorption on 2026-12-24. **No domain expert has reviewed any of them.**

| How much of the source was read | Claims |
|---|---|
| Abstract | 56 |
| The guidance page | 23 |
| Title and record only (`fitz`) | 1 |

No full paper is claimed to have been read. The app shows this basis beside each claim.

| Kind of evidence | Claims |
|---|---|
| Experimental finding | 29 |
| Physiological knowledge | 23 |
| Public health guidance | 19 |
| Association | 4 |
| Anatomy | 3 |
| Concept, mechanism | 1 each |

## A claim holds

Id, plain text, scientific text, kind of evidence, source, topics, and a review (basis, date, status). The source
holds design, people, what was done, outcomes, findings, limits, and when it was measured. There is no confidence
percentage.

## Rules followed

- Findings in older adults or adults are labelled as such and not applied to children.
- An association is never worded as a cause.
- Research milestones show only the time that was measured. Nothing is drawn between them.
- If the source did not state something, the entry says so. The abstract of Erickson 2011 does not give the length
  of its programme, for example.
- A statement that could not be supported was reworded or left out.

## Checking the sources again

```powershell
node tools/check-sources.mjs
```

It checks each DOI against Crossref by title, and that each guidance page answers. Last run, 2026-12-24: 82 DOIs and
22 pages (whole app), 0 problems. It cannot tell whether a claim describes its source correctly.

## What a reviewer should look at first

The wording for beginners, which simplifies on purpose; claims resting on an abstract; and the choice of brain areas
for each activity in `systems.ts` and `topics.ts`, which is a teaching choice.
