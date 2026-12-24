/** How the 102 meshes are grouped for browsing, with short plain-language descriptions. */
import { describeRegion } from '@/engine/regions';

const cortex = (...names: string[]) => ['lh', 'rh'].flatMap((s) => names.map((n) => `dk_${s}_${n}`));
const paired = (...names: string[]) => ['left', 'right'].flatMap((s) => names.map((n) => `sub_${s}_${n}`));

export interface Structure {
  id: string;
  name: string;
  about: string;
  ids: string[];
}

export interface StructureGroup {
  title: string;
  items: Structure[];
}

const s = (id: string, name: string, about: string, ids: string[]): Structure => ({ id, name, about, ids });

/** Lobe assignment follows the common grouping of Desikan-Killiany parcels. */
export const GROUPS: StructureGroup[] = [
  {
    title: 'Cerebral cortex',
    items: [
      s('frontal', 'Frontal lobe', 'Involved in planning, decisions, voluntary movement and language production.',
        cortex('superiorfrontal', 'rostralmiddlefrontal', 'caudalmiddlefrontal', 'parsopercularis', 'parstriangularis', 'parsorbitalis', 'lateralorbitofrontal', 'medialorbitofrontal', 'precentral', 'paracentral', 'frontalpole')),
      s('parietal', 'Parietal lobe', 'Involved in touch, spatial awareness and directing attention.',
        cortex('superiorparietal', 'inferiorparietal', 'supramarginal', 'postcentral', 'precuneus')),
      s('temporal', 'Temporal lobe', 'Involved in hearing, language comprehension, object recognition and memory.',
        cortex('superiortemporal', 'middletemporal', 'inferiortemporal', 'bankssts', 'fusiform', 'transversetemporal', 'entorhinal', 'temporalpole', 'parahippocampal')),
      s('occipital', 'Occipital lobe', 'The main site of early visual processing.',
        cortex('lateraloccipital', 'lingual', 'cuneus', 'pericalcarine')),
      s('cingulate', 'Cingulate cortex', 'Involved in monitoring conflict and errors, emotion and self-related processing.',
        cortex('rostralanteriorcingulate', 'caudalanteriorcingulate', 'posteriorcingulate', 'isthmuscingulate')),
      s('insula', 'Insula', 'Involved in sensing the internal state of the body and in salience.', cortex('insula')),
    ],
  },
  {
    title: 'Functional areas',
    items: [
      s('prefrontal', 'Prefrontal cortex', 'Explore its involvement in attention, decision-making and executive functions.',
        cortex('superiorfrontal', 'rostralmiddlefrontal', 'caudalmiddlefrontal', 'parsopercularis', 'parstriangularis', 'parsorbitalis', 'lateralorbitofrontal', 'medialorbitofrontal', 'frontalpole')),
      s('acc', 'Anterior cingulate', 'Linked to noticing conflict between competing responses and adjusting control.',
        cortex('rostralanteriorcingulate', 'caudalanteriorcingulate')),
    ],
  },
  {
    title: 'Subcortical structures',
    items: [
      s('thalamus', 'Thalamus', 'A relay and coordination hub between the cortex and the rest of the nervous system.', paired('thalamus_proper')),
      s('hippocampus', 'Hippocampus', 'Essential for forming new episodic memories.', paired('hippocampus')),
      s('amygdala', 'Amygdala', 'Involved in detecting emotionally significant events.', paired('amygdala')),
      s('striatum', 'Dorsal striatum', 'Caudate and putamen. Involved in action selection and habit learning.', paired('caudate', 'putamen')),
      s('ventral-striatum', 'Ventral striatum', 'Involved in reward learning. Shown here by the nucleus accumbens.', paired('accumbens_area')),
      s('pallidum', 'Pallidum', 'Part of the basal ganglia circuits that regulate movement and motivation.', paired('pallidum')),
      s('ventral-dc', 'Ventral diencephalon', 'A region below the thalamus that contains the hypothalamus and neighbouring tissue.', paired('ventraldc')),
      s('callosum', 'Corpus callosum', 'The large fibre bridge between the two hemispheres.',
        ['anterior', 'mid_anterior', 'central', 'mid_posterior', 'posterior'].map((p) => `sub_cc_${p}`)),
      s('ventricles', 'Ventricles', 'Fluid-filled spaces that contain cerebrospinal fluid.',
        [...paired('lateral_ventricle', 'inf_lat_vent'), 'sub_3rd_ventricle', 'sub_4th_ventricle']),
    ],
  },
  {
    title: 'Hindbrain',
    items: [
      s('cerebellum', 'Cerebellum', 'Coordinates movement and timing, and also contributes to cognition.', paired('cerebellum_cortex', 'cerebellum_white_matter')),
      s('brainstem', 'Brainstem', 'Supports arousal, sleep-wake regulation and vital functions.', ['sub_brain_stem']),
    ],
  },
];

export const STRUCTURES = GROUPS.flatMap((g) => g.items);
export const structure = (id: string): Structure => STRUCTURES.find((x) => x.id === id)!;
export const idsOf = (...ids: string[]) => ids.flatMap((id) => structure(id).ids);

/** Description for one mesh: that of the first group containing it. */
export function aboutRegion(id: string): string {
  const group = STRUCTURES.find((x) => x.ids.includes(id));
  if (group) return `Part of the ${group.name.toLowerCase()}. ${group.about}`;
  return `${describeRegion(id).name}, as labelled in the source atlas.`;
}
