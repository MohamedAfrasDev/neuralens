'use client';

/** The one canvas and the one model. Everything else is HTML layered above it. */
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BrainEngine, viewPose, type Pose } from '@/engine/BrainEngine';
import { WHITE_MATTER, WHITE_MATTER_ID } from '@/engine/section';
import { DEFAULT_STATE, isolatedVolume, type ClipAxis, type ViewState } from '@/engine/state';
import { idsOf, structure } from '@/lib/anatomy';
import { SCENARIOS } from '@/lib/scenarios';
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

/** The story turns the brain one full revolution and lands on the explorer's default view. */
const HERO: Pose = { azimuth: -90, elevation: 8 };
const LANDING: Pose = { azimuth: viewPose('default').azimuth - 360, elevation: viewPose('default').elevation };

/** Pixels covered by each module's panels on desktop. */
function insets(module: Module, width: number): [number, number] {
  const wide = width >= 1280;
  if (module === 'explorer') return wide ? [288, 336] : [256, 304];
  if (module === 'scenarios') return wide ? [368, 288] : [304, 256];
  if (module === 'experiments') return [0, Math.min(460, width * 0.5)];
  return [0, Math.min(720, width * 0.6)];
}

function labFraming(module: Module, width: number, height: number, isolated = false) {
  if (width < 1024) {
    // The explorer's toolbar takes a second row under the header here.
    const top = module === 'explorer' ? 104 : 56;
    const free = height * 0.5 - top;
    return { x: 0, y: (top + free / 2) / height - 0.5, zoom: Math.min(1, free / Math.min(width, height)) };
  }
  const [left, right] = insets(module, width);
  const free = Math.min(width - left - right, height - 180);
  // An isolated piece is framed to fill the canvas, so pull back to clear the header and bottom bar.
  const zoom = Math.min(1, (free / Math.min(width, height)) * 1.1) * (isolated ? 0.78 : 1);
  return { x: (left - right) / 2 / width, y: 0, zoom };
}

export default function BrainStage() {
  const host = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BrainEngine | null>(null);
  const flight = useRef<gsap.core.Tween | null>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const frame = useRef({ x: 0, y: 0, zoom: 1 });
  const story = useRef({ p: 0, px: 0, py: 0 });
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);

  const { module, lab, view, scenarioId, stage, structureId, labRegion, regions, report } = useLab();

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const step = scenario.stages[stage];

  const effective = useMemo<ViewState>(() => {
    if (!lab) return DEFAULT_STATE;
    if (module === 'explorer') return view;
    const base = { ...DEFAULT_STATE, quality: view.quality };
    if (module === 'scenarios') return { ...base, cortexOpacity: 0.12, highlightIds: idsOf(...step.structures) };
    if (module === 'experiments') return labRegion ? { ...base, cortexOpacity: 0.15, highlightIds: labRegion.ids } : base;
    return { ...base, surfaceStyle: 'atlas' };
  }, [lab, module, view, step, labRegion]);

  const marked = (id: string) => structure(id);
  const callouts: { name: string; ids: string[] }[] = !lab
    ? []
    : module === 'scenarios'
      ? step.structures.map(marked)
      : module === 'experiments'
        ? labRegion
          ? [labRegion]
          : []
        : module === 'explorer' && structureId && view.highlightIds.length && !view.clip.axis
          ? [marked(structureId)]
          : [];
  const targets = useRef(new Map<string, string[]>());
  useEffect(() => {
    targets.current = new Map(callouts.map((c) => [c.name, c.ids]));
  });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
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
    engine.pulse = !reduced;
    engine.setInteractive(false);
    engine.onHover = (id, x, y) => setHover(id ? { id, x, y } : null);
    engine.onSection = (status, message) => set({ section: { status, message } });
    engine.onCut = (cut) => set({ cut });
    engine.onSelect = (id) => {
      const s = useLab.getState();
      // While isolated, a click on empty space keeps the selection so Show all stays reachable.
      if (s.module !== 'explorer' || (!id && s.view.isolatedIds)) return;
      s.patch({ selectedId: id === WHITE_MATTER_ID ? null : id, highlightIds: [] });
      s.set({ structureId: null });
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
          gsap.to(story.current, {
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
          duration: 1,
          ease: 'power3.inOut',
          onUpdate: () => engine.setPose(pose),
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

  // Scroll drives the camera until the laboratory opens.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !report) return;
    const state = story.current;
    const ease = gsap.parseEase('power2.inOut');
    const apply = () => {
      const { lab, module } = useLab.getState();
      // React detaches the ref before effect cleanup, so a last tick can arrive without it.
      if (!host.current) return;
      const { clientWidth: width, clientHeight: height } = host.current;
      if (lab && state.p > 0.999) {
        const f = frame.current;
        engine.setFraming(f.x, f.y, f.zoom);
        return;
      }
      const t = ease(gsap.utils.clamp(0, 1, (state.p - 0.14) / 0.72));
      const still = 1 - gsap.utils.clamp(0, 1, state.p / 0.3);
      engine.setPose({
        azimuth: gsap.utils.interpolate(HERO.azimuth, LANDING.azimuth, t) + state.px * 28 * still,
        elevation: gsap.utils.interpolate(HERO.elevation, LANDING.elevation, t) + state.py * 16 * still,
      });
      const to = labFraming(module, width, height);
      const hero = { x: 0, y: -0.1, zoom: width < height ? 1.05 : 0.95 };
      engine.setFraming(
        gsap.utils.interpolate(hero.x, to.x, t),
        gsap.utils.interpolate(hero.y, to.y, t),
        gsap.utils.interpolate(hero.zoom, to.zoom, t),
      );
    };
    const context = gsap.context(() => {
      gsap.to(state, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
      });
    });
    let last = '';
    const tick = () => {
      // Only touch the camera when an input changed, so it never fights the user in the lab.
      const f = frame.current;
      const { lab } = useLab.getState();
      const key = `${state.p}|${state.px}|${state.py}|${lab}|${f.x}|${f.y}|${f.zoom}|${window.innerWidth}x${window.innerHeight}`;
      if (key === last) return;
      last = key;
      apply();
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      context.revert();
    };
  }, [report]);

  const isolated = effective.isolatedIds !== null;

  // Panels change with the module, so the brain moves into the space left over.
  useEffect(() => {
    const place = (duration: number) => {
      if (!host.current) return;
      const { clientWidth, clientHeight } = host.current;
      gsap.to(frame.current, { ...labFraming(module, clientWidth, clientHeight, isolated), duration, ease: 'power3.inOut', overwrite: true });
    };
    place(lab ? 1 : 0);
    const resize = () => place(0.2);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [module, lab, isolated]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setInteractive(lab);
    // Facing a new cut wins over a camera flight that is still under way.
    if (effective.clip.axis) flight.current?.kill();
    engine.setState(effective);
  }, [effective, lab, report]);

  // Fly to the view that suits the current module or scenario stage.
  useEffect(() => {
    if (!report || !lab) return;
    if (module === 'explorer' && useLab.getState().view.clip.axis) return;
    window.dispatchEvent(new CustomEvent('brain:look', { detail: viewPose(module === 'scenarios' ? step.view : 'default') }));
  }, [module, step, lab, report]);

  // Callouts follow their structure on every rendered frame.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.onRender = () => {
      const side = engine.getPose().azimuth <= 0 ? /_(lh|left)_/ : /_(rh|right)_/;
      const placed: number[] = [];
      for (const [id, node] of labels.current) {
        const all = targets.current.get(id) ?? [];
        const near = all.filter((x) => side.test(x));
        const pool = near.length ? near : all;
        const point = engine.anchor(pool[Math.min(1, pool.length - 1)]);
        node.style.opacity = point ? '1' : '0';
        if (!point) continue;
        let y = point.y;
        while (placed.some((other) => Math.abs(other - y) < 30)) y += 30;
        placed.push(y);
        // The dot stays on the anatomy; only the label steps aside, with its leader line following.
        const dy = y - point.y;
        const [, leader, label] = node.children as unknown as HTMLElement[];
        node.style.transform = `translate(${point.x}px, ${point.y}px)`;
        leader.style.width = `${Math.hypot(28, dy)}px`;
        leader.style.rotate = `${Math.atan2(dy, 28)}rad`;
        label.style.translate = `0 ${dy}px`;
      }
    };
    return () => {
      engine.onRender = () => {};
    };
  }, [report]);

  const name = hover && [...regions, WHITE_MATTER].find((r) => r.id === hover.id)?.name;
  const clip = effective.clip;

  return (
    <>
      <div
        ref={host}
        className={`fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_42%,#d3d8e1_0%,#a3acbe_82%)] ${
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
            <span className="absolute -left-1 -top-1 size-2 rounded-full bg-[#c07f18] shadow-[0_0_14px_#c07f18]" />
            <span className="absolute left-0 top-0 h-px w-7 origin-left bg-select/70" />
            <span className="glass absolute left-7 -top-3 whitespace-nowrap !rounded-full px-3 py-1 text-[11.5px]">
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
      {lab && hover && name && (
        <div className="glass pointer-events-none fixed z-40 whitespace-nowrap px-2.5 py-1 text-xs" style={{ left: hover.x + 14, top: hover.y + 14 }}>
          {name}
        </div>
      )}
    </>
  );
}
