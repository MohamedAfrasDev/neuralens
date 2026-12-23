/**
 * The conceptual relationships drawn over the brain. None is a traced fibre pathway, a measured
 * connection or a direction of information flow.
 */

/**
 * Where a broad area's node is placed: one representative parcel per hemisphere, named here so the
 * choice is visible. The node sits on that parcel's surface, nearest the middle of its bounding box.
 */
export const ANCHORS: Record<string, { parcel: string; deep: boolean; note: string }> = {
  prefrontal: { parcel: 'rostralmiddlefrontal', deep: false, note: 'Rostral middle frontal gyrus stands for dorsolateral prefrontal cortex.' },
  parietal: { parcel: 'superiorparietal', deep: false, note: 'Superior parietal cortex, one part of the parietal attention system.' },
  occipital: { parcel: 'lateraloccipital', deep: false, note: 'Lateral occipital cortex, one visual area among several.' },
  insula: { parcel: 'insula', deep: false, note: 'The whole insula parcel; the atlas does not separate its anterior part.' },
  acc: { parcel: 'caudalanteriorcingulate', deep: false, note: 'Caudal anterior cingulate parcel.' },
  'ventral-striatum': { parcel: 'accumbens_area', deep: true, note: 'Nucleus accumbens, the main part of the ventral striatum.' },
  striatum: { parcel: 'caudate', deep: true, note: 'Caudate, one part of the dorsal striatum.' },
  thalamus: { parcel: 'thalamus_proper', deep: true, note: 'Whole thalamus; its nuclei are not separated.' },
  hippocampus: { parcel: 'hippocampus', deep: true, note: 'Whole hippocampus.' },
  amygdala: { parcel: 'amygdala', deep: true, note: 'Whole amygdala.' },
  brainstem: { parcel: 'brain_stem', deep: true, note: 'Whole brainstem; arousal nuclei are not separated.' },
};

export interface Relation {
  from: string;
  to: string;
  label: string;
  meaning: string;
  claim: string;
  limit: string;
}

const r = (from: string, to: string, label: string, claim: string, meaning: string, limit: string): Relation =>
  ({ from, to, label, claim, meaning, limit });

export const RELATIONS = {
  salience: r('insula', 'acc', 'Flagging what matters', 'salience', 'Proposed to work together to mark an event as important.', 'A network model; the anterior insula is not separated here.'),
  value: r('ventral-striatum', 'prefrontal', 'Value and choice', 'reward-circuit', 'Parts of the reward circuit that relate expected value to decisions.', 'The reward circuit is about rewards in general, not feeds.'),
  looking: r('occipital', 'parietal', 'Seeing and attending', 'attention-systems', 'What is seen is prioritised by parietal attention systems.', 'A simplification of a wider attention network.'),
  habit: r('prefrontal', 'striatum', 'Goal and cue', 'habit', 'Deliberate and cued control of action.', 'A conceptual pairing, not a measured pathway.'),
  control: r('acc', 'prefrontal', 'Conflict and control', 'conflict', 'Noticing competing responses and adjusting control.', 'One account of anterior cingulate function.'),
  rules: r('prefrontal', 'parietal', 'Rules and attention', 'attention-systems', 'Holding a goal and directing attention to what it needs.', 'A network-level account.'),
  place: r('prefrontal', 'hippocampus', 'Finding your place', 'goal', 'The current goal and remembering what you were doing.', 'An illustrative link; not shown by the cited theory for interruptions.'),
  wake: r('brainstem', 'thalamus', 'Staying awake', 'sleep-review', 'Arousal systems that support staying alert.', 'Whole structures stand in for small nuclei.'),
  alert: r('thalamus', 'prefrontal', 'Alertness and control', 'sleep-review', 'Arousal and attention.', 'A conceptual link.'),
  emotion: r('prefrontal', 'amygdala', 'Regulating emotion', 'sleep-emotion', 'The coupling examined in one sleep-deprivation study.', 'One imaging study of acute sleep loss.'),
} satisfies Record<string, Relation>;

export type RelationId = keyof typeof RELATIONS;
