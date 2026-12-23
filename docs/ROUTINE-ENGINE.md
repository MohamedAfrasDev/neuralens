# Routine engine

`lib/lifestyle/day.ts`. Pure functions, no React.

- A day is 1,440 minutes. Activities start and end on 15-minute steps.
- There are 12 kinds of activity. Some pairs may share a time, such as a meal and social time; others may not.
- A move or resize that does not fit goes to the closest place that does, and the screen says so. An invalid day cannot
  be made in the editor, and a saved one that is invalid is dropped on loading.
- **Unallocated** time is 24 hours minus time covered by at least one activity. Shared time is covered once.
- Sleep past midnight is two blocks, one at each end of the day.

## Examples and the custom day

Student day, Workday and Rest day are invented. Changing one makes a copy called Custom day; the example stays as
it was.

## Comparing

- Both days use one clock and the existing two-brain view.
- Limiting scrolling in B frees time, which stays unallocated until the person gives it a purpose.
- Totals are minutes per day times days. On the start day every total is zero.
- Two research milestones appear at the day they were measured (7 and 14) and state who was studied.
- No score, prediction or judgement is calculated.

Known limit: the day-by-day chart shows the routines before freed time is given a purpose. The table includes it.
