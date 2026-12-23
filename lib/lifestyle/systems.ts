/**
 * Brain systems the Lifestyle Lab talks about, each tied to parts of the one atlas model. Where the
 * atlas has no such part, the note says what stands in for it.
 */
const cortex = (...names: string[]) => names.flatMap((n) => [`dk_lh_${n}`, `dk_rh_${n}`]);
const deep = (...names: string[]) => names.flatMap((n) => [`sub_left_${n}`, `sub_right_${n}`]);

export interface BrainSystem {
  /** Plain words, shown on the brain. */
  tag: string;
  name: string;
  role: string;
  ids: string[];
  deep?: boolean;
  /** What the model cannot separate. */
  note?: string;
}

const s = (tag: string, name: string, role: string, ids: string[], more: Partial<BrainSystem> = {}): BrainSystem => ({ tag, name, role, ids, ...more });

export const BRAIN_SYSTEMS = {
  motor: s('Sending the move', 'Primary motor cortex', 'Sends signals for movements you choose.', cortex('precentral', 'paracentral')),
  touch: s('Feeling the body', 'Primary somatosensory cortex', 'Receives touch and body-position signals.', cortex('postcentral')),
  balance: s('Balance and timing', 'Cerebellum', 'Helps with balance, timing and smooth movement.', deep('cerebellum_cortex'), { deep: true }),
  habits: s('Practised actions', 'Dorsal striatum', 'Helps choose actions and build habits.', deep('caudate', 'putamen'), { deep: true }),
  goals: s('Holding a goal', 'Lateral prefrontal cortex', 'Helps keep a goal and its rules in mind.', cortex('rostralmiddlefrontal')),
  clashes: s('Noticing a clash', 'Anterior cingulate cortex', 'Helps notice when things pull in different ways.', cortex('caudalanteriorcingulate')),
  attention: s('Pointing attention', 'Superior parietal cortex', 'Helps point attention where it is needed.', cortex('superiorparietal')),
  memory: s('New memories', 'Hippocampus', 'Helps form new memories of facts and events.', deep('hippocampus'), { deep: true }),
  seeing: s('Seeing', 'Occipital visual cortex', 'Works on what the eyes send.', cortex('lateraloccipital', 'pericalcarine')),
  reading: s('Recognising words', 'Fusiform gyrus', 'Helps recognise written words and faces.', cortex('fusiform'), { note: 'The word-sensitive area is a small part of the left fusiform gyrus; the model shows the whole gyrus on both sides.' }),
  hearing: s('Hearing', 'Superior temporal cortex', 'Helps make sense of sounds and speech.', cortex('superiortemporal', 'transversetemporal')),
  speech: s('Putting words together', 'Inferior frontal gyrus', 'Helps with speaking and sentence structure.', cortex('parsopercularis', 'parstriangularis'), { note: 'Grammar relies mostly on the left side; both sides are shown.' }),
  body: s('Body signals', 'Insula', 'Brings signals from inside the body into awareness.', cortex('insula'), { deep: true }),
  feelings: s('What matters', 'Amygdala', 'Helps react to events that feel important.', deep('amygdala'), { deep: true }),
  clock: s('Body clock and thirst', 'Ventral diencephalon', 'Contains the hypothalamus, which helps with daily timing, thirst and stress responses.', deep('ventraldc'), { deep: true, note: 'This part of the atlas holds the hypothalamus together with other tissue. The hypothalamus is only a small piece of it.' }),
  awake: s('Staying awake', 'Brain stem', 'Helps control waking, breathing and heartbeat.', ['sub_brain_stem'], { deep: true, note: 'The cell groups for waking are too small to show separately.' }),
  relay: s('Passing signals on', 'Thalamus', 'Passes most sense signals on and supports alertness.', deep('thalamus_proper'), { deep: true }),
  reward: s('Learning what to seek', 'Nucleus accumbens', 'Takes part in learning what is worth seeking.', deep('accumbens_area'), { deep: true }),
  people: s('Thinking about others', 'Inferior parietal cortex', 'Often active when people think about what others think.', cortex('inferiorparietal'), { note: 'Stands for the area where temporal and parietal lobes meet, which this atlas does not mark.' }),
  self: s('Minds and plans', 'Superior frontal cortex', 'Includes part of the area used when thinking about people.', cortex('superiorfrontal'), { note: 'The medial prefrontal area is only part of this region.' }),
} satisfies Record<string, BrainSystem>;

export type SystemId = keyof typeof BRAIN_SYSTEMS;
export const system = (id: SystemId): BrainSystem => BRAIN_SYSTEMS[id];
