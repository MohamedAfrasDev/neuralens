'use client';

/** Walks one short story with the Scenario Lab's own graph functions, and lights the areas it is about. */
import { useEffect, useState } from 'react';
import { choose, current, rewind } from '@/lib/graph';
import { storyById } from '@/lib/lifestyle/stories';
import type { SystemId } from '@/lib/lifestyle/systems';
import type { VisualizationDefinition } from '@/lib/lifestyle/types';
import { SceneCard } from '../scene-card';
import { ClaimNote } from '../scenario-parts';
import { ReadAloud } from '../read-aloud';

export function StoryRunner({ id, onVisual }: { id: string; onVisual: (v: VisualizationDefinition | null) => void }) {
  const story = storyById(id)!;
  const [path, setPath] = useState([story.start]);
  const [said, setSaid] = useState<{ text: string; claim?: string } | null>(null);
  const node = current(story, path);
  useEffect(() => onVisual({ primary: node.primary as SystemId[], supporting: node.supporting as SystemId[], view: node.view }), [node, onVisual]);
  useEffect(() => () => onVisual(null), [onVisual]);
  const go = (next: string[], words: typeof said) => { setPath(next); setSaid(words); };
  const over = !node.choices.length;
  return (
    <section aria-label={`Story: ${story.name}`} className="border border-anatomy/20 p-3">
      <SceneCard key={`${node.id}-${path.length}`} scene={node.scene} />
      <div aria-live="polite" className="mt-3">
        {said && <p className="border-l-2 border-anatomy/30 pl-2.5 text-[13.5px] leading-snug">{said.text}</p>}
        <h2 className="mt-2 font-serif text-xl font-light leading-tight">{node.title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed">{node.text}</p>
        {[...new Set([...node.claims, ...(said?.claim ? [said.claim] : [])])].map((c) => <div key={c} className="mt-1"><ClaimNote id={c} hideText /></div>)}
      </div>
      {!over && (
        <div className="mt-3 space-y-1.5">
          <p className="text-[13.5px] font-medium">{node.choices.length > 1 ? 'What would you do?' : 'What happens next?'}</p>
          {node.choices.map((c, i) => <button key={c.label} className="chip w-full !text-left !text-[14px]" onClick={() => go(choose(story, path, i), { text: c.consequence, claim: c.claim })}>{c.label}</button>)}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {path.length > 1 && <button className="chip" onClick={() => go(rewind(path, path.length - 2), null)}>‹ Back</button>}
        {over && <button className="chip" onClick={() => go([story.start], null)}>Try another path</button>}
        <ReadAloud key={node.id} text={`${node.title} ${node.text}`} />
      </div>
      <p className="mt-2 text-[12px] text-mute">Step {path.length}. A made-up story. Your choices are not saved or judged.</p>
    </section>
  );
}
