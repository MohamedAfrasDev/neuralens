'use client';

/** A plan the person makes and changes for themself. Skipping is as easy as doing, and nothing counts streaks. */
import { useState } from 'react';
import { today } from '@/lib/journal';
import { addItem, cleanDays, createPlan, dayNumber, editItem, markItem, MAX_ITEMS, MAX_PLAN_DAYS, objectiveById, OBJECTIVES, PLAN_DAYS, planCounts, planDates, reflect, removeItem, toDay, type ImprovementPlan, type Mark, type ObjectiveId, type PlanItem } from '@/lib/lifestyle/plan';
import { STRATEGIES, strategyById } from '@/lib/lifestyle/strategies';
import { useLife } from '@/lib/lifestyle/store';
import { categoryById, topicsOf } from '@/lib/lifestyle/topics';
import { ClaimNote } from '../scenario-parts';
import { LifeIcon } from './life-icon';
import { field, goTo, Limits, more, primary, right, Row, summary, useBrain, ViewerBar } from './parts';

const longDate = (date: string) => new Date(`${date}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const wide = `${right} lg:w-[min(520px,46vw)]`;

export function PlanView() {
  const plan = useLife((s) => s.plan);
  const [objective, setObjective] = useState<ObjectiveId | null>(null);
  const area = objectiveById(plan?.objective ?? objective ?? 'move').category;
  useBrain(plan || objective ? categoryById(area).visual : null);
  return (
    <>
      <ViewerBar className="lg:left-4 lg:right-[calc(min(520px,46vw)+2rem)]" />
      <article data-dock="right" data-enter aria-label="Your plan" className={wide}>
        <button className="min-h-11 text-[13px] text-accent underline underline-offset-2" onClick={() => goTo('home')}>‹ All of Lifestyle</button>
        {plan ? <Running plan={plan} /> : <Builder objective={objective} onObjective={setObjective} />}
      </article>
    </>
  );
}

const STEPS = ['Choose what for', 'Where you are now', 'Pick activities', 'Choose how long'];

function Builder({ objective, onObjective }: { objective: ObjectiveId | null; onObjective: (id: ObjectiveId) => void }) {
  const { picked, set } = useLife();
  const [step, setStep] = useState(0);
  const [baseline, setBaseline] = useState('');
  const [chosen, setChosen] = useState<string[]>(picked);
  const [days, setDays] = useState('7');
  const [start, setStart] = useState(today());
  const goal = objective && objectiveById(objective);
  const listed = goal ? [...new Set([...picked, ...goal.suggested])] : [];
  const n = Number(days);
  const daysOk = Number.isInteger(n) && n >= 1 && n <= MAX_PLAN_DAYS;
  const ready = [objective !== null, true, chosen.length > 0, daysOk && toDay(start) !== null][step];

  function next() {
    if (step < 3) return setStep(step + 1);
    const plan = objective && createPlan(objective, chosen, n, start, baseline);
    if (plan) set({ plan, picked: [] });
  }
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ready) next(); }}>
      <header>
        <p className="eyebrow">Step {step + 1} of 4 · {STEPS[step]}</p>
        <h1 className="mt-1 font-serif text-[1.9rem] font-light leading-[1.1]">{['What would you like to work on?', 'Where are you now?', 'What would you like to try?', 'For how long?'][step]}</h1>
      </header>
      {step === 0 && (
        <div role="group" aria-label="What for">
          {OBJECTIVES.map((o) => (
            <button type="button" key={o.id} aria-pressed={objective === o.id} onClick={() => onObjective(o.id)} className={`flex min-h-14 w-full items-center gap-3 border-t border-anatomy/20 px-2 py-2 text-left ${objective === o.id ? 'bg-anatomy text-ink' : 'hover:bg-anatomy/5'}`}>
              <LifeIcon name={o.icon} className="size-6" />
              <span><span className="block font-serif text-[19px] leading-tight">{o.name}</span><span className={`text-[13px] ${objective === o.id ? '' : 'text-mute'}`}>{o.about}</span></span>
            </button>
          ))}
        </div>
      )}
      {step === 1 && goal && (
        <label className="block text-[15px]">
          {goal.baseline}
          <textarea rows={3} maxLength={300} value={baseline} onChange={(e) => setBaseline(e.target.value)} className={`${field} mt-2 w-full py-2`} />
          <span className="mt-1 block text-[13px] text-mute">You can leave this empty. It is only for you to look back on, and it is not judged.</span>
        </label>
      )}
      {step === 2 && (
        <fieldset>
          <legend className="text-[14px]">Choose 1 to {MAX_ITEMS}. One or two is plenty. {chosen.length} chosen.</legend>
          {listed.map((id) => {
            const s = strategyById(id);
            const on = chosen.includes(id);
            return (
              <label key={id} className="mt-1 flex gap-3 border-t border-anatomy/15 py-2.5 text-[14px]">
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[#0a626e]" checked={on} disabled={!on && chosen.length >= MAX_ITEMS} onChange={() => setChosen(on ? chosen.filter((c) => c !== id) : [...chosen, id])} />
                <span><span className="font-medium">{s.title}</span><span className="block">{s.instruction}</span><span className="block text-[13px] text-mute">Why: {s.why}</span></span>
              </label>
            );
          })}
        </fieldset>
      )}
      {step === 3 && (
        <div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Length of the plan">{PLAN_DAYS.map((d) => <button type="button" key={d} className="chip" aria-pressed={n === d} onClick={() => setDays(String(d))}>{d} days</button>)}</div>
          <Row label={`Or your own, 1 to ${MAX_PLAN_DAYS} days`}><input type="number" min={1} max={MAX_PLAN_DAYS} value={days} aria-invalid={!daysOk} onChange={(e) => setDays(e.target.value)} className={`${field} w-24`} /></Row>
          <Row label="Start on"><input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={field} /></Row>
          {!daysOk && <p role="alert" className="text-[13px] text-select">Enter a whole number from 1 to {MAX_PLAN_DAYS}.</p>}
          <p className="mt-2 text-[13px] leading-relaxed text-mute">The length is for organising. It is not how long a brain or a habit takes to change.</p>
        </div>
      )}
      <div className="flex gap-2">
        {step > 0 && <button type="button" className="chip !px-5" onClick={() => setStep(step - 1)}>‹ Back</button>}
        <button className={primary} disabled={!ready}>{step < 3 ? 'Next' : 'Make my plan'}</button>
      </div>
      <Limits items={['A plan here is general education, not medical, diet or exercise advice.', 'If you are under 18, talk about it with a parent or someone who looks after you.', 'It stays in this browser. No account is needed.']} />
    </form>
  );
}

function Running({ plan }: { plan: ImprovementPlan }) {
  const set = useLife((s) => s.set);
  const now = today();
  const dates = planDates(plan);
  const n = dayNumber(plan, now);
  const [date, setDate] = useState(n < 1 ? dates[0] : n > plan.days ? dates.at(-1)! : now);
  const [ending, setEnding] = useState(false);
  const [adding, setAdding] = useState(false);
  const save = (next: ImprovementPlan) => set({ plan: next });
  const goal = objectiveById(plan.objective);
  const counts = planCounts(plan);
  const shown = dayNumber(plan, date);
  const future = date > now;
  const left = STRATEGIES.filter((s) => s.category === goal.category && !plan.items.some((i) => i.id === s.id));
  return (
    <div className="space-y-4">
      <header>
        <p className="eyebrow">Your plan · {goal.name}</p>
        <h1 className="mt-1 font-serif text-[1.9rem] font-light leading-[1.1]">{n < 1 ? `Starts ${longDate(plan.start)}` : n > plan.days ? 'Your plan has ended.' : `Day ${n} of ${plan.days}`}</h1>
        {plan.baseline && <p className="mt-2 border-l-2 border-anatomy/30 pl-2.5 text-[14px]"><span className="text-mute">Where you started: </span>{plan.baseline}</p>}
      </header>

      <section aria-label="Days">
        <ol className="flex flex-wrap gap-1">
          {dates.map((d, i) => {
            const any = !!plan.log[d];
            return <li key={d}><button aria-pressed={d === date} aria-label={`Day ${i + 1}, ${longDate(d)}, ${any ? 'recorded' : d > now ? 'planned' : 'not recorded'}`} onClick={() => setDate(d)} className={`relative size-11 border text-[13px] tabular-nums ${d === date ? 'border-anatomy bg-anatomy text-ink' : d > now ? 'border-dashed border-anatomy/30 text-mute' : 'border-anatomy/30'}`}>{i + 1}{any && <span aria-hidden className={`absolute inset-x-2 bottom-1 h-1 ${d === date ? 'bg-ink' : 'bg-accent'}`} />}</button></li>;
          })}
        </ol>
        <p className="mt-1 text-[12.5px] text-mute">A line under a day means you recorded something. A day with no line is only a day with no record.</p>
      </section>

      <section aria-label={`Activities for ${longDate(date)}`}>
        <h2 className="font-serif text-xl font-light">{date === now ? 'Today' : `Day ${shown}`} <span className="text-[14px] text-mute">{longDate(date)}</span></h2>
        <ul>{plan.items.map((i) => <Item key={i.id} plan={plan} item={i} date={date} future={future} save={save} />)}</ul>
        <button className="chip mt-2 w-full" aria-expanded={adding} disabled={plan.items.length >= MAX_ITEMS} onClick={() => setAdding(!adding)}>{plan.items.length >= MAX_ITEMS ? `${MAX_ITEMS} is the most a plan can hold` : '+ Add an activity'}</button>
        {adding && plan.items.length < MAX_ITEMS && (
          <div className="space-y-1.5 border-b border-anatomy/15 py-2">
            {left.map((s) => <button key={s.id} className="chip w-full !text-left" onClick={() => save(addItem(plan, s.id))}>{s.title}</button>)}
            <EditForm label="Your own activity" title="" instruction="" onSave={(v) => { save(addItem(plan, v)); setAdding(false); }} />
          </div>
        )}
      </section>

      <section aria-label="So far" className="border-t border-anatomy/20 pt-2">
        <h2 className="font-serif text-xl font-light">So far</h2>
        <p className="text-[14.5px] leading-relaxed">You recorded {counts.daysRecorded} of {counts.days} days: {counts.done} done, {counts.changed} done differently and {counts.skipped} skipped.</p>
        <p className="text-[12.5px] text-mute">Entered by you. These are counts, not a score.</p>
        <Reflection key={date} plan={plan} date={date} save={save} />
        {plan.reflections.length > 0 && (
          <ul className="mt-2 text-[13.5px]">
            {[...plan.reflections].sort((a, b) => b.date.localeCompare(a.date)).map((r) => <li key={r.date} className="border-t border-anatomy/10 py-1.5"><span className="text-mute">{longDate(r.date)}</span><span className="block">{r.text}</span></li>)}
          </ul>
        )}
      </section>

      <section aria-label="Change the plan" className="space-y-1.5 border-t border-anatomy/20 pt-2">
        <h2 className="font-serif text-xl font-light">Change the plan</h2>
        <p className="text-[14px]">Too much, or not for you? Take something out, or give it more time.</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button className="chip" disabled={plan.days >= MAX_PLAN_DAYS} onClick={() => save({ ...plan, days: cleanDays(plan.days + 7) })}>Add 7 days</button>
          <button className="chip" onClick={() => goTo('progress')}>See your records</button>
        </div>
        <button className="chip w-full" onClick={() => (ending ? set({ plan: null }) : setEnding(true))} onBlur={() => setEnding(false)}>{ending ? 'Click again to delete this plan and its marks' : 'End and delete this plan'}</button>
      </section>
      <Limits items={['You can skip or stop at any time. Missing a day undoes nothing.', 'If something hurts or worries you, stop and talk to someone you trust or a health professional.']} />
    </div>
  );
}

const MARKS: [Mark, string][] = [['done', 'Done'], ['changed', 'Did it differently'], ['skipped', 'Skipped']];

function Item({ plan, item, date, future, save }: { plan: ImprovementPlan; item: PlanItem; date: string; future: boolean; save: (p: ImprovementPlan) => void }) {
  const [editing, setEditing] = useState(false);
  const mark = plan.log[date]?.[item.id];
  const strategy = item.strategy ? strategyById(item.strategy) : null;
  const topic = strategy && (topicsOf(strategy.category).find((t) => t.strategies.includes(strategy.id)) ?? topicsOf(strategy.category)[0]);
  return (
    <li className="border-t border-anatomy/15 py-3">
      <h3 className="text-[15px] font-medium">{item.title}</h3>
      {item.instruction && <p className="text-[14.5px] leading-relaxed">{item.instruction}</p>}
      {strategy && <p className="text-[13px] text-mute">Why: {strategy.why}</p>}
      {future ? <p className="mt-1 text-[13px] text-mute">Planned. You can record it on the day.</p> : (
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label={`Record: ${item.title}`}>
          {MARKS.map(([id, label]) => <button key={id} className="chip !px-1" aria-pressed={mark === id} onClick={() => save(markItem(plan, date, item.id, mark === id ? null : id))}>{label}</button>)}
        </div>
      )}
      <details className={`${more} mt-2`}>
        <summary className={summary}>Evidence and changes</summary>
        <div className="space-y-2 pb-1">
          {strategy && <ClaimNote id={strategy.claim} />}
          {topic && <button className="chip w-full !text-left" onClick={() => goTo(topic.category, topic.id)}>Learn about it: {topic.name} ›</button>}
          {editing ? <EditForm label="Change this activity" title={item.title} instruction={item.instruction} onSave={(v) => { save(editItem(plan, item.id, v)); setEditing(false); }} /> : (
            <div className="grid grid-cols-2 gap-1.5">
              <button className="chip" onClick={() => setEditing(true)}>Change it</button>
              <button className="chip" disabled={plan.items.length === 1} onClick={() => save(removeItem(plan, item.id))}>Take it out</button>
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

function EditForm({ label, title, instruction, onSave }: { label: string; title: string; instruction: string; onSave: (v: { title: string; instruction: string }) => void }) {
  const [t, setT] = useState(title);
  const [i, setI] = useState(instruction);
  return (
    <form aria-label={label} className="space-y-1.5" onSubmit={(e) => { e.preventDefault(); if (t.trim()) onSave({ title: t, instruction: i }); }}>
      <label className="block text-[13.5px]">{label}<input className={`${field} mt-1 w-full`} maxLength={80} value={t} onChange={(e) => setT(e.target.value)} /></label>
      <label className="block text-[13.5px]">What exactly? (optional)<input className={`${field} mt-1 w-full`} maxLength={240} value={i} onChange={(e) => setI(e.target.value)} /></label>
      <button className="chip w-full" disabled={!t.trim()}>Save</button>
    </form>
  );
}

function Reflection({ plan, date, save }: { plan: ImprovementPlan; date: string; save: (p: ImprovementPlan) => void }) {
  const before = plan.reflections.find((r) => r.date === date)?.text ?? '';
  const [text, setText] = useState(before);
  return (
    <div className="mt-2">
      <label className="block text-[14px]">How did it go on this day? What would you change?<textarea rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className={`${field} mt-1 w-full py-2`} /></label>
      <button className="chip mt-1 w-full" disabled={text.trim() === before} onClick={() => save(reflect(plan, date, text))}>{before && !text.trim() ? 'Remove this note' : 'Save this note'}</button>
    </div>
  );
}

