'use client';

/** The one canvas and the one model. Everything else is HTML layered above it. */
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { BrainEngine, viewPose, type Pose } from '@/engine/BrainEngine';
import { WHITE_MATTER, WHITE_MATTER_ID } from '@/engine/section';
import { DEFAULT_STATE, isolatedVolume, type ClipAxis, type ViewState } from '@/engine/state';
import { idsOf, structure } from '@/lib/anatomy';
import { COMPARISONS } from '@/lib/compare';
import { current, nodeAt, validPath } from '@/lib/graph';
import { AREAS } from '@/lib/plain';
import { SYSTEMS } from '@/lib/systems';
import { framing, freeArea, placeLabels, type Dock } from '@/lib/layout';
import { functionById } from '@/lib/functions';
import { CHAPTERS, HABIT_GROUPS, chapterFraming, chapterPose, chapterView, cutPosition, story } from '@/lib/story';
import { ANCHORS, RELATIONS } from '@/lib/relations';
import { labelOf } from '@/lib/part-info';
import { scenarioById } from '@/lib/scenarios';
import { useLab, type Module } from '@/lib/store';

const ASSETS = {
  modelUrl: '/assets/brain.glb',
  manifestUrl: '/assets/brain-regions.json',
  dracoPath: '/draco/',
  sectionPath: '/assets/section/',
};

/** What the camera sees when facing the cut, per axis and direction. */
const FACING: Record<ClipAxis, [string, string]> = {
  sagittal: ['Seen from the right · anterior is screen-right', 'Seen from the left · anterior is screen-left'],
  coronal: ['Seen from the front · patient right is screen-left', 'Seen from behind · patient right is screen-right'],
  axial: ['Seen from above · patient right is screen-right', 'Seen from below · patient right is screen-left'],
};

/** The explorer's side panels and bars are fixed sizes, so its framing is worked out from them. */
function explorerFraming(width: number, height: number, isolated: boolean) {
  if (width < 1024) {
    // The explorer's toolbar takes a second row under the header here.
    const top = 104;
    const free = height * 0.5 - top;
    return { x: 0, y: (top + free / 2) / height - 0.5, zoom: Math.min(1, free / Math.min(width, height)) };
  }
  const [left, right] = width >= 1280 ? [288, 336] : [256, 304];
  const free = Math.min(width - left - right, height - 180);
  // An isolated piece is framed to fill the canvas, so pull back to clear the header and bottom bar.
  const zoom = Math.min(1, (free / Math.min(width, height)) * 1.1) * (isolated ? 0.78 : 1);
  return { x: (left - right) / 2 / width, y: 0, zoom };
}

/** The window minus whatever panels are marked as covering it. Offsets ignore entrance animations. */
function openArea(width: number, height: number) {
  // Below this width the panels are a sheet over the lower half of the screen.
  if (width < 1024) return { left: 0, top: 56, right: width, bottom: height * (height <= 520 ? 0.25 : 0.5) };
  const panels = [...document.querySelectorAll<HTMLElement>('[data-dock]')].map((el) => ({
    dock: el.dataset.dock as Dock,
    box: { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight },
  }));
  return freeArea(width, height, width < 768 ? 56 : 64, panels);
}

function labFraming(module: Module, width: number, height: number, isolated = false) {
  return module === 'explorer' ? explorerFraming(width, height, isolated) : framing(openArea(width, height), width, height);
}

export default function BrainStage() {
  const host = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BrainEngine | null>(null);
  const flight = useRef<gsap.core.Tween | null>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const frame = useRef({ x: 0, y: 0, zoom: 1 });
  const area = useRef({ left: 0, top: 56, right: 9999, bottom: 9999 });
  const cutRef = useRef<number | null>(null);
  const [cutAt, setCutAt] = useState<number | null>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);

  const { module, lab, view, scenarioId, structureId, labBrain, regions, report, testing } = useLab();
  const { mode, inspectId, network, activeLink, cortex, timeline, slots, paths, ownPatterns, system } = useLab();
  const { chapter, preview, func, explore } = useLab();
  const { lifePage, lifeLook, lifeMarks } = useLab();
  const sectionReady = useLab((s) => s.section.status === 'ready');

  const scenario = scenarioById(scenarioId);
  const node = current(scenario, validPath(scenario, paths[scenarioId]));
  const understanding = module === 'scenarios' && mode === 'understand';
  const living = module === 'lifestyle';
  const comparing = lab && ((module === 'scenarios' && mode === 'compare') || (living && lifePage === 'compare'));
  // The Lifestyle Lab explains things on the brain the same way the Cognitive Lab does.
  const experimenting = living || module === 'experiments' || (module === 'scenarios' && mode === 'experiment');
  // What each side is doing at this point of the session, as a string so scrubbing only repaints on change.
  const moment = (side: 'a' | 'b') => {
    const path = validPath(scenario, ownPatterns[scenarioId]?.[side] ?? scenario.patterns[side].path);
    return nodeAt(scenario, path, timeline.position).node.id;
  };
  const sessionA = moment('a');
  const sessionB = moment('b');
  const marks = useMemo(() => {
    if (living && lifeMarks) return lifeMarks;
    const of = (id: string) => {
      if (timeline.view === 'days') return { primary: idsOf(...(system ? SYSTEMS[system].ids : COMPARISONS[scenarioId].reference)), supporting: [] };
      const at = scenario.nodes.find((n) => n.id === id)!;
      return { primary: idsOf(...at.primary), supporting: idsOf(...at.supporting) };
    };
    return { a: of(sessionA), b: of(sessionB) };
  }, [scenario, scenarioId, timeline.view, sessionA, sessionB, system, living, lifeMarks]);
  // The relationships on screen: the current moment's in a scenario, the step's in the lab.
  const relations = understanding && network ? node.relations : experimenting ? (labBrain?.relations ?? []) : [];
  const relationKey = relations.join(',');
  const look = understanding ? node.view : comparing ? 'left' : experimenting ? (labBrain?.view ?? 'default') : 'default';

  const effective = useMemo<ViewState>(() => {
    if (!lab) {
      const shown = chapterView(chapter, preview);
      const cutting = cutAt !== null && sectionReady;
      return cutting ? { ...shown, shadeInside: true, clip: { axis: 'sagittal', position: cutAt, flip: false } } : shown;
    }
    if (module === 'explorer') return view;
    // Lessons ghost and highlight open parcels, where dark inner faces read as stains.
    const base = { ...DEFAULT_STATE, quality: view.quality, shadeInside: false };
    if (understanding) {
      // Reading about a relationship brings its two ends forward and steps the rest back.
      const ends = activeLink && node.relations.includes(activeLink) ? [RELATIONS[activeLink].from, RELATIONS[activeLink].to] : null;
      const primary = ends ?? node.primary;
      const supporting = ends ? [...node.primary, ...node.supporting].filter((id) => !ends.includes(id)) : node.supporting;
      return { ...base, cortexOpacity: cortex, highlightIds: idsOf(...primary), supportIds: idsOf(...supporting), selectedId: inspectId };
    }
    if (comparing) return base;
    if (living) {
      const { cut, atlas, opacity } = lifeLook;
      return {
        ...base,
        highlightIds: cut || atlas ? [] : (labBrain?.primary ?? []),
        supportIds: cut || atlas ? [] : (labBrain?.supporting ?? []),
        cortexOpacity: cut ? 1 : (opacity ?? labBrain?.opacity ?? 1),
        surfaceStyle: atlas ? 'atlas' : 'anatomical',
        ...(cut && { clip: { axis: 'sagittal', position: 0.5, flip: false }, sectionStyle: atlas ? 'regions' : 'blend', shadeInside: true }),
      };
    }
    if (experimenting) return labBrain ? { ...base, cortexOpacity: 0.15, highlightIds: labBrain.primary, supportIds: labBrain.supporting } : base;
    return base;
  }, [lab, module, view, node, labBrain, understanding, experimenting, comparing, living, lifeLook, cortex, inspectId, activeLink, chapter, preview, cutAt, sectionReady]);

  const science = useLab((s) => s.science);
  const marked = (id: string) => structure(id);
  const callouts: { name: string; ids: string[] }[] = !lab
    ? CHAPTERS[chapter] === 'habit'
      ? HABIT_GROUPS.map((g) => ({ name: g.tag, ids: g.ids }))
      : CHAPTERS[chapter] === 'parts' && preview
        ? functionById(preview).groups.map((g) => ({ name: g.tag, ids: g.ids }))
        : CHAPTERS[chapter] === 'inside' && effective.clip.axis
          ? [{ name: 'Corpus callosum', ids: ['sub_cc_central'] }, { name: 'Brain stem', ids: ['sub_brain_stem'] }]
          : []
    : understanding
      ? [
          // The selected region comes first, so it wins the space.
          ...(inspectId ? [{ name: regions.find((r) => r.id === inspectId)?.name ?? labelOf(inspectId), ids: [inspectId] }] : []),
          // Plain words by default; anatomical names in science mode.
          ...node.primary.map((id) => (science ? marked(id) : { name: AREAS[id].tag, ids: marked(id).ids })),
        ]
      : experimenting
        ? comparing || (living && (!lifeLook.labels || lifeLook.cut))
          ? []
          : (labBrain?.labels ?? [])
        : module === 'explorer' && view.highlightIds.length && !view.clip.axis
          ? explore === 'function' && func && !structureId && !view.selectedId
            ? functionById(func).groups.map((g) => ({ name: science ? g.name : g.tag, ids: g.ids }))
            : structureId
              ? [marked(structureId)]
              : []
          : [];
  const targets = useRef(new Map<string, string[]>());
  const shownRef = useRef<ViewState>(DEFAULT_STATE);
  useEffect(() => {
    targets.current = new Map(callouts.map((c) => [c.name, c.ids]));
  });

  useEffect(() => {
    const { set } = useLab.getState();
    let engine: BrainEngine;
    try {
      engine = new BrainEngine(host.current!);
    } catch (e) {
      set({ error: `WebGL is unavailable: ${(e as Error).message}` });
      return;
    }
    engineRef.current = engine;
    set({ engine });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    engine.animate = !reduced;
    engine.setInteractive(false);
    engine.onHover = (id, x, y) => setHover(id ? { id, x, y } : null);
    engine.onSection = (status, message) => set({ section: { status, message } });
    engine.onCut = (cut) => set({ cut });
    engine.onSelect = (id) => {
      const s = useLab.getState();
      // While isolated, a click on empty space keeps the selection so Show all stays reachable.
      if (s.module === 'scenarios') return s.set({ inspectId: id });
      if (s.module !== 'explorer' || (!id && s.view.isolatedIds)) return;
      s.patch({ selectedId: id === WHITE_MATTER_ID ? null : id, highlightIds: [] });
      s.set(id ? { structureId: null } : { structureId: null, func: null });
    };
    // A volume that fails to load must not leave the open patch looking like an isolated solid.
    engine.onVolumeError = (id) => {
      const s = useLab.getState();
      if (s.view.isolatedIds?.[0] === id) s.patch({ focus: true });
    };
    engine
      .load(ASSETS, (status) => set({ status }))
      .then((r) => set({ report: r, regions: engine.getRegions() }))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') set({ error: e.message });
      });

    const abort = new AbortController();
    if (!reduced) {
      window.addEventListener(
        'pointermove',
        (e) => {
          if (useLab.getState().lab || e.pointerType !== 'mouse') return;
          gsap.to(story, {
            px: e.clientX / window.innerWidth - 0.5,
            py: e.clientY / window.innerHeight - 0.5,
            duration: 0.9,
            overwrite: 'auto',
          });
        },
        { signal: abort.signal },
      );
    }
    host.current!.addEventListener('pointerdown', () => flight.current?.kill(), { signal: abort.signal });
    // View buttons in the panels ask for a pose; the camera flies there.
    window.addEventListener(
      'brain:look',
      (e) => {
        const to = (e as CustomEvent<Pose>).detail;
        const pose = engine.getPose();
        const turn = ((to.azimuth - pose.azimuth + 540) % 360) - 180;
        flight.current?.kill();
        flight.current = gsap.to(pose, {
          azimuth: pose.azimuth + turn,
          elevation: to.elevation,
          ease: 'power3.inOut',
          range: 1,
          onUpdate: () => engine.setPose(pose),
          duration: reduced ? 0 : 1,
        });
      },
      { signal: abort.signal },
    );

    return () => {
      abort.abort();
      flight.current?.kill();
      engine.dispose();
      engineRef.current = null;
      set({ engine: null, report: null, regions: [] });
    };
  }, []);

  // The story drives the camera until the laboratory opens.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !report) return;
    const ease = gsap.parseEase('power2.inOut');
    const apply = () => {
      const { lab, module, preview, view } = useLab.getState();
      // React detaches the ref before effect cleanup, so a last tick can arrive without it.
      if (!host.current) return;
      const { clientWidth: width, clientHeight: height } = host.current;
      if (lab) {
        const f = frame.current;
        engine.setFraming(f.x, f.y, f.zoom);
        return;
      }
      const from = Math.min(CHAPTERS.length - 2, Math.floor(story.s));
      const t = ease(story.s - from);
      const last = CHAPTERS.length - 1;
      const at = (i: number) => ({
        pose: chapterPose(i, viewPose('default'), preview),
        frame: i === last ? labFraming(module, width, height, view.isolatedIds !== null) : chapterFraming(i, width, height),
      });
      const a = at(from), b = at(from + 1);
      const mix = gsap.utils.interpolate;
      // The shorter way round.
      const turn = ((b.pose.azimuth - a.pose.azimuth + 540) % 360) - 180;
      const still = 1 - gsap.utils.clamp(0, 1, story.s / 0.5);
      // A camera flight from a button press has finished its job once the story moves the camera.
      flight.current?.kill();
      engine.setPose({
        azimuth: a.pose.azimuth + turn * t + story.px * 16 * still,
        elevation: mix(a.pose.elevation, b.pose.elevation, t) + story.py * 10 * still,
      });
      engine.setFraming(mix(a.frame.x, b.frame.x, t), mix(a.frame.y, b.frame.y, t), mix(a.frame.zoom, b.frame.zoom, t));
      // Labels may go anywhere the brain can be.
      area.current = { left: 0, top: 64, right: width, bottom: width < 1024 ? height * 0.46 : height };
    };
    let last = '';
    const tick = () => {
      // Only touch the camera when an input changed, so it never fights the user in the lab.
      const f = frame.current;
      const { lab, preview, section, cut } = useLab.getState();
      const clip = lab ? null : cutPosition(story.s);
      if (!lab && story.s > 1.6 && story.s < 4) engine.preloadSection();
      // Never a hollow surface clip: the plane waits until the capped section has loaded.
      const usable = section.status === 'ready' ? clip : null;
      if (usable !== cutRef.current) {
        cutRef.current = usable;
        setCutAt(usable);
      }
      const key = `${story.s}|${story.px}|${story.py}|${lab}|${preview}|${cut.length}|${f.x}|${f.y}|${f.zoom}|${window.innerWidth}x${window.innerHeight}`;
      if (key === last) return;
      last = key;
      apply();
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [report]);

  const isolated = effective.isolatedIds !== null;

  // Panels change with the module and resize with the window, so the brain is refitted to what is left.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let pending = 0;
    const place = (duration: number) => {
      const { clientWidth, clientHeight } = element;
      if (lab) area.current = module === 'explorer' ? { left: 0, top: 56, right: clientWidth, bottom: clientHeight } : openArea(clientWidth, clientHeight);
      gsap.to(frame.current, { ...labFraming(module, clientWidth, clientHeight, isolated), duration, ease: 'power3.inOut', overwrite: true });
    };
    const soon = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => place(0.35));
    };
    const sizes = new ResizeObserver(soon);
    const watch = () => {
      sizes.disconnect();
      sizes.observe(element);
      for (const panel of document.querySelectorAll('[data-dock]')) sizes.observe(panel);
      soon();
    };
    // Panels are replaced when the mode or scenario changes.
    const contents = new MutationObserver((changes) => {
      if (changes.some((c) => [...c.addedNodes, ...c.removedNodes].some((n) => n instanceof Element && (n.matches('[data-dock]') || n.querySelector('[data-dock]'))))) watch();
    });
    contents.observe(document.body, { childList: true, subtree: true });
    place(lab ? 1 : 0);
    watch();
    return () => {
      cancelAnimationFrame(pending);
      sizes.disconnect();
      contents.disconnect();
    };
  }, [module, lab, isolated, mode, report, lifePage]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setInteractive(lab);
    // Facing a new cut wins over a camera flight that is still under way.
    if (effective.clip.axis) flight.current?.kill();
    const from = shownRef.current.cortexOpacity;
    const show = (state: ViewState) => {
      shownRef.current = state;
      engine.setState(state);
    };
    // Between chapters the outer surface fades and does not pop. Turning a cut is left to the engine.
    if (lab || !engine.animate || from === effective.cortexOpacity || effective.clip.axis) {
      show(effective);
      return;
    }
    const fade = { opacity: from };
    const tween = gsap.to(fade, {
      opacity: effective.cortexOpacity,
      duration: 0.5,
      ease: 'power1.inOut',
      onUpdate: () => show({ ...effective, cortexOpacity: fade.opacity }),
    });
    return () => void tween.kill();
  }, [effective, lab, report]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !report) return;
    // Days show one shared reference brain; a session shows both sides.
    const ready = slots.a && ((timeline.view === 'days' && !living) || slots.b);
    engine.setCompare(comparing && ready ? { slots, marks, selectedId: living ? null : inspectId, linked: timeline.linked } : null);
  }, [report, comparing, slots, marks, inspectId, timeline.linked, timeline.view, living]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !report) return;
    const ids = lab && relationKey ? (relationKey.split(',') as (keyof typeof RELATIONS)[]) : [];
    engine.setNetwork(
      ids.map((id) => ({
        from: ANCHORS[RELATIONS[id].from].parcel,
        to: ANCHORS[RELATIONS[id].to].parcel,
        active: activeLink === id,
        quiet: activeLink !== null && ids.includes(activeLink) && activeLink !== id,
      })),
      look === 'right' ? 'right' : 'left',
    );
  }, [report, lab, relationKey, activeLink, look]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.paused = testing;
  }, [testing, report]);

  // Fly to the view that suits the current module or moment.
  useEffect(() => {
    if (!report || !lab) return;
    if (module === 'explorer' && useLab.getState().view.clip.axis) return;
    if (module === 'lifestyle' && lifeLook.cut) return;
    const chosen = module === 'explorer' && explore === 'function' && func ? functionById(func).view : null;
    window.dispatchEvent(new CustomEvent('brain:look', { detail: chosen ?? (typeof look === 'string' ? viewPose(look) : look) }));
  }, [module, node, lab, report, look, func, explore, lifeLook.cut]);

  // Callouts follow their structure on every rendered frame.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.onRender = () => {
      const pose = engine.getPose();
      const side = pose.azimuth <= 0 ? /_(lh|left)_/ : /_(rh|right)_/;
      // Zoomed far out, labels would be larger than the structures they name.
      const far = (pose.range ?? 1) > 1.9;
      const entries = [...targets.current].flatMap(([id, ids]) => {
        const node = labels.current.get(id);
        if (!node) return [];
        const near = ids.filter((x) => side.test(x));
        const pool = near.length ? near : ids;
        const point = far ? null : engine.anchor(pool[Math.min(1, pool.length - 1)]);
        const label = node.children[2] as HTMLElement;
        return [{ node, point: point && { ...point, width: label.offsetWidth } }];
      });
      const spots = placeLabels(
        entries.map((e) => e.point),
        area.current,
      );
      entries.forEach(({ node }, i) => {
        const spot = spots[i];
        node.style.opacity = spot ? '1' : '0';
        if (!spot) return;
        // The dot stays on the anatomy; only the label steps aside, with its leader line following.
        const [, leader, label] = node.children as unknown as HTMLElement[];
        node.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        leader.style.width = `${Math.hypot(spot.dx, spot.dy)}px`;
        leader.style.rotate = `${Math.atan2(spot.dy, spot.dx)}rad`;
        label.style.translate = `${spot.dx > 0 ? 0 : spot.dx * 2 - label.offsetWidth}px ${spot.dy}px`;
      });
    };
    return () => {
      engine.onRender = () => {};
    };
  }, [report]);

  const name = hover && [...regions, WHITE_MATTER].find((r) => r.id === hover.id)?.name;
  const clip = effective.clip;

  const shownNames = callouts.map((c) => c.name).join(', ');

  return (
    <>
      <div aria-hidden className="fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_42%,#e4e2dc_0%,#c6c3bb_88%)]" />
      {/* White paper behind the first two chapters. It scrolls with them, under the brain, so the brain is never
          cut by an edge. Heights follow the sections in story.tsx: 100svh, then 170svh. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[270svh]">
        <div className="absolute inset-x-0 top-[44svh] h-[31svh] bg-gradient-to-t from-ink via-ink/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-[34svh] top-[75svh] bg-ink" />
        <div className="absolute inset-x-0 bottom-0 h-[34svh] bg-gradient-to-b from-ink to-transparent" />
      </div>
      {/* Evening light for the 24-hour explorer, which sets --night. */}
      <div aria-hidden className="fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_42%,#cfd3dc_0%,#a3acc0_88%)]" style={{ opacity: 'var(--night, 0)' }} />
      <div
        ref={host}
        role="img"
        aria-label={shownNames ? `3D model of a human brain. Marked: ${shownNames}.` : '3D model of a human brain.'}
        className={`fixed inset-0 z-0 ${
          lab ? '' : 'pointer-events-none'
        }`}
      />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
        {callouts.map(({ name: id }) => (
          <div
            key={id}
            ref={(node) => {
              if (node) labels.current.set(id, node);
              return () => void labels.current.delete(id);
            }}
            className="absolute left-0 top-0 opacity-0 transition-opacity"
          >
            <span className="absolute -left-[3px] -top-[3px] size-1.5 rounded-full bg-anatomy" />
            <span className="absolute left-0 top-0 h-px w-7 origin-left bg-anatomy/60" />
            <span className="glass absolute left-7 -top-3.5 whitespace-nowrap px-2.5 py-0.5 font-serif text-[14px] italic">
              {id}
            </span>
          </div>
        ))}
      </div>
      {lab && clip.axis && !isolatedVolume(effective) && (
        <p className="glass pointer-events-none fixed left-1/2 top-16 z-10 w-max max-w-[92vw] -translate-x-1/2 px-3 py-1.5 text-center text-xs">
          <strong className="capitalize">{clip.axis} section</strong>
          <span className="block text-mute">{FACING[clip.axis][clip.flip ? 1 : 0]}</span>
        </p>
      )}
      {lab && hover && name && !callouts.some((c) => c.name === name) && (
        <div className="glass pointer-events-none fixed z-40 whitespace-nowrap px-2.5 py-1 text-xs" style={{ left: Math.min(hover.x + 14, window.innerWidth - 180), top: Math.min(hover.y + 14, window.innerHeight - 40) }}>
          {name}
        </div>
      )}
    </>
  );
}
