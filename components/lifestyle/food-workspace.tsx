'use client';

/**
 * Eating, with the whole window: foods to look into, a road to follow for each nutrient and a plate to
 * put together. Choices live in the store, so moving between the three keeps your place.
 */
import { useEffect, useRef, useState } from 'react';
import { FOODS, FOOD_GROUPS, NUTRIENT_IDS, NUTRIENTS, foodById, mealSummary, searchFoods, type Food, type FoodGroup, type NutrientId } from '@/lib/lifestyle/foods';
import { ENDS_AT, PATHWAYS } from '@/lib/lifestyle/pathways';
import { topicsOf } from '@/lib/lifestyle/topics';
import type { ActivityDefinition } from '@/lib/lifestyle/types';
import { useLab } from '@/lib/store';
import { Icon } from '../icons';
import { ReadAloud } from '../read-aloud';
import { ClaimNote } from '../scenario-parts';
import { FoodArt } from './food-art';
import { LifeIcon, Plate } from './life-icon';
import { PathwayScene } from './pathway-scene';
import { field, goTo, more, summary } from './parts';

const GROUPS = Object.entries(FOOD_GROUPS) as [FoodGroup, (typeof FOOD_GROUPS)[FoodGroup]][];
const EXAMPLE_MEAL = ['red-rice', 'dhal', 'gotukola', 'coconut', 'papaya'];

export const followNutrient = (nutrient: NutrientId) => useLab.getState().set({ module: 'lifestyle', lifePage: 'eat', lifeTopic: 'journey', lifeNutrient: nutrient, lifeStage: 0 });

function Research({ ids, label }: { ids: string[]; label: string }) {
  const science = useLab((s) => s.science);
  return (
    <details className={more} open={science || undefined}>
      <summary className={summary}>{label}</summary>
      <div className="space-y-2 pb-2">{[...new Set(ids)].map((id) => <ClaimNote key={id} id={id} />)}</div>
    </details>
  );
}

function Frame({ topic, aside, children, detail }: { topic: ActivityDefinition; aside: React.ReactNode; children: React.ReactNode; detail: React.ReactNode }) {
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.parentElement?.scrollTo({ top: 0 });
  }, [topic.id]);
  const column = 'glass scroll-thin min-w-0 p-4 lg:pointer-events-auto lg:min-h-0 lg:overflow-y-auto';
  return (
    <div ref={top} className="flex flex-col gap-3 lg:bg-ink lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-16 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)_21rem] lg:px-4 lg:pb-4 xl:grid-cols-[17rem_minmax(0,1fr)_24rem]">
      <aside className={`${column} space-y-3`}>
        <nav aria-label="Eat: lessons">
          <button className="min-h-11 text-[13px] text-accent underline underline-offset-2" onClick={() => goTo('home')}>‹ All of Lifestyle</button>
          <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
            {topicsOf('eat').map((t) => (
              <button key={t.id} aria-current={t.id === topic.id ? 'page' : undefined} onClick={() => goTo('eat', t.id)} className={`chip flex items-center justify-center gap-2 !px-2 lg:justify-start ${t.id === topic.id ? 'font-semibold !border-anatomy' : ''}`}>
                <LifeIcon name={t.icon} className="size-4 max-sm:hidden" /> {t.name}
              </button>
            ))}
          </div>
        </nav>
        {aside}
      </aside>
      <section aria-label={topic.name} className={`${column} space-y-3 lg:px-6`}>
        <header>
          <p className="eyebrow">{topic.name}</p>
          <h1 className="font-serif text-[1.9rem] font-light leading-[1.1]">{topic.headline}</h1>
          <p className="mt-1 max-w-prose text-[15px] leading-relaxed">{topic.simple}</p>
        </header>
        {children}
      </section>
      <div className={`${column} space-y-3`}>{detail}</div>
    </div>
  );
}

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

/** Everything known here about one food, with a way into each of its nutrient roads. */
function FoodDetail({ food, children }: { food: Food; children?: React.ReactNode }) {
  const science = useLab((s) => s.science);
  return (
    <article aria-live="polite">
      <div className="flex items-center gap-3">
        <Plate name={food.icon} />
        <div>
          <h2 className="font-serif text-xl font-light leading-tight">{food.name}</h2>
          <p className="text-[12.5px] text-mute">{FOOD_GROUPS[food.group].name}</p>
        </div>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed">{food.brings}</p>
      <ul className="mt-2">
        {food.nutrients.map((n) => (
          <li key={n} className="border-t border-anatomy/10 py-1.5 text-[13px]">
            <p><strong className="font-medium">{NUTRIENTS[n].name}.</strong> {science ? NUTRIENTS[n].science : NUTRIENTS[n].role}</p>
            <button className="min-h-11 text-accent underline underline-offset-2" onClick={() => followNutrient(n)}>Follow {NUTRIENTS[n].name.toLowerCase()} ›</button>
          </li>
        ))}
      </ul>
      {food.note && <p className="mt-1 border-t border-select/50 pt-1.5 text-[12.5px]">{food.note}</p>}
      <p className="mt-1.5 text-[12.5px] text-mute">It helps feed your body and brain like many other foods. It has not been shown to treat anything.</p>
      {children}
      <Research ids={food.claims} label="View the research" />
    </article>
  );
}

function Explorer({ topic, footer }: { topic: ActivityDefinition; footer: React.ReactNode }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const open = useLab((s) => s.lifeFood);
  const meal = useLab((s) => s.meal);
  const found = searchFoods(query, group);
  const food = foodById(open) ?? FOODS[0];
  const added = meal.includes(food.id);
  const panel = useRef<HTMLDivElement>(null);
  return (
    <Frame
      topic={topic}
      aside={<Search query={query} group={group} onQuery={setQuery} onGroup={setGroup} count={found.length} />}
      detail={
        <div ref={panel} className="space-y-3">
          <FoodDetail food={food}>
            <button className="chip mt-2 w-full" aria-pressed={added} onClick={() => useLab.getState().set({ meal: added ? meal.filter((id) => id !== food.id) : [...meal, food.id] })}>
              {added ? 'On your plate ✓' : 'Put it on a plate'}
            </button>
          </FoodDetail>
          {footer}
        </div>
      }
    >
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" aria-label="Foods">
        {found.map((f) => (
          <li key={f.id}>
            <button
              className="chip flex h-full w-full flex-col items-center justify-center gap-1.5 !py-3 !text-center"
              aria-pressed={f.id === food.id}
              onClick={() => {
                useLab.getState().set({ lifeFood: f.id });
                // Below the grid on a small screen, so bring the answer into view.
                if (window.innerWidth < 1024) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest' }));
              }}
            >
              <FoodArt id={f.id} className="size-12" />
              <span>{f.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

function Journey({ topic, footer }: { topic: ActivityDefinition; footer: React.ReactNode }) {
  const nutrient = useLab((s) => s.lifeNutrient);
  const at = useLab((s) => s.lifeStage);
  const science = useLab((s) => s.science);
  const set = useLab((s) => s.set);
  const [playing, setPlaying] = useState(false);
  const [branch, setBranch] = useState<string | null>(null);
  const path = PATHWAYS[nutrient];
  const step = Math.min(at, path.stages.length - 1);
  const stage = path.stages[step];
  const n = NUTRIENTS[nutrient];
  const last = step === path.stages.length - 1;

  // A slow walk through the road. The pace is for reading, not the speed of digestion.
  useEffect(() => {
    if (!playing) return;
    if (last) {
      const stop = setTimeout(() => setPlaying(false));
      return () => clearTimeout(stop);
    }
    const timer = setTimeout(() => set({ lifeStage: step + 1 }), 7000);
    return () => clearTimeout(timer);
  }, [playing, step, last, set]);

  const go = (i: number) => {
    setPlaying(false);
    set({ lifeStage: i });
  };
  const foods = FOODS.filter((f) => f.nutrients.includes(nutrient)).slice(0, 6);

  return (
    <Frame
      topic={topic}
      aside={
        <div role="group" aria-label="Choose a nutrient" className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          {NUTRIENT_IDS.map((id) => (
            <button
              key={id}
              className="chip flex items-center justify-between gap-2 !text-left"
              aria-pressed={id === nutrient}
              onClick={() => {
                setPlaying(false);
                set({ lifeNutrient: id, lifeStage: 0 });
              }}
            >
              {NUTRIENTS[id].name}
              <span className="text-[11.5px] opacity-70">{PATHWAYS[id].stages.length} steps</span>
            </button>
          ))}
        </div>
      }
      detail={
        <>
          <div aria-live="polite" className="space-y-2">
            <p className="eyebrow">Step {step + 1} of {path.stages.length}</p>
            <h2 className="font-serif text-2xl font-light">{stage.title}</h2>
            <p className="text-[15px] leading-relaxed">{stage.explanation}</p>
            {science && <p className="border-t border-anatomy/15 pt-2 text-[13.5px] leading-relaxed">{stage.scientific}</p>}
            <p className="text-[13px] leading-relaxed text-mute"><strong className="font-medium text-anatomy">What this step does not show.</strong> {stage.limit}</p>
            <ReadAloud text={`${stage.title}. ${stage.explanation}`} />
          </div>
          {stage.branch && (
            <div className={more}>
              <button className={`${summary} w-full text-left`} aria-expanded={branch === stage.id} onClick={() => setBranch(branch === stage.id ? null : stage.id)}>
                Also from here: {stage.branch.title.toLowerCase()}
              </button>
              {branch === stage.id && <p className="pb-2 text-[14px] leading-relaxed">{stage.branch.explanation}</p>}
            </div>
          )}
          <Research ids={[...stage.claims, ...(stage.branch?.claims ?? [])]} label="Research for this step" />
          <ul className="border-t border-select/50 pt-2 text-[13px] leading-relaxed">
            {path.limitations.map((l) => <li key={l}>{l}</li>)}
          </ul>
          <div>
            <p className="eyebrow">Foods that bring {n.name.toLowerCase()}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {foods.map((f) => (
                <button key={f.id} className="chip !min-h-11" onClick={() => { set({ lifeFood: f.id }); goTo('eat', 'foods'); }}>{f.name}</button>
              ))}
            </div>
          </div>
          {footer}
        </>
      }
    >
      <div>
        <h2 className="font-serif text-xl font-light italic">{path.title}</h2>
        <p className="text-[13.5px] text-mute">{path.intro} {ENDS_AT[path.ends]}</p>
      </div>
      <PathwayScene key={stage.id} stage={stage} />
      <ol className="flex gap-1 overflow-x-auto pb-1" aria-label={`The road of ${n.name.toLowerCase()}`}>
        {path.stages.map((s, i) => (
          <li key={s.id} className="min-w-24 flex-1">
            <button aria-current={i === step ? 'step' : undefined} onClick={() => go(i)} className={`flex min-h-14 w-full flex-col justify-start border-t-4 px-1 pt-1 text-left text-[12.5px] leading-tight ${i === step ? 'border-select font-semibold' : i < step ? 'border-anatomy/60' : 'border-anatomy/15 text-mute'}`}>
              <span className="tabular-nums">{i + 1}</span>
              {s.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="flex gap-1.5">
        <button className="chip flex-1" disabled={step === 0} onClick={() => go(step - 1)}>‹ Previous</button>
        <button
          className="chip flex-1"
          aria-pressed={playing}
          onClick={() => {
            if (!playing && last) set({ lifeStage: 0 });
            setPlaying(!playing);
          }}
        >
          {playing ? 'Pause' : 'Play the road'}
        </button>
        <button className="chip flex-1" disabled={last} onClick={() => go(step + 1)}>Next ›</button>
      </div>
      <p className="text-[12px] text-mute">The steps are paced for reading. Real digestion takes hours.</p>
    </Frame>
  );
}

function Meal({ topic, footer }: { topic: ActivityDefinition; footer: React.ReactNode }) {
  const meal = useLab((s) => s.meal);
  const set = useLab((s) => s.set);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [inspect, setInspect] = useState<string | null>(null);
  const { foods, groups, nutrients } = mealSummary(meal);
  const found = searchFoods(query, group);
  const picked = inspect && meal.includes(inspect) ? foodById(inspect) : undefined;
  const toggle = (id: string) => set({ meal: meal.includes(id) ? meal.filter((x) => x !== id) : [...meal, id] });

  return (
    <Frame
      topic={topic}
      aside={
        <>
          <Search query={query} group={group} onQuery={setQuery} onGroup={setGroup} count={found.length} />
          <div className="grid grid-cols-2 gap-1.5 max-lg:max-h-60 max-lg:overflow-y-auto lg:grid-cols-1" role="group" aria-label="Add foods">
            {found.map((f) => (
              <button key={f.id} className="chip flex items-center gap-2 !px-2 !text-left" aria-pressed={meal.includes(f.id)} onClick={() => toggle(f.id)}>
                <FoodArt id={f.id} className="size-8" /> <span className="flex-1">{f.name}</span> {meal.includes(f.id) && <Icon name="check" />}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-mute">{FOODS.length} foods, chosen as familiar examples. A food that is missing here is not a bad food.</p>
        </>
      }
      detail={
        <>
          {picked ? (
            <FoodDetail food={picked}>
              <button className="chip mt-2 w-full" onClick={() => toggle(picked.id)}>Take {picked.name.toLowerCase()} off the plate</button>
            </FoodDetail>
          ) : (
            <p className="text-[14px] leading-relaxed">Choose a food on the plate to look at it and follow its nutrients.</p>
          )}
          <section aria-label="What this plate brings" aria-live="polite" className="border-t border-anatomy/15 pt-2">
            <h2 className="eyebrow">What this plate brings</h2>
            {foods.length === 0 ? (
              <p className="mt-1 text-[13.5px]">Nothing yet.</p>
            ) : (
              <>
                <p className="mt-1 text-[14px]">{foods.length} {foods.length === 1 ? 'food' : 'foods'} from {groups.length} {groups.length === 1 ? 'group' : 'groups'}.</p>
                <ul className="mt-1 text-[13px] leading-relaxed">
                  {groups.map((g) => <li key={g} className="border-t border-anatomy/10 py-1"><strong className="font-medium">{FOOD_GROUPS[g].name}:</strong> {FOOD_GROUPS[g].brings}.</li>)}
                </ul>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {nutrients.map((id) => (
                    <button key={id} className="chip" onClick={() => followNutrient(id)}>Follow {NUTRIENTS[id].name.toLowerCase()} ›</button>
                  ))}
                </div>
                {groups.length < GROUPS.length && <p className="mt-2 text-[12.5px] text-mute">Other groups to meet on another day or in another meal: {GROUPS.filter(([g]) => !groups.includes(g)).map(([, g]) => g.name.toLowerCase()).join('; ')}.</p>}
              </>
            )}
          </section>
          {footer}
        </>
      }
    >
      <section aria-label="Your plate">
        <div className="mx-auto flex aspect-square w-full max-w-[min(30rem,62svh)] items-center justify-center rounded-full border border-anatomy/30 bg-panel p-[9%] shadow-[inset_0_0_0_18px_rgb(23_25_29/0.04)]">
          {foods.length ? (
            <ul className="flex max-h-full flex-wrap items-center justify-center gap-1 overflow-y-auto">
              {foods.map((f) => (
                <li key={f.id}>
                  <button aria-pressed={f.id === inspect} onClick={() => setInspect(f.id)} title={f.name} className={`flex flex-col items-center justify-center rounded-full p-0.5 text-center text-[11px] leading-tight hover:bg-ink aria-pressed:bg-ink aria-pressed:outline-2 aria-pressed:outline-select ${foods.length > 9 ? 'size-12 sm:size-14' : 'size-20 sm:size-24 sm:text-[12px]'}`}>
                    <FoodArt id={f.id} className={foods.length > 9 ? 'size-9 sm:size-11' : 'size-12 sm:size-14'} />
                    <span className={foods.length > 9 ? 'sr-only' : ''}>{f.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-[14px] text-mute">An empty plate. Add any foods from the list.</p>
          )}
        </div>
        <div className="mt-3 flex justify-center gap-1.5">
          <button className="chip" onClick={() => set({ meal: EXAMPLE_MEAL })}>Show an example: rice and curry</button>
          <button className="chip" disabled={!foods.length} onClick={() => set({ meal: [] })}>Start again</button>
        </div>
        <p className="mt-2 text-center text-[12.5px] text-mute">No scores and no perfect plate. Nothing here counts amounts.</p>
      </section>
    </Frame>
  );
}

export function FoodWorkspace({ topic, footer }: { topic: ActivityDefinition; footer: React.ReactNode }) {
  if (topic.widget === 'journey') return <Journey topic={topic} footer={footer} />;
  if (topic.widget === 'meal') return <Meal topic={topic} footer={footer} />;
  return <Explorer topic={topic} footer={footer} />;
}
