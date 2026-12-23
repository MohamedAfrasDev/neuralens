'use client';

import { useState } from 'react';
import { describeRegion, searchRegions } from '@/engine/regions';
import { VOLUMES, canIsolate, isolatedVolume } from '@/engine/state';
import { GROUPS, STRUCTURES, type Structure } from '@/lib/anatomy';
import { PARTS, SOURCES, labelOf } from '@/lib/part-info';
import { useLab } from '@/lib/store';
import { CameraBar } from './camera-bar';
import { SectionLegend } from './section-legend';

/** Structures hidden inside the brain: ghost the cortex so choosing one shows it. */
const DEEP = new Set(['thalamus', 'hippocampus', 'amygdala', 'striatum', 'ventral-striatum', 'pallidum', 'callosum', 'ventricles', 'insula']);

function chooseStructure(item: Structure) {
  const { view, patch, set } = useLab.getState();
  patch({
    highlightIds: item.ids,
    selectedId: null,
    isolatedIds: null,
    cortexOpacity: DEEP.has(item.id) && view.cortexOpacity > 0.2 ? 0.14 : view.cortexOpacity,
  });
  set({ structureId: item.id });
}

function chooseRegion(id: string) {
  const { view, patch, set } = useLab.getState();
  patch({ selectedId: id, highlightIds: [], isolatedIds: view.isolatedIds ? [id] : null, focus: view.focus || !canIsolate(id) });
  set({ structureId: null });
}

export function Explorer() {
  return (
    <>
      <AnatomyPanel />
      <SelectedPanel />
      <SectionLegend />
      <CameraBar />
    </>
  );
}

function AnatomyPanel() {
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
    <aside className="rv-left glass flex shrink-0 flex-col lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-4 lg:top-16 lg:w-60 xl:w-68">
      <div data-enter className="p-4 pb-2">
        <h2 className="eyebrow mb-3">Brain anatomy</h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${regions.length || ''} regions`}
          aria-label="Search regions"
          className="w-full rounded-lg border border-anatomy/10 bg-ink/70 px-3 py-2 text-[13px]"
        />
      </div>
      <div data-enter className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-2 max-lg:max-h-56">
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
      <p className="border-t border-anatomy/10 px-4 py-2.5 text-[11px] leading-relaxed text-mute">
        Drag to rotate · Select to explore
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

function SelectedPanel() {
  const { view, structureId, patch, set } = useLab();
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

  return (
    <section
      key={region?.id ?? item?.id ?? 'none'}
      data-enter
      aria-live="polite"
      className="rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-72 lg:overflow-y-auto xl:w-80"
    >
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 rounded-t-[13px] border-b border-anatomy/10 bg-panel px-4 pb-3 pt-4">
        <h2 className="eyebrow">Selected region</h2>
        {ids.length > 0 && (
          <>
            <h3 className="mt-1.5 font-serif text-2xl font-light leading-tight">{region?.name ?? item!.name}</h3>
            <div className="mt-3 flex gap-2">
              {isolated ? (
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
                  patch({ selectedId: null, highlightIds: [], isolatedIds: null });
                  set({ structureId: null });
                }}
              >
                Clear
              </button>
            </div>
          </>
        )}
      </div>
      {ids.length === 0 ? (
        <p className="mt-3 text-[13px] leading-relaxed text-mute">Choose a structure from the list, or click the brain.</p>
      ) : (
        <>
          {hidden && <p className="mt-3 text-xs text-select">{hidden}</p>}
          {!solid && (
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

/** Everything known about the selection, and where to check it. */
function Details({ ids, about }: { ids: string[]; about?: string }) {
  const labels = [...new Set(ids.map(labelOf))];
  const single = labels.length === 1 ? PARTS[labels[0]] : undefined;
  const sources = [...new Set(labels.flatMap((label) => PARTS[label]?.sources ?? []))];
  const heading = 'eyebrow mb-1.5 mt-5';

  return (
    <div className="text-[13px] leading-relaxed">
      {single ? (
        <>
          <h4 className={heading}>What it is</h4>
          <p>{single.what}</p>
          <h4 className={heading}>Where it is</h4>
          <p className="text-mute">{single.where}</p>
          {single.functions.length > 0 && (
            <>
              <h4 className={heading}>What it does</h4>
              <ul className="list-disc space-y-1 pl-4 marker:text-select">
                {single.functions.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <>
          <h4 className={heading}>Overview</h4>
          <p>{about}</p>
          <h4 className={heading}>Parts and what they do</h4>
          <ul className="space-y-3">
            {labels.map((label) => (
              <li key={label} className="border-t border-anatomy/15 pt-2">
                <button className="text-left font-medium hover:text-accent" onClick={() => chooseRegion(ids.find((id) => labelOf(id) === label)!)}>
                  {describeRegion(label).name}
                </button>
                <p className="text-[12px] text-mute">{PARTS[label].functions.join(' · ')}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <details className="group mt-5 border-t border-anatomy/10 pt-3">
        <summary className="eyebrow cursor-pointer select-none">Research sources ({sources.length})</summary>
      <ul className="mt-3 space-y-2 text-[12px]">
        {sources.map((key) => {
          const source = SOURCES[key];
          return (
            <li key={key}>
              <a className="text-accent underline decoration-accent/30 hover:decoration-accent" href={`https://doi.org/${source.doi}`} target="_blank" rel="noreferrer">
                {source.title} ↗
              </a>
              <span className="block text-mute">
                {source.cite} · {source.journal}
              </span>
            </li>
          );
        })}
      </ul>
      </details>
      <p className="mt-3 text-[11px] text-mute">
        A plain-language summary for learning, not reviewed by a specialist. Functions involve networks, not one part alone.
      </p>
    </div>
  );
}
