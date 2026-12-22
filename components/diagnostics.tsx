'use client';

import { useState } from 'react';
import type { Quality, TransparencyMode } from '@/engine/state';
import { useLab } from '@/lib/store';

interface Props {
  transparency: TransparencyMode;
  quality: Quality;
  onTransparency: (mode: TransparencyMode) => void;
  onQuality: (quality: Quality) => void;
}

/** Load figures and rendering options for testing on a given device. */
export function Diagnostics({ transparency, quality, onTransparency, onQuality }: Props) {
  const report = useLab((s) => s.report);
  const selected = useLab((s) => s.view.selectedId);
  const [result, setResult] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const field = 'mt-1 w-full rounded-lg border border-anatomy/10 bg-ink px-2 py-1.5';

  async function run() {
    setRunning(true);
    const { engine } = useLab.getState();
    const orbit = await engine?.benchmark();
    const sweep = await engine?.benchmarkSlicing();
    setResult(
      [
        orbit && `Orbit ${orbit.fps.toFixed(0)} FPS, p95 ${orbit.p95FrameMs.toFixed(1)} ms, ${orbit.drawCalls} draw calls`,
        sweep && `Slice sweep ${sweep.fps.toFixed(0)} FPS, rejected contours ${sweep.rejected}`,
      ]
        .filter(Boolean)
        .join(' · '),
    );
    setRunning(false);
  }

  return (
    <details className="text-[12.5px]">
      <summary className="cursor-pointer text-mute">Diagnostics</summary>
      {report && (
        <p className="mt-2 tabular-nums text-mute">
          {report.meshCount}/{report.expectedCount} regions · {(report.bytes / 1e6).toFixed(2)} MB ·{' '}
          {report.triangles.toLocaleString()} triangles · decode {report.decodeMs.toFixed(0)} ms
        </p>
      )}
      <p className="mt-1 break-all text-mute">
        Selected mesh: <code>{selected ?? 'none'}</code>
      </p>
      <label className="mt-2 block">
        Ghost transparency
        <select className={field} value={transparency} onChange={(e) => onTransparency(e.target.value as TransparencyMode)}>
          <option value="single-layer">Single layer (depth pre-pass)</option>
          <option value="blended">Sorted alpha blend</option>
        </select>
      </label>
      <label className="mt-2 block">
        Quality
        <select className={field} value={quality} onChange={(e) => onQuality(e.target.value as Quality)}>
          <option value="auto">Auto</option>
          <option value="high">High</option>
          <option value="low">Low (1x pixels, 512 px section)</option>
        </select>
      </label>
      <button className="chip mt-2 w-full" onClick={run} disabled={!report || running}>
        {running ? 'Measuring…' : 'Run frame-rate test'}
      </button>
      {result && <p className="mt-2 text-mute">{result}</p>}
    </details>
  );
}
