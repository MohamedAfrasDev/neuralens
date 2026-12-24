'use client';

/** One category: its lessons on the left, the lesson on the right and the brain between them. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { claimById, STUDIES, type Study } from '@/lib/claims';
import { TOPICS, categoryById, topicFor, topicsOf } from '@/lib/lifestyle/topics';
import { system, type SystemId } from '@/lib/lifestyle/systems';
import type { ActivityDefinition, CategoryId, ResearchMilestone, VisualizationDefinition, Widget } from '@/lib/lifestyle/types';
import { useJournal } from '@/lib/journal';
import { useLab } from '@/lib/store';
import { ReadAloud } from '../read-aloud';
import { ClaimNote } from '../scenario-parts';
import { FoodWorkspace } from './food-workspace';
import { CATEGORY_ICON, LifeIcon, Plate } from './life-icon';
import { MicroScene } from './micro-scene';
import { goTo, Limits, more, openHash, Research, right, Strategies, summary, Systems, useBrain, ViewerBar, field } from './parts';
import { ActiveRecall, AddToToday, BreakActivities, Breathing, NewSkill, PlannedChecks, QuietSession, Reading, SkillPractice, Spacing, ThirstLoop } from './practice-widgets';
import { DailyClock, SleepMemory, SleepRoutines, SleepStages } from './sleep-widgets';
import { StoryRunner } from './story-runner';

const WIDGETS: Partial<Record<Widget, () => React.ReactNode>> = {
  thirst: ThirstLoop, stages: SleepStages, clock: DailyClock, 'sleep-memory': SleepMemory, 'sleep-routine': SleepRoutines,
  breathing: Breathing, break: BreakActivities, recall: ActiveRecall, spacing: Spacing, skill: SkillPractice, reading: Reading, 'new-skill': NewSkill, checks: PlannedChecks, timer: QuietSession,
};

export function Category({ id }: { id: CategoryId }) {
  const lifeTopic = useLab((s) => s.lifeTopic);
  const category = categoryById(id);
  const topic = topicFor(id, lifeTopic);
  if (id === 'eat') return <FoodWorkspace key={topic.id} topic={topic} footer={<FoodFooter topic={topic} />} />;
  return (
    <>
      <nav data-dock="left" aria-label={`${category.name}: lessons`} className="rv-left glass scroll-thin shrink-0 p-3 lg:pointer-events-auto lg:absolute lg:left-4 lg:top-16 lg:max-h-[calc(100%-5rem)] lg:w-52 lg:overflow-y-auto xl:w-60">
        <button className="min-h-11 text-[13px] text-accent underline underline-offset-2" onClick={() => goTo('home')}>‹ All of Lifestyle</button>
        <div className="flex items-center gap-2.5 max-lg:hidden">
          <Plate name={CATEGORY_ICON[id]} className="size-10" />
          <h2 className="font-serif text-2xl font-light">{category.name}</h2>
        </div>
        <label className="block text-[13px] lg:hidden">
          <span className="font-serif text-lg">{category.name}</span>: choose a lesson
          <select className={`${field} mt-1 w-full`} value={topic.id} onChange={(e) => goTo(id, e.target.value)}>
            {topicsOf(id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <ul className="mt-2 max-lg:hidden">
          {topicsOf(id).map((t) => (
            <li key={t.id} className="border-t border-anatomy/15">
              <button aria-current={t.id === topic.id ? 'page' : undefined} onClick={() => goTo(id, t.id)} className={`flex min-h-11 w-full items-center gap-2.5 py-1.5 text-left text-[14px] ${t.id === topic.id ? 'font-semibold underline decoration-select underline-offset-4' : 'text-mute hover:text-anatomy'}`}>
                <LifeIcon name={t.icon} /> {t.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <Lesson key={`${id}/${topic.id}`} topic={topic} question={category.question} />
    </>
  );
}

/** What the food lessons share with every other lesson, under the workspace's own explanation. */
function FoodFooter({ topic }: { topic: ActivityDefinition }) {
  const science = useLab((s) => s.science);
  const claims = [...topic.mechanisms.map((m) => m.claim), ...(topic.claims ?? [])];
  return (
    <div className="space-y-3">
      <div>
        <details className={more} open={science || undefined}>
          <summary className={summary}>Why does this happen?</summary>
          <div className="space-y-2.5 pb-2 text-[14px] leading-relaxed">
            {topic.mechanisms.map((m) => <p key={m.title}><strong className="font-medium">{m.title}.</strong> {science ? m.science : m.simple}</p>)}
          </div>
        </details>
        <details className={more}>
          <summary className={summary}>View the research</summary>
          <Research ids={claims} />
        </details>
      </div>
      <Strategies ids={topic.strategies} />
      <Limits items={topic.limits} />
      <NextLesson topic={topic} />
    </div>
  );
}

const CHAPTERS = ['During', 'After', 'Over time', 'Try it'] as const;
type Chapter = (typeof CHAPTERS)[number];

function Lesson({ topic, question }: { topic: ActivityDefinition; question: string }) {
  const science = useLab((s) => s.science);
  const textOnly = useLab((s) => s.visual === 'text');
  const [focus, setFocus] = useState<SystemId | null>(null);
  const [shown, setShown] = useState<VisualizationDefinition | null>(null);
  const panel = useRef<HTMLElement>(null);
  const visual = shown ?? topic.visual;
  // Lessons with timed results are told in chapters. Others keep one page, because they have their own order.
  const chapters = !!topic.milestones && !topic.widget;
  const [chapter, setChapter] = useState<Chapter>('During');
  const on = (c: Chapter) => !chapters || chapter === c;
  const onVisual = useCallback((v: VisualizationDefinition | null) => { setShown(v); setFocus(null); }, []);
  useBrain(visual, focus);
  useEffect(() => { if (panel.current) panel.current.scrollTop = 0; }, []);
  const Tool = topic.widget && WIDGETS[topic.widget];
  const story = topic.widget?.startsWith('story:') ? topic.widget.slice(6) : null;
  const claims = [...topic.mechanisms.map((m) => m.claim), ...(topic.claims ?? []), ...(topic.milestones ?? []).map((m) => m.claim)];
  return (
    <>
      <ViewerBar className="lg:left-60 lg:right-[calc(min(420px,41vw)+1rem)] xl:left-68" />
      <article ref={panel} data-dock="right" aria-label={topic.name} className={`${right} space-y-4 lg:w-[min(420px,41vw)]`}>
        <header>
          <p className="eyebrow">{topic.name}</p>
          <h1 className="mt-1 font-serif text-[1.9rem] font-light leading-[1.1]">{topic.headline}</h1>
          {on('During') && <p className="mt-2 text-[16px] leading-relaxed">{topic.simple}</p>}
          {textOnly && <p className="mt-2 border-t border-anatomy/15 pt-2 text-[13.5px]">On the brain picture, these would be marked: {visual.primary.map((s) => system(s).tag.toLowerCase()).join(', ')}.</p>}
          <div className="mt-2"><ReadAloud text={`${topic.headline} ${topic.simple} ${topic.mechanisms.map((m) => m.simple).join(' ')}`} /></div>
        </header>
        {chapters && (
          <div role="group" aria-label="Chapters" className="grid grid-cols-4 gap-1">
            {CHAPTERS.map((c) => (
              <button key={c} className="chip !px-1" aria-pressed={chapter === c} onClick={() => setChapter(c)}>{c}</button>
            ))}
          </div>
        )}
        {chapters && chapter === 'During' && topic.scene && <MicroScene id={topic.scene} />}
        {story && <StoryRunner id={story} onVisual={onVisual} />}
        {Tool && <Tool />}
        {on('During') && <Systems visual={visual} focus={focus} onFocus={setFocus} />}
        {topic.milestones && !chapters && <Milestones items={topic.milestones} />}
        {chapters && chapter === 'After' && <Milestones items={topic.milestones!} scale="soon" />}
        {chapters && chapter === 'Over time' && <Milestones items={topic.milestones!} scale="later" />}
        <div>
          {on('During') && <><details className={more} open>
            <summary className={summary}>Why does this happen?</summary>
            <div className="space-y-2.5 pb-2 text-[14.5px] leading-relaxed">
              <p className="text-mute">{question}</p>
              {topic.mechanisms.map((m) => <p key={m.title}><strong className="font-medium">{m.title}.</strong> {m.simple}</p>)}
            </div>
          </details>
          <details className={more} open={science || undefined}>
            <summary className={summary}>Explore the biology</summary>
            <div className="space-y-3 pb-2 text-[13.5px] leading-relaxed">
              {topic.scene && !chapters && <MicroScene id={topic.scene} />}
              {topic.mechanisms.map((m) => <div key={m.title}><p>{m.science}</p><ClaimNote id={m.claim} hideText /></div>)}
              <ul className="space-y-1 text-[12.5px] text-mute">
                {[...topic.visual.primary, ...(topic.visual.supporting ?? [])].map((s) => <li key={s}><strong className="font-medium text-anatomy">{system(s).name}</strong>{system(s).note && `. ${system(s).note}`}</li>)}
              </ul>
            </div>
          </details></>}
          <details className={more}>
            <summary className={summary}>View the research</summary>
            <Research ids={claims} />
          </details>
        </div>
        {chapters && chapter !== 'Try it' && (
          <button className="chip w-full" onClick={() => setChapter(CHAPTERS[CHAPTERS.indexOf(chapter) + 1])}>Next: {CHAPTERS[CHAPTERS.indexOf(chapter) + 1].toLowerCase()} ›</button>
        )}
        {on('Try it') && <>
        {topic.category === 'move' && <RecordMovement />}
        {topic.category === 'drink' && <AddToToday label="Note one cup of water today (optional)" change={(d) => ({ drinks: (d?.drinks ?? 0) + 1 })} />}
        <Strategies ids={topic.strategies} />
        {topic.links && <div className="space-y-1.5">{topic.links.map((l) => <button key={l.hash} className="chip w-full !text-left" onClick={() => openHash(l.hash)}>{l.label} ›</button>)}</div>}
        </>}
        <Limits items={topic.limits} />
        <NextLesson topic={topic} />
      </article>
    </>
  );
}

function NextLesson({ topic }: { topic: ActivityDefinition }) {
  const next = TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length];
  return <button className="chip w-full" onClick={() => goTo(next.category, next.id)}>Next: {next.name} ›</button>;
}

/** Published results at the time they were measured, in two separate time scales. Nothing joins them up. */
function Milestones({ items, scale: fixed }: { items: ResearchMilestone[]; scale?: ResearchMilestone['scale'] }) {
  const [own, setScale] = useState<ResearchMilestone['scale']>('soon');
  const scale = fixed ?? own;
  return (
    <section aria-label="What studies measured, and when">
      <h2 className="eyebrow">What studies measured, and when</h2>
      {!fixed && (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5" role="group" aria-label="Time scale">
          <button className="chip !px-1" aria-pressed={scale === 'soon'} onClick={() => setScale('soon')}>During and soon after</button>
          <button className="chip !px-1" aria-pressed={scale === 'later'} onClick={() => setScale('later')}>Weeks to months</button>
        </div>
      )}
      <ol className="mt-3 border-l border-anatomy/40" aria-live="polite">
        {items.filter((m) => m.scale === scale).map((m) => {
          const claim = claimById(m.claim);
          const s = STUDIES[claim.study] as Study;
          return (
            <li key={m.claim} className="relative pb-4 pl-4 text-[13.5px] leading-relaxed">
              <span aria-hidden className="absolute -left-[5px] top-1.5 size-2.5 bg-select" />
              <p className="font-serif text-[16px] italic">{m.when}</p>
              <p className="font-medium">{claim.text}</p>
              <dl className="mt-1 text-[12.5px]">
                {([['Who', s.population], ['What they did', s.intervention], ['What they measured', s.outcomes], ['Limits', s.limitations]] as const).map(([k, v]) => v && <div key={k}><dt className="inline text-mute">{k}: </dt><dd className="inline">{v}</dd></div>)}
              </dl>
              <ClaimNote id={m.claim} hideText />
            </li>
          );
        })}
      </ol>
      <p className="text-[12.5px] text-mute">The brain on screen stays the same. What happens between these points, and to you, is not known.</p>
    </section>
  );
}

function RecordMovement() {
  const [text, setText] = useState('20');
  const [run, setRun] = useState(0);
  const n = Number(text);
  const ok = text.trim() !== '' && Number.isFinite(n) && n >= 1 && n <= 720;
  const saved = useJournal((s) => s.days.length);
  return (
    <section aria-label="Record a session" className="border-t border-anatomy/15 pt-2">
      <h2 className="eyebrow">Record a session, if you like</h2>
      <div className="mt-1 flex items-end gap-2">
        <label className="text-[13.5px]">Minutes<input type="number" min={1} max={720} value={text} onChange={(e) => { setText(e.target.value); setRun(run + 1); }} aria-invalid={!ok} className={`${field} mt-1 block w-24`} /></label>
        <div className="flex-1">{ok ? <AddToToday key={run} label="Add to today" change={(d) => ({ moveMinutes: Math.min(1440, (d?.moveMinutes ?? 0) + n), moveSessions: (d?.moveSessions ?? 0) + 1 })} /> : <p role="alert" className="pb-3 text-[13px] text-select">Enter 1 to 720 minutes.</p>}</div>
      </div>
      <p className="mt-1 text-[12.5px] text-mute">Kept in this browser only. {saved > 0 && <button className="underline" onClick={() => goTo('progress')}>See your records</button>}</p>
    </section>
  );
}
