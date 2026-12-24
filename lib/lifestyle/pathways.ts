/**
 * Where each kind of nutrient goes. Every stage owns its words, its picture and the place it happens, so
 * a diagram cannot say something its text does not. The roads differ because they differ in fact: some are
 * followed into the brain, fat mostly works elsewhere and fibre never leaves the gut.
 * Every stage names the claims it rests on (lib/lifestyle/evidence.ts).
 */
import { NUTRIENT_IDS, NUTRIENTS, type NutrientId } from './foods';

export type Place = 'table' | 'gut-upper' | 'small-intestine' | 'large-intestine' | 'lymph' | 'blood' | 'barrier' | 'brain-cell' | 'body';

export const PLACE_NAME: Record<Place, string> = {
  table: 'On the plate',
  'gut-upper': 'Mouth, stomach and small intestine',
  'small-intestine': 'Wall of the small intestine',
  'large-intestine': 'Large intestine',
  lymph: 'Lymph vessels, then the blood',
  blood: 'In the blood',
  barrier: 'Wall of the brain’s blood vessels',
  'brain-cell': 'In and around brain cells',
  body: 'Around the rest of the body',
};

/** What a stage's diagram shows. The names on it come from here, not from the drawing code. */
export type Picture =
  | { draw: 'meal' }
  /** Enzymes cutting something large into small pieces. */
  | { draw: 'cut'; from: string; to: string }
  /** Something freed from food without being cut up into fuel. */
  | { draw: 'release'; what: string }
  | { draw: 'absorb'; what: string; into: 'blood' | 'lymph' }
  /** Passing through the small intestine unchanged. */
  | { draw: 'intact' }
  | { draw: 'ferment' }
  | { draw: 'blood'; what: string }
  | { draw: 'redcells' }
  | { draw: 'body' }
  | { draw: 'gate'; what: string }
  | { draw: 'shared-gate' }
  | { draw: 'fuel' }
  | { draw: 'signal' }
  | { draw: 'membrane' }
  | { draw: 'helpers' }
  | { draw: 'oxygen' };

/** The places each kind of picture can honestly stand for. */
export const DRAWN_AT: Record<Picture['draw'], Place[]> = {
  meal: ['table'],
  cut: ['gut-upper'],
  release: ['gut-upper'],
  absorb: ['small-intestine'],
  intact: ['gut-upper'],
  ferment: ['large-intestine'],
  blood: ['blood', 'lymph'],
  redcells: ['blood'],
  body: ['body'],
  gate: ['barrier'],
  'shared-gate': ['barrier'],
  fuel: ['brain-cell'],
  signal: ['brain-cell'],
  membrane: ['brain-cell'],
  helpers: ['brain-cell'],
  oxygen: ['brain-cell'],
};

/** The words that go with a picture, made from the same definition as the picture. */
export function describePicture(p: Picture): { label: string; caption: string; moves?: boolean } {
  switch (p.draw) {
    case 'meal':
      return { label: 'A plate of food, before anything has happened to it.', caption: 'At this step nothing has been broken down yet.' };
    case 'cut':
      return { label: `${p.from} is cut by digestive enzymes into ${p.to.toLowerCase()}.`, caption: `Digestive enzymes cut ${p.from.toLowerCase()} into ${p.to.toLowerCase()}.`, moves: true };
    case 'release':
      return { label: `${p.what} come loose from the food in the gut.`, caption: `${p.what} are freed from the food. They are not turned into fuel pieces.`, moves: true };
    case 'absorb':
      return {
        label: `The folded wall of the small intestine. ${p.what} pass through it into ${p.into === 'blood' ? 'a blood vessel' : 'a lymph vessel, not straight into the blood'}.`,
        caption: p.into === 'blood' ? `${p.what} go through the gut wall into the blood.` : `${p.what} go through the gut wall into lymph vessels first, and reach the blood later.`,
        moves: true,
      };
    case 'intact':
      return { label: 'Strands of fibre pass along the gut unchanged. Digestive enzymes do not cut them.', caption: 'Human digestive enzymes do not break these strands apart, so they move on.', moves: true };
    case 'ferment':
      return { label: 'The large intestine, with strands of fibre and microbes. No route to the brain is drawn.', caption: 'Some fibre is fermented by microbes here. Some simply passes out.', moves: true };
    case 'blood':
      return { label: `A vessel carrying ${p.what.toLowerCase()} around the body.`, caption: `${p.what} travel around the body.`, moves: true };
    case 'redcells':
      return { label: 'Red blood cells in a vessel, carrying oxygen.', caption: 'Iron is part of the haemoglobin in red blood cells, which carries oxygen.', moves: true };
    case 'body':
      return { label: 'Fat is stored in the body or used for energy. No route into the brain is drawn.', caption: 'Stored for later, or used for energy by the body’s tissues.' };
    case 'gate':
      return { label: `A transporter in the wall of a brain blood vessel lets ${p.what.toLowerCase()} through.`, caption: `The vessel wall is tightly sealed. A transporter carries ${p.what.toLowerCase()} across.`, moves: true };
    case 'shared-gate':
      return { label: 'Several different amino acids queue at one transporter in the vessel wall.', caption: 'Several amino acids share this transporter, so they compete for it.', moves: true };
    case 'fuel':
      return { label: 'A brain cell takes in glucose and releases energy it can use.', caption: 'The cell uses glucose to make its energy.' };
    case 'signal':
      return { label: 'One brain cell releases chemical messengers across a small gap to another.', caption: 'Messengers cross a tiny gap, called a synapse.' };
    case 'membrane':
      return { label: 'A cell membrane made of two rows of fats, some of them DHA.', caption: 'The skin of a cell is a double layer of fats. DHA is one of them.' };
    case 'helpers':
      return { label: 'Inside a cell, a B vitamin helps an enzyme do its work.', caption: 'B vitamins help enzymes work. They are helpers, not fuel.' };
    case 'oxygen':
      return { label: 'Oxygen leaves the blood for a brain cell. The food itself does not go there.', caption: 'What arrives at the cell here is oxygen, carried by the blood.' };
  }
}

export interface PathwayBranch {
  title: string;
  explanation: string;
  claims: string[];
}

export interface PathwayStage {
  /** Unique across all roads: nutrient.stage */
  id: string;
  nutrient: NutrientId;
  /** Short enough to sit on the timeline. */
  title: string;
  explanation: string;
  scientific: string;
  place: Place;
  picture: Picture;
  claims: string[];
  /** What this step does not show. Visible in every mode. */
  limit: string;
  /** A second thing that happens from here, shown only when asked for. */
  branch?: PathwayBranch;
}

export interface NutrientPathway {
  id: string;
  nutrient: NutrientId;
  title: string;
  intro: string;
  /** How far the road goes. Only 'brain' roads have stages at the brain. */
  ends: 'brain' | 'body' | 'gut';
  stages: PathwayStage[];
  limitations: string[];
}

type Step = Omit<PathwayStage, 'nutrient' | 'id'> & { id: string };
const road = (nutrient: NutrientId, rest: Omit<NutrientPathway, 'nutrient' | 'stages'>, steps: Step[]): NutrientPathway => ({
  ...rest, nutrient, stages: steps.map((s) => ({ ...s, id: `${nutrient}.${s.id}`, nutrient })),
});

const eat = (explanation: string, scientific: string, claims: string[]): Step => ({
  id: 'eat', title: 'Eating', place: 'table', picture: { draw: 'meal' }, explanation, scientific, claims,
  limit: 'Which foods you choose is up to you. This is not a list of what you should eat.',
});

export const PATHWAYS: Record<NutrientId, NutrientPathway> = {
  carbohydrate: road('carbohydrate', {
    id: 'carbohydrate-glucose', title: 'From starch to brain fuel', ends: 'brain',
    intro: 'Rice, roti and fruit bring starches and sugars. Most of them end up as glucose.',
    limitations: ['More sugar does not mean more brain power. The supply is kept steady.'],
  }, [
    eat('Rice, roti or fruit brings starch and sugars.', 'Starch is a long chain of glucose units; fruit and table sugar bring smaller sugars.', ['food-carb']),
    { id: 'digest', title: 'Digestion', place: 'gut-upper', picture: { draw: 'cut', from: 'Starch', to: 'Simple sugars' },
      explanation: 'Starch is cut into simple sugars, mostly glucose.', scientific: 'Digestible carbohydrates are broken down to simple sugars.', claims: ['food-digest', 'food-carb'],
      limit: 'Fibre is also a carbohydrate, but it is not cut up like this. It has its own road.' },
    { id: 'absorb', title: 'Absorption', place: 'small-intestine', picture: { draw: 'absorb', what: 'Sugars', into: 'blood' },
      explanation: 'The sugars pass through the wall of the small intestine into the blood.', scientific: 'Simple sugars are absorbed mainly in the small intestine and carried first to the liver.', claims: ['food-digest'],
      limit: 'How fast this happens depends on the whole meal.' },
    { id: 'blood', title: 'In the blood', place: 'blood', picture: { draw: 'blood', what: 'Glucose' },
      explanation: 'Glucose travels in the blood. The body works to keep its level steady.', scientific: 'Blood glucose, and the supply to the brain, are tightly regulated.', claims: ['food-carb', 'food-glucose'],
      limit: 'Blood sugar problems such as diabetes need a health professional, not a diagram.' },
    { id: 'barrier', title: 'Into the brain', place: 'barrier', picture: { draw: 'gate', what: 'Glucose' },
      explanation: 'The brain’s small blood vessels have tightly joined walls. Glucose is carried through.', scientific: 'Endothelial cells with tight junctions restrict entry; glucose is carried across by transporter proteins.', claims: ['food-barrier'],
      limit: 'The transporter is drawn as one shape. Real ones are far smaller and more numerous.' },
    { id: 'use', title: 'Fuel for cells', place: 'brain-cell', picture: { draw: 'fuel' },
      explanation: 'Brain cells turn glucose into energy they can use.', scientific: 'Glucose is the principal energy substrate of the mammalian brain.', claims: ['food-glucose'],
      limit: 'Using fuel is not the same as thinking better after eating.' },
  ]),
  protein: road('protein', {
    id: 'protein-amino-acids', title: 'From protein to building pieces', ends: 'brain',
    intro: 'Dhal, fish and eggs bring protein. Your body takes it apart and builds with the pieces.',
    limitations: ['Because amino acids compete for one door, a single food does not simply raise serotonin.'],
  }, [
    eat('Dhal, fish or eggs bring protein.', 'Proteins are long chains of amino acids folded into shapes.', ['food-protein']),
    { id: 'digest', title: 'Digestion', place: 'gut-upper', picture: { draw: 'cut', from: 'Protein', to: 'Amino acids and short chains' },
      explanation: 'Protein is cut into amino acids and very short chains of them.', scientific: 'Dietary protein yields amino acids and small peptides (oligopeptides).', claims: ['food-digest', 'food-protein', 'food-peptides'],
      limit: 'The body does not keep a food’s protein as it was; dhal protein does not arrive as dhal protein.' },
    { id: 'absorb', title: 'Absorption', place: 'small-intestine', picture: { draw: 'absorb', what: 'Amino acids and short chains', into: 'blood' },
      explanation: 'These pieces pass through the wall of the small intestine, and amino acids reach the blood.', scientific: 'Amino acids and some oligopeptides are taken up by transporters in the intestinal wall.', claims: ['food-digest', 'food-peptides'],
      limit: 'The many different transporters are not drawn separately.' },
    { id: 'blood', title: 'In the blood', place: 'blood', picture: { draw: 'blood', what: 'Amino acids' },
      explanation: 'Amino acids travel in the blood, and the whole body uses them to build.', scientific: 'Essential amino acids must come from food; the body cannot make them.', claims: ['food-protein'],
      limit: 'Most of this protein building happens outside the brain.' },
    { id: 'barrier', title: 'Sharing a door', place: 'barrier', picture: { draw: 'shared-gate' },
      explanation: 'Several amino acids use the same door into the brain and compete to get through.', scientific: 'Large neutral amino acids compete for one transporter at the blood–brain barrier.', claims: ['food-amino', 'food-barrier'],
      limit: 'This is about one group of amino acids. Others cross by other transporters.' },
    { id: 'use', title: 'Signal chemicals', place: 'brain-cell', picture: { draw: 'signal' },
      explanation: 'Some are used to make chemicals that brain cells signal with.', scientific: 'Tryptophan and tyrosine are precursors of serotonin and the catecholamines.', claims: ['food-amino'],
      limit: 'Making a messenger is not the same as feeling a certain way.',
      branch: { title: 'Most are used to build', explanation: 'Amino acids are also the pieces of the body’s own proteins, in the brain as elsewhere.', claims: ['food-protein'] } },
  ]),
  fat: road('fat', {
    id: 'fat-body-energy', title: 'Fat mostly works elsewhere', ends: 'body',
    intro: 'Oils, nuts and coconut bring fat. Most of it is used by the rest of your body.',
    limitations: ['This road mostly ends outside the brain. Omega-3 has its own road.'],
  }, [
    eat('Nuts, coconut or oil bring fat.', 'Most dietary fat is in the form of triglycerides.', ['food-fat']),
    { id: 'digest', title: 'Digestion', place: 'gut-upper', picture: { draw: 'cut', from: 'Fat', to: 'Fatty acids and glycerol' },
      explanation: 'Bile spreads the fat out, and enzymes split it into smaller parts.', scientific: 'Dietary fats yield fatty acids and glycerol; bile helps digest them.', claims: ['food-digest'],
      limit: 'The role of bile is not drawn.' },
    { id: 'absorb', title: 'Absorption', place: 'small-intestine', picture: { draw: 'absorb', what: 'Fatty acids', into: 'lymph' },
      explanation: 'Fatty acids are taken into the gut wall and mostly leave through lymph vessels, not straight into the blood.', scientific: 'The lymph system absorbs fatty acids and some vitamins. Dietary fat also aids uptake of vitamins A, D, E and K.', claims: ['food-lymph', 'food-fat'],
      limit: 'Some shorter fatty acids and glycerol go into the blood instead.' },
    { id: 'body', title: 'Used by the body', place: 'body', picture: { draw: 'body' },
      explanation: 'Around the body, fat is stored or used for energy. The brain mainly runs on glucose.', scientific: 'Glucose, not dietary fat, is the brain’s main fuel.', claims: ['food-fat', 'food-glucose'],
      limit: 'This does not say which fats are better for you.' },
  ]),
  omega3: road('omega3', {
    id: 'omega3-membrane', title: 'An omega-3 for cell membranes', ends: 'brain',
    intro: 'Your body cannot make some fats. Oily fish is the best source of the omega-3 kind.',
    limitations: ['Being needed is not the same as more being better. Supplements did not improve thinking in healthy older people.', 'How the carrier step was studied: in mice.'],
  }, [
    eat('Mackerel or sardines bring omega-3 fats.', 'Oily fish contain the long-chain omega-3 fats EPA and DHA.', ['food-omega-source']),
    { id: 'digest', title: 'Digestion', place: 'gut-upper', picture: { draw: 'cut', from: 'Fish fat', to: 'Fatty acids' },
      explanation: 'The fish fat is split so that its fatty acids come free.', scientific: 'Dietary fats yield fatty acids and glycerol.', claims: ['food-digest'],
      limit: 'Omega-3 is one part of the fat; the rest follows the general fat road.' },
    { id: 'absorb', title: 'Absorption', place: 'small-intestine', picture: { draw: 'absorb', what: 'Fatty acids', into: 'lymph' },
      explanation: 'They are taken into the gut wall and pass into lymph vessels.', scientific: 'Absorbed fatty acids are repackaged and enter the lymph before reaching the blood.', claims: ['food-lymph'],
      limit: 'The repackaging into carrier particles is not drawn.' },
    { id: 'barrier', title: 'A carrier', place: 'barrier', picture: { draw: 'gate', what: 'DHA' },
      explanation: 'A carrier in the wall of the brain’s blood vessels brings DHA, one omega-3, across. This was shown in mice.', scientific: 'In mice, Mfsd2a transports DHA as lysophosphatidylcholine across the blood–brain barrier.', claims: ['food-dha'],
      limit: 'Shown in mice. The details in people are less certain.' },
    { id: 'use', title: 'Cell membranes', place: 'brain-cell', picture: { draw: 'membrane' },
      explanation: 'DHA becomes part of the outer skin of brain cells.', scientific: 'DHA is enriched in brain phospholipids.', claims: ['food-dha'],
      limit: 'This builds up over a long time. One meal does not change how you think.' },
  ]),
  vitamins: road('vitamins', {
    id: 'b-vitamins', title: 'B vitamins as helpers', ends: 'brain',
    intro: 'Vitamins are many different things with different routes. This road follows the B vitamins only.',
    limitations: ['Extra B vitamins are not shown to sharpen a well-fed brain.', 'How each one crosses into the brain differs, and is not drawn here.'],
  }, [
    eat('Whole grains, greens, eggs and fish bring different B vitamins.', 'There are eight B vitamins, found in different foods.', ['food-b-source']),
    { id: 'digest', title: 'Freed from food', place: 'gut-upper', picture: { draw: 'release', what: 'B vitamins' },
      explanation: 'Digestion frees them from the food. They stay as vitamins.', scientific: 'Vitamins are released from the food during digestion rather than being broken into fuel.', claims: ['food-digest', 'food-vitamin-kinds'],
      limit: 'B12 needs extra help from the stomach that is not drawn here.' },
    { id: 'absorb', title: 'Absorption', place: 'small-intestine', picture: { draw: 'absorb', what: 'B vitamins', into: 'blood' },
      explanation: 'These water-soluble vitamins are taken in through the intestine into the blood.', scientific: 'B vitamins are water-soluble. Except for B12, the body does not store much of them.', claims: ['food-digest', 'food-vitamin-kinds'],
      limit: 'Each B vitamin has its own way through the wall.',
      branch: { title: 'Vitamins A, D, E and K differ', explanation: 'They dissolve in fat, are absorbed more easily with some fat in the meal, and can be stored in the liver and body fat. Very large amounts can build up.', claims: ['food-vitamin-kinds'] } },
    { id: 'use', title: 'Helpers in cells', place: 'brain-cell', picture: { draw: 'helpers' },
      explanation: 'In cells, including brain cells, they help release energy and make signalling chemicals.', scientific: 'B vitamins act as co-enzymes in energy metabolism, methylation and neurochemical synthesis.', claims: ['food-bvit'],
      limit: 'A shortage causes problems; extra is not shown to help.' },
  ]),
  minerals: road('minerals', {
    id: 'iron-oxygen', title: 'Iron helps carry oxygen', ends: 'brain',
    intro: 'Minerals differ from one another in how they are taken in and used. This road follows iron only.',
    limitations: ['Too much iron can be harmful. If you think you are low, see a health professional and do not guess.'],
  }, [
    eat('Beans, chickpeas or red meat bring iron.', 'Iron from plants is harder to absorb than iron from meat and fish.', ['food-iron', 'food-iron-absorb']),
    { id: 'absorb', title: 'Controlled intake', place: 'small-intestine', picture: { draw: 'absorb', what: 'Iron', into: 'blood' },
      explanation: 'Only some of the iron is taken in. The body normally controls how much, and vitamin C helps.', scientific: 'Intestinal iron absorption is partial and normally regulated; vitamin C increases it and black tea can reduce it.', claims: ['food-iron-absorb'],
      limit: 'Calcium, magnesium and other minerals are controlled in other ways.' },
    { id: 'blood', title: 'Red blood cells', place: 'blood', picture: { draw: 'redcells' },
      explanation: 'Much of it goes into red blood cells, which carry oxygen. The body keeps some in store.', scientific: 'Iron is needed to make haemoglobin; too little can cause anaemia.', claims: ['food-iron', 'food-iron-absorb'],
      limit: 'Making new red blood cells takes time; this is not one meal’s effect.' },
    { id: 'use', title: 'Oxygen for cells', place: 'brain-cell', picture: { draw: 'oxygen' },
      explanation: 'Brain cells use that oxygen to turn fuel into energy. It is the oxygen that arrives here, not the food.', scientific: 'Iron reaches the brain too, by a controlled route that is not drawn here.', claims: ['food-iron', 'food-glucose'],
      limit: 'More iron than you need does not deliver more oxygen.',
      branch: { title: 'While the brain is first growing', explanation: 'Getting enough iron, iodine and some other nutrients matters especially early in life.', claims: ['food-early'] } },
  ]),
  fibre: road('fibre', {
    id: 'fibre-gut', title: 'Fibre stays in the gut', ends: 'gut',
    intro: 'Fibre is the part of plants your body does not break down. It does not travel to the brain.',
    limitations: ['Fibre does not reach the brain. Links between the gut and thinking in people are still being studied.'],
  }, [
    eat('Whole grains, pulses, fruit and vegetables bring fibre.', 'Dietary fibre is mostly plant carbohydrate that human enzymes cannot split.', ['food-fibre-source']),
    { id: 'pass', title: 'Not broken down', place: 'gut-upper', picture: { draw: 'intact' },
      explanation: 'Unlike starch, fibre is not cut into sugars. It moves through the small intestine.', scientific: 'Dietary fibre resists digestion by human enzymes; some types thicken the gut contents and slow absorption.', claims: ['food-carb', 'food-fibre'],
      limit: 'Different fibres behave differently on the way.' },
    { id: 'microbes', title: 'Gut microbes', place: 'large-intestine', picture: { draw: 'ferment' },
      explanation: 'In the large intestine, microbes ferment some of it. This is where this road ends.', scientific: 'Effects depend on solubility, viscosity and fermentability of the fibre. Fermentation produces small molecules that are being studied.', claims: ['food-fibre'],
      limit: 'What microbes make is not fibre. Whether it affects thinking in people is not settled, so no road to the brain is drawn.' },
  ]),
};

export const PATHWAY_LIST: NutrientPathway[] = NUTRIENT_IDS.map((id) => PATHWAYS[id]);

export const ENDS_AT: Record<NutrientPathway['ends'], string> = {
  brain: 'This road is followed into the brain.',
  body: 'This road mostly ends in the rest of the body.',
  gut: 'This road ends in the gut.',
};

export const pathwayName = (p: NutrientPathway) => NUTRIENTS[p.nutrient].name;
