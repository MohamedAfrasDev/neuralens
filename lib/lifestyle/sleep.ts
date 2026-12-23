/** Sleep arithmetic and the example night. The night is invented to match published patterns. */
export type Stage = 'wake' | 'rem' | 'n1' | 'n2' | 'n3';

export const STAGES: Record<Stage, { name: string; plain: string; simple: string; science: string; level: number }> = {
  wake: { name: 'Awake', plain: 'Awake', simple: 'You are awake. Short wake-ups in the night are normal.', science: 'Arousal systems in the brainstem and hypothalamus keep the thalamus and cortex active.', level: 0 },
  rem: { name: 'REM sleep', plain: 'Dream-rich sleep', simple: 'Your eyes move quickly under your eyelids and your muscles are limp. Most dreaming happens here.', science: 'Rapid eye movement sleep. It takes up more of the later cycles.', level: 1 },
  n1: { name: 'NREM stage 1', plain: 'Drifting off', simple: 'You are moving from awake to asleep. It is easy to wake you.', science: 'The transition between wakefulness and sleep.', level: 2 },
  n2: { name: 'NREM stage 2', plain: 'Light sleep', simple: 'You are asleep, and less aware of what is around you.', science: 'Established sleep, between the transition stage and slow-wave sleep.', level: 3 },
  n3: { name: 'NREM stage 3', plain: 'Deep sleep', simple: 'This is the deepest sleep. It is hard to wake you.', science: 'Slow-wave sleep. There is more of it early in the night.', level: 4 },
};

/** Minutes in each stage of the example night, in order. */
const SCRIPT: [Stage, number][] = [
  ['wake', 10], ['n1', 5], ['n2', 20], ['n3', 45], ['n2', 10], ['rem', 8],
  ['n2', 25], ['n3', 40], ['n2', 10], ['rem', 15],
  ['n2', 40], ['n3', 18], ['n2', 12], ['rem', 22], ['wake', 3],
  ['n2', 48], ['n3', 5], ['rem', 32],
  ['n1', 4], ['n2', 42], ['rem', 40], ['n1', 6], ['wake', 10],
];

let at = 0;
export const NIGHT = SCRIPT.map(([stage, minutes]) => {
  const start = at;
  at += minutes;
  return { stage, start, end: at };
});
export const NIGHT_LENGTH = at;
export const stageAt = (minute: number): Stage => (NIGHT.find((s) => minute < s.end) ?? NIGHT[NIGHT.length - 1]).stage;

/** A made-up trace that looks different for each stage. It is a drawing, not data from anyone. */
export function schematicWave(stage: Stage, width = 300, height = 50): string {
  const shape: Record<Stage, [number, number][]> = {
    wake: [[2.1, 0.13], [5.3, 0.1], [9.7, 0.07]],
    rem: [[1.9, 0.12], [4.7, 0.1], [8.3, 0.06]],
    n1: [[1.1, 0.16], [2.7, 0.12], [6.1, 0.05]],
    n2: [[0.7, 0.2], [2.1, 0.12], [7.1, 0.06]],
    n3: [[0.28, 0.62], [0.5, 0.2], [1.9, 0.05]],
  };
  const points: string[] = [];
  for (let x = 0; x <= width; x += 1.5) {
    let y = shape[stage].reduce((sum, [f, a], i) => sum + a * Math.sin(x * f * 0.16 + i * 1.7), 0);
    // A short burst marks stage 2.
    if (stage === 'n2') y += 0.45 * Math.exp(-(((x - width * 0.55) / 18) ** 2)) * Math.sin(x * 1.3);
    points.push(`${x === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(height / 2 - y * height * 0.75).toFixed(1)}`);
  }
  return points.join(' ');
}

export const clockText = (minute: number) => {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** Null for anything that is not a real clock time. */
export function parseClock(text: string | undefined): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Minutes from bed to waking, across midnight. Time set aside for sleep, not time asleep. */
export const opportunity = (bed: number, wake: number) => (((wake - bed) % 1440) + 1440) % 1440;

/** How far apart two clock times are, the short way round. */
export const clockGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 1440;
  return Math.min(d, 1440 - d);
};

export interface SleepRoutine {
  bed: number;
  wake: number;
  /** On days off. */
  freeBed: number;
  freeWake: number;
}

export function describeSleep(r: SleepRoutine) {
  const usual = opportunity(r.bed, r.wake);
  const free = opportunity(r.freeBed, r.freeWake);
  return { usual, free, week: usual * 5 + free * 2, bedShift: clockGap(r.bed, r.freeBed), wakeShift: clockGap(r.wake, r.freeWake) };
}

/** Public health suggestions by age, for time asleep. */
export const SLEEP_BY_AGE: [string, string][] = [
  ['6 to 12', '9 to 12 hours'], ['13 to 17', '8 to 10 hours'], ['18 to 60', '7 hours or more'], ['61 to 64', '7 to 9 hours'], ['65 and over', '7 to 8 hours'],
];

export interface ClockPart { from: number; to: number; name: string; simple: string; science: string; claim: string }
export const CLOCK_PARTS: ClockPart[] = [
  { from: 300, to: 600, name: 'Morning', simple: 'Light reaches your eyes and tells the clock that day has started.', science: 'Light-sensitive cells in the retina signal the suprachiasmatic nucleus.', claim: 'sleep-clock-light' },
  { from: 600, to: 1020, name: 'Day', simple: 'You are awake, and the need for sleep slowly builds.', science: 'Homeostatic sleep pressure rises with time awake, while the circadian process supports wakefulness.', claim: 'sleep-pressure' },
  { from: 1020, to: 1320, name: 'Evening', simple: 'As it gets dark, your body starts to get ready for sleep. Bright light can delay this.', science: 'The body releases more melatonin in the evening. Consensus advice is to dim light before bed.', claim: 'sleep-light-advice' },
  { from: 1320, to: 1740, name: 'Night', simple: 'The need for sleep and the clock now agree. It is time to sleep.', science: 'Hypothalamic sleep-promoting neurons inhibit the arousal systems.', claim: 'sleep-switch' },
];
export const clockPart = (minute: number) => {
  const m = ((minute % 1440) + 1440) % 1440;
  return CLOCK_PARTS.find((p) => (m >= p.from && m < p.to) || (m + 1440 >= p.from && m + 1440 < p.to))!;
};
