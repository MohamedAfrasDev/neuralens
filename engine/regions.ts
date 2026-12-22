import type { Hemisphere, RegionInfo } from './state';

/** Readable names for source labels. Unlisted labels fall back to the cleaned source label. */
const NAMES: Record<string, string> = {
  bankssts: 'Banks of superior temporal sulcus',
  caudalanteriorcingulate: 'Caudal anterior cingulate',
  caudalmiddlefrontal: 'Caudal middle frontal',
  cuneus: 'Cuneus',
  entorhinal: 'Entorhinal cortex',
  frontalpole: 'Frontal pole',
  fusiform: 'Fusiform gyrus',
  inferiorparietal: 'Inferior parietal',
  inferiortemporal: 'Inferior temporal',
  insula: 'Insula',
  isthmuscingulate: 'Isthmus of cingulate',
  lateraloccipital: 'Lateral occipital',
  lateralorbitofrontal: 'Lateral orbitofrontal',
  lingual: 'Lingual gyrus',
  medialorbitofrontal: 'Medial orbitofrontal',
  middletemporal: 'Middle temporal',
  paracentral: 'Paracentral lobule',
  parahippocampal: 'Parahippocampal gyrus',
  parsopercularis: 'Pars opercularis',
  parsorbitalis: 'Pars orbitalis',
  parstriangularis: 'Pars triangularis',
  pericalcarine: 'Pericalcarine cortex',
  postcentral: 'Postcentral gyrus',
  posteriorcingulate: 'Posterior cingulate',
  precentral: 'Precentral gyrus',
  precuneus: 'Precuneus',
  rostralanteriorcingulate: 'Rostral anterior cingulate',
  rostralmiddlefrontal: 'Rostral middle frontal',
  superiorfrontal: 'Superior frontal',
  superiorparietal: 'Superior parietal',
  superiortemporal: 'Superior temporal',
  supramarginal: 'Supramarginal gyrus',
  temporalpole: 'Temporal pole',
  transversetemporal: 'Transverse temporal',
  unknown: 'Unlabelled surface (atlas "unknown")',
  '3rd_ventricle': 'Third ventricle',
  '4th_ventricle': 'Fourth ventricle',
  brain_stem: 'Brain stem',
  cc_anterior: 'Corpus callosum, anterior',
  cc_central: 'Corpus callosum, central',
  cc_mid_anterior: 'Corpus callosum, mid-anterior',
  cc_mid_posterior: 'Corpus callosum, mid-posterior',
  cc_posterior: 'Corpus callosum, posterior',
  accumbens_area: 'Accumbens area',
  amygdala: 'Amygdala',
  caudate: 'Caudate',
  cerebellum_cortex: 'Cerebellar cortex',
  cerebellum_white_matter: 'Cerebellar white matter',
  hippocampus: 'Hippocampus',
  inf_lat_vent: 'Inferior lateral ventricle',
  lateral_ventricle: 'Lateral ventricle',
  pallidum: 'Pallidum',
  putamen: 'Putamen',
  thalamus_proper: 'Thalamus',
  ventraldc: 'Ventral diencephalon',
};

export function describeRegion(id: string): RegionInfo {
  const group = id.startsWith('dk_') ? 'cortex' : 'subcortical';
  let label = id.replace(/^(dk|sub)_/, '');
  let hemisphere: Hemisphere = 'midline';
  const side = label.match(/^(lh|rh|left|right)_/);
  if (side) {
    hemisphere = side[1] === 'lh' || side[1] === 'left' ? 'left' : 'right';
    label = label.slice(side[0].length);
  }
  const base = NAMES[label] ?? label.replace(/_/g, ' ');
  const prefix = hemisphere === 'midline' ? '' : hemisphere === 'left' ? 'Left ' : 'Right ';
  const name = prefix ? prefix + base.charAt(0).toLowerCase() + base.slice(1) : base;
  return { id, name, group, hemisphere };
}

export function searchRegions(regions: readonly RegionInfo[], query: string): RegionInfo[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return regions
    .filter((r) => {
      const hay = `${r.name} ${r.id} ${r.group}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
