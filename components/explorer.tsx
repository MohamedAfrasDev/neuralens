'use client';

import { useEffect, useRef, useState } from 'react';
import { describeRegion, searchRegions } from '@/engine/regions';
import { VOLUMES, canIsolate, isolatedVolume } from '@/engine/state';
import { GROUPS, STRUCTURES, type Structure } from '@/lib/anatomy';
import { RELATED } from '@/lib/connections';
import { EVERYDAY, FUNCTIONS, functionById, functionIds, type FunctionId } from '@/lib/functions';
import { PARTS, SOURCES, labelOf } from '@/lib/part-info';
import { useLab } from '@/lib/store';
import { CameraBar } from './camera-bar';
import { Icon } from './icons';
import { SectionLegend } from './section-legend';

/** Structures hidden inside the brain: ghost the cortex so choosing one shows it. */
const DEEP = new Set(['thalamus', 'hippocampus', 'amygdala', 'striatum', 'ventral-striatum', 'pallidum', 'ventral-dc', 'callosum', 'ventricles', 'insula']);

function chooseStructure(item: Structure) {
  const { view, patch, set } = useLab.getState();
  patch({
    highlightIds: item.ids,
    selectedId: null,
    isolatedIds: null,
    cortexOpacity: DEEP.has(item.id) && view.cortexOpacity > 0.2 ? 0.14 : view.cortexOpacity,
  });
  set({ structureId: item.id, func: null });
}

/** Marks the parts a function involves. The person's other view settings are left alone. */
export function chooseFunction(id: FunctionId) {
  const { patch, set } = useLab.getState();
  const chosen = functionById(id);
  patch({
    highlightIds: functionIds(chosen),
    selectedId: null,
    isolatedIds: null,
    cortexOpacity: chosen.ghost ? 0.16 : 1,
    surfaceStyle: 'anatomical',
    clip: { ...useLab.getState().view.clip, axis: null },
  });
  set({ func: id, structureId: null, explore: 'function' });
}

function chooseRegion(id: string) {
  const { view, patch, set, explore, func } = useLab.getState();
  // Under a function the part stays marked, so the other deep structures keep fading around it.
  const marked = explore === 'function' && func ? [id] : [];
  patch({ selectedId: id, highlightIds: marked, isolatedIds: view.isolatedIds ? [id] : null, focus: view.focus || !canIsolate(id) });
  set({ structureId: null });
}

export function Explorer() {
  // A function picked on the landing page arrives with its parts already marked.
  const func = useLab((s) => s.func);
  useEffect(() => {
    const { view, explore } = useLab.getState();
    if (func && explore === 'function' && !view.selectedId && !view.highlightIds.length && !view.clip.axis) chooseFunction(func);
  }, [func]);

  return (
    <>
      <BrowsePanel />
      <SelectedPanel />
      <SectionLegend />
      <CameraBar />
    </>
  );
}

function BrowsePanel() {
  const explore = useLab((s) => s.explore);
  const func = useLab((s) => s.func);
  const set = useLab((s) => s.set);
  const visual = useLab((s) => s.visual);

  return (
    <aside className="rv-left glass flex shrink-0 flex-col lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-4 lg:top-16 lg:w-60 xl:w-68">
      <div data-enter className="p-4 pb-2">
        <h2 className="eyebrow mb-2">Explore the brain</h2>
        <div role="group" aria-label="Browse the brain" className="grid grid-cols-2 gap-1.5">
          {(['function', 'anatomy'] as const).map((mode) => (
            <button key={mode} className="chip !px-1" aria-pressed={explore === mode} onClick={() => set({ explore: mode })}>
              By {mode}
            </button>
          ))}
        </div>
      </div>
      {explore === 'anatomy' ? (
        <AnatomyList />
      ) : (
        <ul data-enter className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {FUNCTIONS.map((f) => (
            <li key={f.id}>
              <button
                aria-pressed={func === f.id}
                onClick={() => chooseFunction(f.id)}
                className={`flex min-h-11 w-full items-center gap-3 px-2 text-left text-[13.5px] ${
                  func === f.id ? 'bg-anatomy text-ink' : 'hover:bg-anatomy/10'
                }`}
              >
                <Icon name={f.icon} className="size-4" />
                {f.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-anatomy/10 px-4 py-2.5 text-[11px] leading-relaxed text-mute">
        {visual === '3d' ? 'Drag to rotate · Select to explore' : visual === 'static' ? 'Select a part to explore · Turn it with the view buttons' : 'Choose a topic or part to read about it'}
        <br />
        Geometry:{' '}
        <a className="underline" href="https://brainder.org/brain-for-blender/">
          Brain for Blender
        </a>{' '}
        by A. Winkler,{' '}
        <a className="underline" href="/assets/LICENSE.txt">
          CC BY-SA 3.0
        </a>
      </p>
    </aside>
  );
}

function AnatomyList() {
  const regions = useLab((s) => s.regions);
  const view = useLab((s) => s.view);
  const structureId = useLab((s) => s.structureId);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const results = query.trim() ? searchRegions(regions, query) : null;

  const row = (id: string, label: string) => (
    <li key={id}>
      <button
        onClick={() => chooseRegion(id)}
        className={`w-full rounded-md px-2 py-1 text-left text-[12.5px] hover:bg-anatomy/10 ${
          view.selectedId === id ? 'bg-accent/15 text-accent' : 'text-mute'
        }`}
      >
        {label}
      </button>
    </li>
  );

  return (
    <>
      <div className="px-4 pb-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${regions.length || ''} regions`}
          aria-label="Search regions"
          className="min-h-11 w-full rounded-lg border border-anatomy/20 bg-ink/70 px-3 py-2 text-[13px]"
        />
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-2 max-lg:max-h-56">
        {results ? (
          <ul>
            {results.map((r) => row(r.id, r.name))}
            {regions.length > 0 && results.length === 0 && <li className="px-2 py-1 text-mute">No matching region</li>}
          </ul>
        ) : (
          GROUPS.map((group) => (
            <div key={group.title} className="mb-2">
              <h3 className="px-2 pb-1 pt-2 text-[11px] uppercase tracking-wider text-mute">{group.title}</h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item.id}>
                    <div className="flex items-center">
                      <button
                        onClick={() => chooseStructure(item)}
                        className={`flex-1 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-anatomy/10 ${
                          structureId === item.id && view.highlightIds.length ? 'bg-select/15 text-select' : ''
                        }`}
                      >
                        {item.name}
                      </button>
                      <button
                        onClick={() => setOpen(open === item.id ? null : item.id)}
                        aria-expanded={open === item.id}
                        aria-label={`List the regions in ${item.name}`}
                        className="size-8 rounded-md text-mute hover:bg-anatomy/10"
                      >
                        {open === item.id ? '−' : '+'}
                      </button>
                    </div>
                    {open === item.id && <ul className="ml-3 border-l border-anatomy/10 pl-1">{item.ids.map((id) => row(id, describeRegion(id).name))}</ul>}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </>
  );
}

function SelectedPanel() {
  const { view, structureId, patch, set, explore, func, visual } = useLab();
  const chosen = explore === 'function' && func ? functionById(func) : undefined;
  const item = structureId && view.highlightIds.length ? STRUCTURES.find((s) => s.id === structureId) : undefined;
  const region = view.selectedId ? describeRegion(view.selectedId) : undefined;
  const ids = region ? [region.id] : (item?.ids ?? []);
  const isolated = view.isolatedIds !== null;
  // One validated region isolates as a solid. A group can only do so if every part is already closed in the main model.
  const solid = ids.length === 1 ? canIsolate(ids[0]) : ids.every((id) => canIsolate(id) && !(id in VOLUMES));
  const hidden =
    region && !isolated
      ? region.group === 'cortex' && view.cortexOpacity === 0
        ? 'Hidden: cortex opacity is 0%.'
        : region.group === 'subcortical' && !view.showSubcortical
          ? 'Hidden: subcortical structures are off.'
          : region.group === 'subcortical' && view.cortexOpacity === 1 && !view.clip.axis
            ? 'May be covered by opaque cortex. Ghost the cortex or isolate.'
            : null
      : null;

  // On a small screen the panels share one scrolling sheet, and a new answer is at its top.
  const panel = useRef<HTMLElement>(null);
  const shown = region?.id ?? item?.id ?? chosen?.id;
  useEffect(() => {
    if (shown && window.innerWidth < 1024) panel.current?.parentElement?.scrollTo({ top: 0 });
  }, [shown]);

  return (
    <section
      ref={panel}
      key={region?.id ?? item?.id ?? chosen?.id ?? 'none'}
      data-enter
      aria-live="polite"
      className={`rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-72 lg:overflow-y-auto xl:w-80 ${
        // On a small screen an answer comes before the list that asked for it.
        region || chosen || item ? 'max-lg:-order-1' : ''
      }`}
    >
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 rounded-t-[13px] border-b border-anatomy/10 bg-panel px-4 pb-3 pt-4">
        {/* A function marks several parts, so it keeps its own heading until one part is picked. */}
        <h2 className="eyebrow">{region ? 'Selected region' : chosen ? 'What the brain does' : item ? 'Selected structure' : 'Start here'}</h2>
        {chosen && !region && <h3 className="mt-1.5 font-serif text-2xl font-light leading-tight">{chosen.title}</h3>}
        {!chosen && !region && !item && <h3 className="mt-1.5 font-serif text-2xl font-light leading-tight">Meet your brain.</h3>}
        {ids.length > 0 && !(chosen && !region) && (
          <>
            <h3 className="mt-1.5 font-serif text-2xl font-light leading-tight">{region?.name ?? item!.name}</h3>
            <div className="mt-3 flex gap-2">
              {/* Isolating needs the live model. */}
              {visual !== '3d' ? null : isolated ? (
                <button className="chip flex-1" onClick={() => patch({ isolatedIds: null })}>
                  Show all
                </button>
              ) : (
                <>
                  <button className="chip flex-1" disabled={!solid} onClick={() => patch({ isolatedIds: ids, focus: false })}>
                    Isolate
                  </button>
                  <button className="chip flex-1" onClick={() => patch({ isolatedIds: ids, focus: true })}>
                    Focus
                  </button>
                </>
              )}
              <button
                className="chip"
                onClick={() => {
                  if (chosen && region) return chooseFunction(chosen.id);
                  patch({ selectedId: null, highlightIds: [], isolatedIds: null });
                  set({ structureId: null });
                }}
              >
                {chosen && region ? 'All parts' : 'Clear'}
              </button>
            </div>
          </>
        )}
      </div>
      {chosen && !region ? (
        <FunctionDetails id={chosen.id} />
      ) : ids.length === 0 ? (
        <div className="mt-3 text-[13.5px] leading-relaxed">
          <ul>
            {FUNCTIONS.filter((f) => ['memory', 'attention', 'emotion', 'movement'].includes(f.id)).map((f) => (
              <li key={f.id} className="border-b border-anatomy/15">
                <button className="flex min-h-12 w-full items-center gap-3 text-left font-serif text-[17px] hover:text-accent" onClick={() => chooseFunction(f.id)}>
                  <Icon name={f.icon} className="size-4 text-select" />
                  {f.question}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-mute">Select any part of the brain to learn more.</p>
        </div>
      ) : (
        <>
          {hidden && <p className="mt-3 text-xs text-select">{hidden}</p>}
          {visual === '3d' && !solid && !region && (
            <p className="mt-3 text-xs text-mute">
              {ids.length === 1
                ? 'Not validated as a closed volume, so only Focus is available.'
                : 'Choose a single region to isolate it as a solid.'}
            </p>
          )}
          {isolatedVolume(view) && view.clip.axis && (
            <p className="mt-3 text-xs text-select">Clipping is paused while this volume is isolated.</p>
          )}
          <Details ids={ids} about={item?.about} />
        </>
      )}
    </section>
  );
}

function FunctionDetails({ id }: { id: FunctionId }) {
  const f = functionById(id);
  const science = useLab((s) => s.science);
  const sources = [...new Set(functionIds(f).flatMap((x) => PARTS[labelOf(x)]?.sources ?? []))];
  return (
    <div className="mt-3 text-[13.5px] leading-relaxed">
      <p>{f.plain}</p>
      <p className="mt-1 text-[13px] text-mute">For example: {f.example}</p>
      <h4 className="eyebrow mb-1.5 mt-5">Some of the parts involved</h4>
      <ul>
        {f.groups.map((g) => (
          <li key={g.name} className="border-t border-anatomy/15 py-2">
            <strong className="font-medium">{g.name}</strong>
            <p className="text-mute">{g.role}</p>
            {g.approx && <p className="text-[11.5px] text-mute">Approximate on this model: {g.approx}</p>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {g.ids.map((region) => (
                <button key={region} className="chip !px-2 !text-[12px]" onClick={() => chooseRegion(region)}>
                  {describeRegion(region).name}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <h4 className="eyebrow mb-1.5 mt-5">Where this shows up</h4>
      <ul className="space-y-1.5">
        {RELATED[id].map((r) => (
          <li key={r.hash}>
            <a className="chip flex min-h-11 items-center justify-between gap-3" href={r.hash}>
              <span>{r.label}</span>
              <span className="text-[11.5px] text-mute">{r.kind}</span>
            </a>
          </li>
        ))}
      </ul>
      <Sources keys={sources} open={science} />
      <p className="mt-3 text-[11px] text-mute">
        These areas work with many others; none does this alone. Colour shows which parts are being discussed, not activity.
      </p>
    </div>
  );
}

function Sources({ keys, open }: { keys: (keyof typeof SOURCES)[]; open?: boolean }) {
  return (
    <details className="group mt-4 border-t border-anatomy/10 pt-3" open={open}>
      <summary className="eyebrow cursor-pointer select-none">Research sources ({keys.length})</summary>
      <ul className="mt-3 space-y-2 text-[12px]">
        {keys.map((key) => {
          const source = SOURCES[key];
          return (
            <li key={key}>
              <a className="text-accent underline decoration-accent/30 hover:decoration-accent" href={`https://doi.org/${source.doi}`} target="_blank" rel="noreferrer">
                {source.title}
              </a>
              <span className="block text-mute">
                {source.cite} · {source.journal}
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** A selection in layers: the plain answer first, the anatomy and research behind it on request. */
function Details({ ids, about }: { ids: string[]; about?: string }) {
  const labels = [...new Set(ids.map(labelOf))];
  const single = labels.length === 1 ? PARTS[labels[0]] : undefined;
  const everyday = single ? EVERYDAY[labels[0]] : undefined;
  const sources = [...new Set(labels.flatMap((label) => PARTS[label]?.sources ?? []))];
  const science = useLab((s) => s.science);
  const heading = 'eyebrow mb-1.5 mt-5';
  const more = 'cursor-pointer select-none border-t border-anatomy/10 pt-3 eyebrow';
  const related = ids.length === 1 ? STRUCTURES.find((x) => x.ids.includes(ids[0])) : undefined;
  const relatedNames = related ? [...new Set(related.ids.map(labelOf))].filter((x) => x !== labels[0]) : [];

  return (
    <div className="text-[13.5px] leading-relaxed">
      {single ? (
        <>
          {everyday && <p className="mt-3 font-serif text-[18px] leading-snug">{everyday[0]}</p>}
          {single.functions.length > 0 ? (
            <>
              <h4 className={heading}>Main roles</h4>
              <ul className="list-disc space-y-1 pl-4 marker:text-select">
                {single.functions.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3">{single.what}</p>
          )}
          {everyday && (
            <>
              <h4 className={heading}>In everyday life</h4>
              <p>{everyday[1]}</p>
            </>
          )}
          <details className="mt-5" open={science}>
            <summary className={more}>Where it is and how it works</summary>
            <p className="mt-2">{single.where}</p>
            <p className="mt-2 text-mute">{single.what}</p>
          </details>
          {relatedNames.length > 0 && (
            <details className="mt-4">
              <summary className={more}>Related structures</summary>
              <p className="mt-2 text-mute">
                Grouped with it in the {related!.name.toLowerCase()}: {relatedNames.map((x) => describeRegion(x).name).join(', ')}.
              </p>
            </details>
          )}
        </>
      ) : (
        <>
          <p className="mt-3">{about}</p>
          <h4 className={heading}>Parts and what they do</h4>
          <ul className="space-y-3">
            {labels.map((label) => (
              <li key={label} className="border-t border-anatomy/15 pt-2">
                <button className="min-h-6 text-left font-medium hover:text-accent" onClick={() => chooseRegion(ids.find((id) => labelOf(id) === label)!)}>
                  {describeRegion(label).name}
                </button>
                <p className="text-[12px] text-mute">{EVERYDAY[label]?.[0] ?? PARTS[label].what}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <Sources keys={sources} open={science} />
      <p className="mt-3 text-[11px] text-mute">
        A plain-language summary for learning, not reviewed by a specialist. Functions involve networks, not one part alone.
      </p>
    </div>
  );
}
