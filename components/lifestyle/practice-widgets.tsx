'use client';

/** Things to do: breathing, breaks, recall, spacing, practice and quiet sessions. Results stay on screen unless saved. */
import { useEffect, useRef, useState } from 'react';
import { today, useJournal, type DayEntry } from '@/lib/journal';
import { useLife } from '@/lib/lifestyle/store';
import { addItem, cleanText, fromDay, MAX_ITEMS, toDay } from '@/lib/lifestyle/plan';
import { Icon } from '../icons';
import { ClaimNote } from '../scenario-parts';
import { LifeIcon } from './life-icon';
import { field, goTo, primary, Row } from './parts';

const box = 'border border-anatomy/20 p-3';
const lead = 'text-[14.5px] leading-relaxed';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const minutes = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Adds to today's private record, only when pressed. */
export function AddToToday({ change, label }: { change: (day: DayEntry | undefined) => Partial<DayEntry>; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button className="chip w-full" disabled={done} onClick={() => {
      const { days, saveDay } = useJournal.getState();
      const date = today();
      saveDay({ date, ...change(days.find((d) => d.date === date)) });
      setDone(true);
    }}>
      {done ? 'Added to today’s record' : label}
    </button>
  );
}

const PACE = { in: 4, out: 5 };
export function Breathing() {
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [length, setLength] = useState(2);
  const [clock, setClock] = useState(0);
  const cycle = PACE.in + PACE.out;
  const t = clock % cycle;
  const inward = t < PACE.in;
  const over = clock >= length * 60;
  useEffect(() => {
    if (state !== 'playing') return;
    const started = performance.now() - clock * 1000;
    const timer = setInterval(() => {
      const s = (performance.now() - started) / 1000;
      setClock(Math.min(s, length * 60));
      if (s >= length * 60) setState('idle');
    }, 100);
    return () => clearInterval(timer);
    // Restarting the clock from where it stopped only matters when play is pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, length]);
  const size = state === 'idle' ? 0.6 : inward ? 0.6 + 0.4 * (t / PACE.in) : 1 - 0.4 * ((t - PACE.in) / PACE.out);
  const word = state === 'idle' ? (over ? 'All done' : 'Ready') : inward ? 'Breathe in' : 'Breathe out';
  const [still] = useState(reduced);
  return (
    <div className={`${box} text-center`}>
      <div className="mx-auto grid size-44 place-items-center" role="img" aria-label="A square that grows as you breathe in and shrinks as you breathe out">
        <div className="grid size-40 place-items-center border border-accent bg-accent/10" style={{ transform: still ? undefined : `scale(${size})` }} />
      </div>
      <p className="font-serif text-2xl font-light" aria-live={state === 'playing' ? 'assertive' : 'off'}>{word}</p>
      <p className="text-[12.5px] tabular-nums text-mute">{minutes(Math.floor(clock))} of {length}:00</p>
      <div className="mt-2 flex justify-center gap-1.5">
        <button className="grid size-12 place-items-center bg-anatomy text-ink" aria-label={state === 'playing' ? 'Pause' : 'Play'} onClick={() => { if (over) setClock(0); setState(state === 'playing' ? 'paused' : 'playing'); }}>
          <Icon name={state === 'playing' ? 'pause' : 'play'} className="size-4" />
        </button>
        <button className="chip" disabled={state === 'idle' && clock === 0} onClick={() => { setState('idle'); setClock(0); }}><Icon name="stop" /> Stop</button>
      </div>
      <div className="mt-2 flex justify-center gap-1.5" role="group" aria-label="Length">
        {[1, 2, 5].map((n) => <button key={n} className="chip" aria-pressed={length === n} disabled={state !== 'idle'} onClick={() => { setLength(n); setClock(0); }}>{n} min</button>)}
      </div>
      <p className="mt-2 text-left text-[13px] leading-relaxed">Breathe through your nose if you can. There is nothing to hold and nothing to force. If this pace does not suit you, use your own.</p>
      {over && <div className="mt-2"><AddToToday label="Add a quiet break to today" change={(d) => ({ breaks: (d?.breaks ?? 0) + 1 })} /></div>}
    </div>
  );
}

const BREAKS = [
  { id: 'quiet', icon: 'armchair', name: 'Quiet', steps: ['Sit or lie down somewhere comfortable.', 'Look at something far away, or close your eyes.', 'Let your thoughts come and go. There is nothing to do.'] },
  { id: 'reflect', icon: 'lightbulb', name: 'Look back', steps: ['Think of one thing that went well today, however small.', 'Think of one thing that was hard.', 'Is there another way to see the hard thing?'] },
  { id: 'move', icon: 'footprints', name: 'Move gently', steps: ['Stand up if you can, or sit tall.', 'Roll your shoulders and stretch your arms.', 'Walk around the room, or tap your feet.'] },
  { id: 'next', icon: 'route', name: 'What is next', steps: [] },
];
export function BreakActivities() {
  const [id, setId] = useState('quiet');
  const [step, setStep] = useState(0);
  const chosen = BREAKS.find((b) => b.id === id)!;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Choose a break">
        {BREAKS.map((b) => <button key={b.id} className="chip flex items-center gap-2" aria-pressed={id === b.id} onClick={() => { setId(b.id); setStep(0); }}><LifeIcon name={b.icon} /> {b.name}</button>)}
      </div>
      {id === 'next' ? <NextStep /> : (
        <div className={box}>
          <p aria-live="polite" className="min-h-20 font-serif text-xl font-light leading-snug">{chosen.steps[step]}</p>
          <div className="flex gap-1.5">
            <button className="chip flex-1" disabled={step === 0} onClick={() => setStep(step - 1)}>‹ Back</button>
            <button className="chip flex-1" disabled={step === chosen.steps.length - 1} onClick={() => setStep(step + 1)}>Next ›</button>
          </div>
          {step === chosen.steps.length - 1 && <div className="mt-2"><AddToToday key={id} label="Add a quiet break to today" change={(d) => ({ breaks: (d?.breaks ?? 0) + 1 })} /></div>}
        </div>
      )}
    </div>
  );
}

function NextStep() {
  const { plan, set } = useLife();
  const [what, setWhat] = useState('');
  const [when, setWhen] = useState('');
  const text = cleanText(what, 80);
  const [kept, setKept] = useState('');
  return (
    <div className={`${box} space-y-2`}>
      <label className="block text-[14px]">What is the next small step?<input className={`${field} mt-1 w-full`} maxLength={80} value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Open the science notes" /></label>
      <label className="block text-[14px]">When and where?<input className={`${field} mt-1 w-full`} maxLength={80} value={when} onChange={(e) => setWhen(e.target.value)} placeholder="After dinner, at the table" /></label>
      {text && <p aria-live="polite" className="font-serif text-lg">{text}{when.trim() && `. ${cleanText(when, 80)}`}.</p>}
      {plan ? (
        <button className="chip w-full" disabled={!text || kept === text || plan.items.length >= MAX_ITEMS} onClick={() => { set({ plan: addItem(plan, { title: text, instruction: when }) }); setKept(text); }}>
          {kept && kept === text ? 'Added to your plan' : 'Add to my plan'}
        </button>
      ) : <p className="text-[12.5px] text-mute">This is not saved. Copy it somewhere if you want to keep it.</p>}
    </div>
  );
}

const FACTS: [fact: string, cue: string, key: string, full: string][] = [
  ['An octopus has three hearts.', 'How many hearts does an octopus have?', 'three', 'Three'],
  ['Honey bees tell each other where flowers are by dancing.', 'How do honey bees say where flowers are?', 'danc', 'By dancing'],
  ['Mount Everest is on the border of Nepal and China.', 'Which country shares Everest with China?', 'nepal', 'Nepal'],
  ['Bamboo is a kind of grass.', 'What kind of plant is bamboo?', 'grass', 'A grass'],
  ['Sound travels faster in water than in air.', 'Where does sound travel faster, water or air?', 'water', 'In water'],
];
/** Whole-word match, so "3" and "three" both count and a stray letter does not. */
const right = (answer: string, key: string) => {
  const text = answer.toLowerCase();
  return key === 'three' ? /\b(three|3)\b/.test(text) : new RegExp(`\\b${key}`).test(text) && !(key === 'water' && /\bair\b/.test(text));
};

function SaveResult({ name, stats }: { name: string; stats: [string, string][] }) {
  const [saved, setSaved] = useState(false);
  return <button className="chip w-full" disabled={saved} onClick={() => { useJournal.getState().saveExperiment({ at: new Date().toISOString(), experiment: name, stats }); setSaved(true); }}>{saved ? 'Saved to your progress' : 'Save this result on this device'}</button>;
}

export function ActiveRecall() {
  const [step, setStep] = useState<'read' | 'recall' | 'check'>('read');
  const [answers, setAnswers] = useState<string[]>([]);
  const score = FACTS.filter((f, i) => right(answers[i] ?? '', f[2])).length;
  if (step === 'read') return (
    <div className={`${box} space-y-2`}>
      <p className={lead}>Read these five facts. Then hide them and see what you remember.</p>
      <ol className="list-decimal space-y-1 pl-5 font-serif text-[17px]">{FACTS.map(([f]) => <li key={f}>{f}</li>)}</ol>
      <button className={primary} onClick={() => { setAnswers([]); setStep('recall'); }}>Hide them and recall</button>
    </div>
  );
  if (step === 'recall') return (
    <form className={`${box} space-y-2`} onSubmit={(e) => { e.preventDefault(); setStep('check'); }}>
      {FACTS.map(([, cue], i) => <label key={cue} className="block text-[14px]">{cue}<input autoComplete="off" className={`${field} mt-1 w-full`} value={answers[i] ?? ''} maxLength={60} onChange={(e) => { const next = [...answers]; next[i] = e.target.value; setAnswers(next); }} /></label>)}
      <p className="text-[12.5px] text-mute">Leave a line empty if you do not remember. A guess is fine too.</p>
      <button className={primary}>Check</button>
    </form>
  );
  return (
    <div className={`${box} space-y-2`} aria-live="polite">
      <p className="font-serif text-2xl font-light">You recalled {score} of {FACTS.length}.</p>
      <ul>
        {FACTS.map(([, cue, key, full], i) => {
          const ok = right(answers[i] ?? '', key);
          return <li key={cue} className="border-t border-anatomy/10 py-1.5 text-[13.5px]"><span className="font-medium">{ok ? 'Yes' : 'Look again'}.</span> {cue} <strong>{full}.</strong></li>;
        })}
      </ul>
      <p className={lead}>The ones you missed are useful. Now you know what to look at again. Come back tomorrow and try without reading first.</p>
      <ClaimNote id="learn-recall" />
      <SaveResult name="Active recall" stats={[['Recalled', `${score} of ${FACTS.length}`]]} />
      <button className="chip w-full" onClick={() => setStep('read')}>Try again</button>
    </div>
  );
}

const GAPS = [1, 3, 7, 14];
export function Spacing() {
  const [topic, setTopic] = useState('');
  const [start, setStart] = useState(today());
  const [results, setResults] = useState<Record<number, 'yes' | 'some' | 'no'>>({});
  const first = toDay(start);
  const dates = first === null ? [] : GAPS.map((g) => ({ g, date: fromDay(first + g) }));
  const show = (date: string) => new Date(`${date}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const answered = Object.values(results);
  return (
    <div className={`${box} space-y-2`}>
      <label className="block text-[14px]">What do you want to remember?<input className={`${field} mt-1 w-full`} maxLength={60} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="New words, a poem, a formula" /></label>
      <Row label="First learned on"><input type="date" className={field} value={start} onChange={(e) => { setStart(e.target.value); setResults({}); }} /></Row>
      {dates.length > 0 ? (
        <ol className="border-t border-anatomy/15">
          {dates.map(({ g, date }) => {
            const due = date <= today();
            return (
              <li key={g} className="border-b border-anatomy/10 py-2 text-[14px]">
                <p className="flex justify-between"><span>{show(date)}</span><span className="text-mute">{g} {g === 1 ? 'day' : 'days'} later</span></p>
                {due && (
                  <div className="mt-1 flex gap-1.5" role="group" aria-label={`What did you remember on ${show(date)}?`}>
                    {([['yes', 'All of it'], ['some', 'Some'], ['no', 'Not yet']] as const).map(([id, label]) => <button key={id} className="chip flex-1 !px-1" aria-pressed={results[g] === id} onClick={() => setResults({ ...results, [g]: id })}>{label}</button>)}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      ) : <p className="text-[13px]">Choose a date to see the schedule.</p>}
      <p className="text-[13px] leading-relaxed">Close the book and recall first, then look. If it was hard, come back sooner. If it was easy, wait longer.</p>
      {answered.length > 0 && <SaveResult key={JSON.stringify([results, topic])} name="Spaced practice" stats={[['Topic', cleanText(topic, 60) || 'Not named'], ...Object.entries(results).map(([g, r]) => [`After ${g} days`, r === 'yes' ? 'All of it' : r === 'some' ? 'Some' : 'Not yet'] as [string, string])]} />}
    </div>
  );
}

const PATTERN = [0, 2, 1, 3, 2, 0];
const PADS = ['F', 'G', 'H', 'J'];
export function SkillPractice() {
  const [at, setAt] = useState(0);
  const [slips, setSlips] = useState(0);
  const [rounds, setRounds] = useState<{ ms: number; slips: number }[]>([]);
  const started = useRef(0);
  const press = (pad: number, time: number) => {
    if (pad !== PATTERN[at]) return at > 0 && setSlips(slips + 1);
    if (at === 0) { started.current = time; setSlips(0); }
    if (at === PATTERN.length - 1) {
      setRounds([...rounds, { ms: Math.round(time - started.current), slips }].slice(-12));
      setAt(0);
    } else setAt(at + 1);
  };
  const slowest = Math.max(1, ...rounds.map((r) => r.ms));
  return (
    <div className={`${box} space-y-2`} onKeyDown={(e) => { const pad = PADS.indexOf(e.key.toUpperCase()); if (pad >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); press(pad, e.timeStamp); } }}>
      <p className={lead}>Tap the pads in this order. Do it a few times.</p>
      <ol className="flex justify-center gap-1" aria-label={`The pattern is ${PATTERN.map((p) => PADS[p]).join(', ')}`}>
        {PATTERN.map((p, i) => <li key={i} aria-hidden className={`grid size-9 place-items-center border font-serif text-lg ${i < at ? 'border-anatomy bg-anatomy text-ink' : i === at ? 'border-2 border-select' : 'border-anatomy/25'}`}>{PADS[p]}</li>)}
      </ol>
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Pads. You can also press F, G, H and J while one is focused.">
        {PADS.map((p, i) => <button key={p} className="min-h-16 border border-anatomy/40 bg-panel font-serif text-2xl active:bg-anatomy active:text-ink" onClick={(e) => press(i, e.timeStamp)}>{p}</button>)}
      </div>
      <p role="status" className="text-[13px]">{rounds.length ? `Round ${rounds.length}: ${(rounds.at(-1)!.ms / 1000).toFixed(1)} s${rounds.at(-1)!.slips ? `, ${rounds.at(-1)!.slips} ${rounds.at(-1)!.slips === 1 ? 'slip' : 'slips'}` : ''}.` : 'Start with F. The clock starts on your first tap.'}</p>
      {rounds.length > 0 && (
        <figure>
          <div role="img" aria-label={`Your times: ${rounds.map((r) => `${(r.ms / 1000).toFixed(1)} seconds`).join(', ')}`} className="flex h-20 items-end gap-1 border-b border-anatomy/30">
            {rounds.map((r, i) => <span key={i} className="max-w-8 flex-1 bg-accent" style={{ height: `${(r.ms / slowest) * 100}%` }} />)}
          </div>
          <figcaption className="mt-1 text-[12.5px] text-mute">Measured by NeuraLens in this visit. Shorter bars are faster rounds.</figcaption>
        </figure>
      )}
      {rounds.length > 2 && <SaveResult key={rounds.length} name="Pattern practice" stats={[['First round', `${(rounds[0].ms / 1000).toFixed(1)} s`], ['Latest round', `${(rounds.at(-1)!.ms / 1000).toFixed(1)} s`], ['Rounds', String(rounds.length)]]} />}
    </div>
  );
}

const QUESTIONS: [string, string[], number, string][] = [
  ['Why did Malee go to the beach at night?', ['To swim', 'To watch turtles', 'To fish'], 1, 'The first line says she went to see the turtles.'],
  ['Why did everyone turn off their lights?', ['Bright light can confuse turtles', 'The batteries ran out', 'To see the stars'], 0, 'The guide explained that bright light can confuse them.'],
  ['What is likely to happen next?', ['The eggs hatch the next day', 'The turtle stays on the beach', 'The turtle goes back to the sea'], 2, 'It is not stated. The tracks leading to the water are a clue.'],
];
export function Reading() {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [hidden, setHidden] = useState(false);
  return (
    <div className={`${box} space-y-3`}>
      {hidden ? <button className="chip w-full" onClick={() => setHidden(false)}>Show the text again</button> : (
        <>
          <p className="font-serif text-[17px] leading-relaxed">Malee went to the beach after dark to see the turtles. A guide asked everyone to turn off their lights, because bright light can confuse them. A large turtle came out of the waves and dug a hole in the sand. She laid her eggs, covered them, and turned round. By morning, only her tracks were left, leading down to the water.</p>
          <button className="chip w-full" onClick={() => setHidden(true)}>Hide the text and answer</button>
        </>
      )}
      {QUESTIONS.map(([q, options, answer, why], i) => (
        <fieldset key={q} className="border-t border-anatomy/15 pt-2">
          <legend className="float-left mb-1 w-full text-[14px] font-medium">{q}</legend>
          <div className="clear-both space-y-1">
            {options.map((o, k) => <button key={o} className="chip w-full !text-left" aria-pressed={picked[i] === k} onClick={() => setPicked({ ...picked, [i]: k })}>{o}</button>)}
          </div>
          {picked[i] !== undefined && <p role="status" className="mt-1 text-[13px]"><strong>{picked[i] === answer ? 'Yes.' : 'Not quite.'}</strong> {why}</p>}
        </fieldset>
      ))}
      <p className="text-[12.5px] text-mute">The last answer has to be worked out. Understanding a text means adding what you already know.</p>
    </div>
  );
}

const SKILL_STAGES = [
  ['Break it up', 'Choose one small part. For a song, that might be four notes.'],
  ['Go slowly', 'Do the small part slowly enough to get it right. Expect mistakes.'],
  ['Notice one thing', 'After each try, pick one thing to change. Not five.'],
  ['Leave a gap', 'Stop before you are worn out. Come back on another day.'],
  ['Join the parts', 'Put two parts together. It may feel worse for a while before it feels better.'],
];
export function NewSkill() {
  const [step, setStep] = useState(0);
  return (
    <div className={box}>
      <p className="text-[12.5px] text-mute">Step {step + 1} of {SKILL_STAGES.length}</p>
      <div aria-live="polite" className="min-h-28">
        <h2 className="font-serif text-xl font-light">{SKILL_STAGES[step][0]}</h2>
        <p className={lead}>{SKILL_STAGES[step][1]}</p>
      </div>
      <div className="flex gap-1.5">
        <button className="chip flex-1" disabled={step === 0} onClick={() => setStep(step - 1)}>‹ Back</button>
        <button className="chip flex-1" disabled={step === SKILL_STAGES.length - 1} onClick={() => setStep(step + 1)}>Next ›</button>
      </div>
      <button className="chip mt-2 w-full" onClick={() => goTo('learn', 'practice')}>Practise a small pattern ›</button>
    </div>
  );
}

const LOOP = [
  ['Your blood gets a little saltier', 'You have sweated, or eaten something salty.'],
  ['Tiny sensors notice', 'They sit deep in the brain. They are too small to be shown on the model.'],
  ['The message is passed on', 'It travels through the thalamus to other areas.'],
  ['You feel thirsty', 'The insula and the anterior cingulate are thought to take part in the feeling.'],
  ['You drink', 'The feeling fades before all the water reaches your blood. Your brain expects it.'],
  ['Back in balance', 'Your kidneys help too, by changing how much water leaves your body.'],
];
export function ThirstLoop() {
  const [step, setStep] = useState(0);
  return (
    <div className={`${box} space-y-2`}>
      <p className="text-[12.5px] text-mute">Conceptual diagram. It does not show how much water you have.</p>
      <svg viewBox="0 0 320 150" className="w-full" role="img" aria-label={`A loop of six steps. Now at step ${step + 1}: ${LOOP[step][0]}`}>
        <ellipse cx="160" cy="75" rx="120" ry="54" fill="none" stroke="#181a33" strokeOpacity="0.35" strokeWidth="1.2" />
        {LOOP.map((_, i) => {
          const a = (i / LOOP.length) * Math.PI * 2 - Math.PI / 2;
          const x = 160 + 120 * Math.cos(a), y = 75 + 54 * Math.sin(a);
          return <g key={i}><circle cx={x} cy={y} r={i === step ? 17 : 13} fill={i === step ? '#0a626e' : '#fbf6ee'} stroke="#0a626e" /><text x={x} y={y + 5} textAnchor="middle" fontSize="13" fill={i === step ? '#fbf6ee' : '#181a33'}>{i + 1}</text></g>;
        })}
        <text x="160" y="80" textAnchor="middle" fontSize="14" fill="#181a33" fontFamily="var(--font-serif)">Water balance</text>
      </svg>
      <div aria-live="polite">
        <h2 className="font-serif text-xl font-light">{step + 1}. {LOOP[step][0]}</h2>
        <p className={lead}>{LOOP[step][1]}</p>
      </div>
      <div className="flex gap-1.5">
        <button className="chip flex-1" onClick={() => setStep((step + LOOP.length - 1) % LOOP.length)}>‹ Back</button>
        <button className="chip flex-1" onClick={() => setStep((step + 1) % LOOP.length)}>Next ›</button>
      </div>
    </div>
  );
}

export function PlannedChecks() {
  const [times, setTimes] = useState(['12:30', '17:00', '20:00']);
  return (
    <div className={`${box} space-y-1`}>
      <h2 className="font-serif text-xl font-light">When will you look?</h2>
      <p className={lead}>Choose your own times. Between them, alerts can wait.</p>
      {times.map((t, i) => (
        <Row key={i} label={`Check ${i + 1}`}>
          <span className="flex gap-1.5">
            <input type="time" aria-label={`Time of check ${i + 1}`} className={field} value={t} onChange={(e) => setTimes(times.map((x, k) => (k === i ? e.target.value : x)))} />
            <button className="chip" aria-label={`Remove check ${i + 1}`} disabled={times.length === 1} onClick={() => setTimes(times.filter((_, k) => k !== i))}>×</button>
          </span>
        </Row>
      ))}
      <button className="chip w-full" disabled={times.length >= 8} onClick={() => setTimes([...times, '21:00'])}>+ Add a time</button>
      <p className="pt-1 text-[13px]" aria-live="polite">{times.length} planned {times.length === 1 ? 'check' : 'checks'}: {[...times].filter(Boolean).sort().join(', ')}.</p>
      <PlanNote title="Check messages at set times" instruction={`Look at ${[...times].filter(Boolean).sort().join(', ')}.`} />
    </div>
  );
}
function PlanNote({ title, instruction }: { title: string; instruction: string }) {
  const { plan, set } = useLife();
  const [kept, setKept] = useState('');
  if (!plan) return <p className="text-[12.5px] text-mute">These times are not saved. Make a plan to keep them.</p>;
  return <button className="chip w-full" disabled={kept === instruction || plan.items.length >= MAX_ITEMS} onClick={() => { set({ plan: addItem(plan, { title, instruction }) }); setKept(instruction); }}>{kept === instruction ? 'Added to your plan' : 'Add to my plan'}</button>;
}

export function QuietSession() {
  const [task, setTask] = useState('');
  const [length, setLength] = useState(15);
  const [state, setState] = useState<'idle' | 'running' | 'over'>('idle');
  const [spent, setSpent] = useState(0);
  useEffect(() => {
    if (state !== 'running') return;
    const started = Date.now() - spent * 1000;
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSpent(Math.min(s, length * 60));
      if (s >= length * 60) setState('over');
    }, 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, length]);
  if (state === 'idle') return (
    <div className={`${box} space-y-2`}>
      <label className="block text-[14px]">What will you do?<input className={`${field} mt-1 w-full`} maxLength={60} value={task} onChange={(e) => setTask(e.target.value)} placeholder="Read one chapter" /></label>
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Length">{[5, 15, 25, 45].map((n) => <button key={n} className="chip !px-1" aria-pressed={n === length} onClick={() => setLength(n)}>{n} min</button>)}</div>
      <button className={primary} onClick={() => { setSpent(0); setState('running'); }}>Start</button>
    </div>
  );
  return (
    <div className={`${box} space-y-2 text-center`}>
      <p className="font-serif text-xl font-light">{task.trim() || 'Your task'}</p>
      <p role="timer" aria-label="Time left" className="font-serif text-5xl tabular-nums">{minutes(length * 60 - spent)}</p>
      {state === 'running' ? (
        <button className="chip" onClick={() => setState('over')}>Finish now</button>
      ) : (
        <div role="status" className="space-y-2">
          <p className={lead}>{spent >= 60 ? `You had ${Math.floor(spent / 60)} ${spent < 120 ? 'minute' : 'minutes'} of time for one thing.` : 'You stopped early. That is fine.'}</p>
          {spent >= 60 && <AddToToday label="Add a session to today" change={(d) => ({ studySessions: (d?.studySessions ?? 0) + 1 })} />}
          <button className="chip w-full" onClick={() => setState('idle')}>Set up another</button>
        </div>
      )}
      <p className="text-left text-[12.5px] text-mute">Only the clock is measured. NeuraLens cannot tell how focused you were. Leaving this page ends the session.</p>
    </div>
  );
}
