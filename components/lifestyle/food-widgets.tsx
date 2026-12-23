'use client';

/** Food as things to look into: an explorer, a journey for each nutrient and a meal to put together. */
import { useState } from 'react';
import { FOODS, FOOD_GROUPS, foodById, JOURNEY, JOURNEY_KIND, mealSummary, NUTRIENT_IDS, NUTRIENTS, searchFoods, type Food, type FoodGroup, type NutrientId } from '@/lib/lifestyle/foods';
import { useLab } from '@/lib/store';
import { Icon } from '../icons';
import { ClaimNote } from '../scenario-parts';
import { LifeIcon, Plate } from './life-icon';
import { MicroScene } from './micro-scene';
import { field, goTo, more, summary } from './parts';

const GROUPS = Object.entries(FOOD_GROUPS) as [FoodGroup, (typeof FOOD_GROUPS)[FoodGroup]][];

function Search({ query, group, onQuery, onGroup, count }: { query: string; group: FoodGroup | null; onQuery: (q: string) => void; onGroup: (g: FoodGroup | null) => void; count: number }) {
  return (
    <div className="space-y-2">
      <label className="block text-[13px]">
        Search foods
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Try dhal, fish or iron" className={`${field} mt-1 w-full`} />
      </label>
      <label className="block text-[13px]">
        Food group
        <select value={group ?? ''} onChange={(e) => onGroup((e.target.value || null) as FoodGroup | null)} className={`${field} mt-1 w-full`}>
          <option value="">All groups</option>
          {GROUPS.map(([id, g]) => (
            <option key={id} value={id}>{g.name}</option>
          ))}
        </select>
      </label>
      <p role="status" className="text-[12px] text-mute">{count === 0 ? 'No food matches. Try another word.' : `${count} ${count === 1 ? 'food' : 'foods'}`}</p>
    </div>
  );
}

export function FoodExplorer() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [open, setOpen] = useState<string>('dhal');
  const found = searchFoods(query, group);
  const food = foodById(open);
  return (
    <div className="space-y-3">
      <Search query={query} group={group} onQuery={setQuery} onGroup={setGroup} count={found.length} />
      {food && <FoodCard food={food} />}
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Foods">
        {found.map((f) => (
          <button key={f.id} className="chip flex items-center gap-2 !px-2 !text-left" aria-pressed={f.id === open} onClick={() => setOpen(f.id)}>
            <LifeIcon name={f.icon} /> {f.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function FoodCard({ food }: { food: Food }) {
  const science = useLab((s) => s.science);
  return (
    <article className="border border-anatomy/20 p-3" aria-live="polite">
      <div className="flex items-center gap-3">
        <Plate name={food.icon} />
        <div>
          <h2 className="font-serif text-xl font-light leading-tight">{food.name}</h2>
          <p className="text-[12.5px] text-mute">{FOOD_GROUPS[food.group].name}</p>
        </div>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed">{food.brings}</p>
      <dl className="mt-2">
        {food.nutrients.map((n) => (
          <div key={n} className="border-t border-anatomy/10 py-1.5 text-[13px]">
            <dt className="font-medium">{NUTRIENTS[n].name}</dt>
            <dd>{science ? NUTRIENTS[n].science : NUTRIENTS[n].role}</dd>
          </div>
        ))}
      </dl>
      {food.note && <p className="mt-1 border-t border-select/50 pt-1.5 text-[12.5px]">{food.note}</p>}
      <p className="mt-1.5 text-[12.5px] text-mute">It helps feed your body and brain like many other foods. It has not been shown to treat anything.</p>
      <details className={`${more} mt-2`} open={science || undefined}>
        <summary className={summary}>View the research</summary>
        <div className="space-y-2">{food.claims.map((c) => <ClaimNote key={c} id={c} />)}</div>
      </details>
      <button className="chip mt-2 w-full" onClick={() => goTo('eat', 'journey')}>Follow a nutrient to the brain ›</button>
    </article>
  );
}

/** Conceptual drawings of each step; the last ones reuse the shared molecular scenes. */
function StepPicture({ nutrient, step }: { nutrient: NutrientId; step: number }) {
  const n = NUTRIENTS[nutrient];
  const stays = n.border === 'outside';
  if (step === 4 && !stays) return <MicroScene id="barrier" />;
  if (step === 5 && !stays) return <MicroScene id={nutrient === 'omega3' ? 'membrane' : nutrient === 'protein' ? 'synapse' : 'vessel'} />;
  if (step === 3 && nutrient !== 'fibre') return <MicroScene id="vessel" />;
  const gone = nutrient === 'fibre' && (step === 3 || step === 4);
  const dots = step === 0 ? 1 : step === 1 && nutrient !== 'fibre' ? 9 : 5;
  const place = ['Mouth', 'Stomach and gut', 'Small intestine', 'Blood', 'Brain’s border', nutrient === 'fibre' ? 'Large intestine' : 'Cells of the body'][step];
  return (
    <figure className="border border-anatomy/20 bg-panel p-3">
      <figcaption className="mb-1 text-[12px] text-mute">Conceptual diagram. Not to scale, and not part of the 3D brain.</figcaption>
      <svg viewBox="0 0 320 110" role="img" aria-label={`${place}: ${n.steps[step]}`} className="w-full">
        <path d="M0 26 Q40 14 80 26 T160 26 T240 26 T320 26 M0 82 Q40 94 80 82 T160 82 T240 82 T320 82" fill="none" stroke="#17191d" strokeWidth="1.2" />
        {!gone && Array.from({ length: dots }, (_, i) => {
          const out = step === 2 && nutrient !== 'fibre';
          const x = dots === 1 ? 160 : 36 + i * (248 / (dots - 1));
          return step === 0 ? (
            <path key={i} d={Array.from({ length: 7 }, (_, k) => `M${100 + k * 18} 54 h12`).join(' ')} stroke="#8c3f1f" strokeWidth="10" strokeLinecap="round" />
          ) : (
            <g key={i}>
              <circle cx={x} cy={out ? 64 : 48 + (i % 3) * 8} r={nutrient === 'fibre' ? 0 : 5} fill="#8c3f1f" />
              {nutrient === 'fibre' && <path d={`M${x - 16} 54 q8 -8 16 0 t16 0`} stroke="#8c3f1f" strokeWidth="3" fill="none" />}
              {out && <path d={`M${x} 72 V100 m-4-5 l4 6 4-6`} stroke="#1d4b57" strokeWidth="1.4" fill="none" />}
            </g>
          );
        })}
        {gone && <text x="160" y="58" textAnchor="middle" fontSize="13" fill="#17191d">Fibre is not here</text>}
        <text x="160" y="14" textAnchor="middle" fontSize="12" fill="#17191d">{place}</text>
      </svg>
    </figure>
  );
}

export function Journey() {
  const science = useLab((s) => s.science);
  const [nutrient, setNutrient] = useState<NutrientId>('carbohydrate');
  const [step, setStep] = useState(0);
  const n = NUTRIENTS[nutrient];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Choose a nutrient">
        {NUTRIENT_IDS.map((id) => (
          <button key={id} className="chip" aria-pressed={id === nutrient} onClick={() => { setNutrient(id); setStep(0); }}>{NUTRIENTS[id].name}</button>
        ))}
      </div>
      <p className="text-[14px] leading-relaxed">{n.what} {n.role}</p>
      <ol className="flex" aria-label={`The journey of ${n.piece}`}>
        {JOURNEY.map((name, i) => (
          <li key={name} className="flex-1">
            <button aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${name}`} onClick={() => setStep(i)} className={`h-11 w-full border-b-2 text-[14px] tabular-nums ${i === step ? 'border-select font-semibold' : i < step ? 'border-anatomy/50' : 'border-anatomy/15 text-mute'}`}>{i + 1}</button>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="space-y-2">
        <h2 className="font-serif text-xl font-light">{JOURNEY[step]}</h2>
        <p className="text-[15px] leading-relaxed">{n.steps[step]}</p>
      </div>
      <StepPicture nutrient={nutrient} step={step} />
      {science && <p className="text-[12.5px] text-mute">{JOURNEY_KIND[step]}. {n.science}</p>}
      <div className="flex gap-1.5">
        <button className="chip flex-1" disabled={step === 0} onClick={() => setStep(step - 1)}>‹ Back</button>
        <button className="chip flex-1" disabled={step === JOURNEY.length - 1} onClick={() => setStep(step + 1)}>Next step ›</button>
      </div>
      <p className="border-t border-select/50 pt-2 text-[13px] leading-relaxed">{n.limit}</p>
      <details className={more} open={science || undefined}>
        <summary className={summary}>View the research on {n.name.toLowerCase()}</summary>
        <div className="space-y-2">{n.claims.map((c) => <ClaimNote key={c} id={c} />)}</div>
      </details>
    </div>
  );
}

export function MealBuilder() {
  const [meal, setMeal] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const { foods, groups, nutrients } = mealSummary(meal);
  const found = searchFoods(query, group);
  return (
    <div className="space-y-3">
      <section aria-label="Your meal" aria-live="polite" className="border border-anatomy/25 p-3">
        <h2 className="font-serif text-xl font-light">Your meal</h2>
        {foods.length ? (
          <>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {foods.map((f) => (
                <li key={f.id}>
                  <button className="chip flex items-center gap-1.5" aria-label={`Take out ${f.name}`} onClick={() => setMeal(meal.filter((id) => id !== f.id))}>
                    <LifeIcon name={f.icon} className="size-4" /> {f.name} <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[14px]">{foods.length} {foods.length === 1 ? 'food' : 'foods'} from {groups.length} {groups.length === 1 ? 'group' : 'groups'}.</p>
            <ul className="mt-1 text-[13px] leading-relaxed">
              {groups.map((g) => <li key={g} className="border-t border-anatomy/10 py-1"><strong className="font-medium">{FOOD_GROUPS[g].name}:</strong> {FOOD_GROUPS[g].brings}.</li>)}
            </ul>
            <p className="mt-1 text-[13px]">Brings: {nutrients.map((n) => NUTRIENTS[n].name.toLowerCase()).join(', ')}.</p>
            {groups.length < GROUPS.length && <p className="mt-1 text-[12.5px] text-mute">Other groups to meet on another day or in another meal: {GROUPS.filter(([g]) => !groups.includes(g)).map(([, g]) => g.name.toLowerCase()).join('; ')}.</p>}
            <button className="chip mt-2" onClick={() => setMeal([])}>Start again</button>
          </>
        ) : (
          <p className="mt-1 text-[14px]">Nothing here yet. Add any foods from the list.</p>
        )}
      </section>
      <button className="chip w-full" onClick={() => setMeal(['red-rice', 'dhal', 'gotukola', 'coconut', 'papaya'])}>Show an example: rice and curry</button>
      <Search query={query} group={group} onQuery={setQuery} onGroup={setGroup} count={found.length} />
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Add foods">
        {found.map((f) => (
          <button key={f.id} className="chip flex items-center gap-2 !px-2 !text-left" aria-pressed={meal.includes(f.id)} onClick={() => setMeal(meal.includes(f.id) ? meal.filter((id) => id !== f.id) : [...meal, f.id])}>
            {meal.includes(f.id) ? <Icon name="check" /> : <LifeIcon name={f.icon} />} {f.name}
          </button>
        ))}
      </div>
      <p className="text-[12px] text-mute">{FOODS.length} foods, chosen as familiar examples. A food that is missing here is not a bad food.</p>
    </div>
  );
}
