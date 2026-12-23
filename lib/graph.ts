/** Moving through a scenario graph. A path is the list of node ids visited, starting at the start. */
import { TASK_LABEL, type Node, type Scenario, type Task } from './scenarios';

export function nodeById(scenario: Scenario, id: string): Node {
  const found = scenario.nodes.find((n) => n.id === id);
  if (!found) throw new Error(`${scenario.id}: unknown node ${id}`);
  return found;
}

/** The stored path if every step in it is a real transition, otherwise the start. */
export function validPath(scenario: Scenario, path: readonly string[] | undefined): string[] {
  if (!path?.length || path[0] !== scenario.start) return [scenario.start];
  const out = [path[0]];
  for (const id of path.slice(1)) {
    if (!nodeById(scenario, out[out.length - 1]).choices.some((c) => c.to === id)) break;
    out.push(id);
  }
  return out;
}

export const current = (scenario: Scenario, path: readonly string[]): Node => nodeById(scenario, path[path.length - 1]);

export function choose(scenario: Scenario, path: readonly string[], choice: number): string[] {
  const next = current(scenario, path).choices[choice];
  return next ? [...path, next.to] : [...path];
}

export const rewind = (path: readonly string[], to: number): string[] => path.slice(0, Math.max(1, to + 1));

export const pathMinutes = (scenario: Scenario, path: readonly string[]) =>
  path.reduce((sum, id) => sum + nodeById(scenario, id).minutes, 0);

/** The node in progress at `minute`; after the end, the last one. */
export function nodeAt(scenario: Scenario, path: readonly string[], minute: number): { node: Node; index: number; over: boolean } {
  let start = 0;
  for (let index = 0; index < path.length; index++) {
    const node = nodeById(scenario, path[index]);
    if (minute < start + node.minutes) return { node, index, over: false };
    start += node.minutes;
  }
  return { node: nodeById(scenario, path[path.length - 1]), index: path.length - 1, over: true };
}

/** Time per task and changes of task, up to `minute` (or the whole path). */
export function tally(scenario: Scenario, path: readonly string[], minute = Infinity) {
  const time: Partial<Record<Task, number>> = {};
  let elapsed = 0;
  let switches = 0;
  let previous: Task | null = null;
  for (const id of path) {
    const node = nodeById(scenario, id);
    if (elapsed >= minute) break;
    if (previous && previous !== node.task) switches++;
    previous = node.task;
    time[node.task] = (time[node.task] ?? 0) + Math.min(node.minutes, minute - elapsed);
    elapsed += node.minutes;
  }
  return { time, switches };
}

/** Each moment of a path with where it starts and ends on the session clock. */
export function segments(scenario: Scenario, path: readonly string[]) {
  let start = 0;
  return path.map((id) => {
    const node = nodeById(scenario, id);
    const from = start;
    start += node.minutes;
    return { node, start: from, end: start };
  });
}

export interface Measure {
  label: string;
  unit: 'min' | 'count';
  a: number;
  b: number;
}

/** What differs between two paths up to `minute`, in illustrative minutes and counts. */
export function measures(scenario: Scenario, paths: { a: readonly string[]; b: readonly string[] }, minute: number): Measure[] {
  // The task the person set out to do is the one the scenario opens with.
  const own = nodeById(scenario, scenario.start).task;
  const of = (path: readonly string[]) => {
    const { time, switches } = tally(scenario, path, minute);
    let longest = 0;
    let run = 0;
    for (const s of segments(scenario, path)) {
      const spent = Math.max(0, Math.min(s.end, minute) - s.start);
      run = s.node.task === own ? run + spent : spent ? 0 : run;
      longest = Math.max(longest, run);
    }
    return { time, switches, longest };
  };
  const a = of(paths.a);
  const b = of(paths.b);
  const rows: Measure[] = [
    { label: `Time ${TASK_LABEL[own].toLowerCase()}`, unit: 'min', a: a.time[own] ?? 0, b: b.time[own] ?? 0 },
    { label: 'Longest uninterrupted stretch', unit: 'min', a: a.longest, b: b.longest },
  ];
  for (const [task, label] of [['phone', 'Time on the phone'], ['message', 'Time on messages'], ['break', 'Time on breaks']] as const) {
    if (task !== own && (a.time[task] || b.time[task])) rows.push({ label, unit: 'min', a: a.time[task] ?? 0, b: b.time[task] ?? 0 });
  }
  rows.push({ label: 'Changes of task', unit: 'count', a: a.switches, b: b.switches });
  return rows;
}

/** The largest difference in minutes leads; task changes only when the time is the same. */
export function headline(rows: readonly Measure[]): string {
  const widest = [...rows].filter((r) => r.a !== r.b).sort((x, y) => Number(x.unit === 'count') - Number(y.unit === 'count') || Math.abs(y.a - y.b) - Math.abs(x.a - x.b))[0];
  if (!widest) return 'No difference between the two paths yet';
  const gap = Math.abs(widest.a - widest.b);
  const amount = widest.unit === 'min' ? `${gap} min` : String(gap);
  return `${widest.label}: ${amount} more in ${widest.a > widest.b ? 'A' : 'B'}`;
}
