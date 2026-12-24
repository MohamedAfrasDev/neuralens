/**
 * Where each kind of nutrient goes. The roads differ in length because they differ in fact: some are
 * followed into the brain's cells, fat is mostly used elsewhere and fibre never leaves the gut.
 * Every stage names the claims it rests on (lib/lifestyle/evidence.ts).
 */
import { NUTRIENT_IDS, NUTRIENTS, type NutrientId } from './foods';
import type { MicroScene } from './types';

export interface PathwayBranch {
  title: string;
  explanation: string;
  claims: string[];
}

export interface PathwayStage {
  id: string;
  /** Short enough to sit on the timeline. */
  title: string;
  explanation: string;
  scientific: string;
  scene: MicroScene;
  claims: string[];
  /** A second thing that happens from here, shown only when asked for. */
  branch?: PathwayBranch;
}

export interface NutrientPathway {
  id: string;
  nutrient: NutrientId;
  title: string;
  intro: string;
  /** How far the road goes. Only 'brain' roads are drawn crossing the brain's barrier. */
  ends: 'brain' | 'body' | 'gut';
  stages: PathwayStage[];
  limitations: string[];
}

const stage = (id: string, title: string, scene: MicroScene, explanation: string, scientific: string, claims: string[], branch?: PathwayBranch): PathwayStage => ({ id, title, scene, explanation, scientific, claims, ...(branch && { branch }) });

const eat = (explanation: string, claims: string[]) => stage('eat', 'Eating', 'digestion', explanation, 'Food arrives as large molecules and structures that cannot be taken into the body as they are.', claims);

export const PATHWAYS: Record<NutrientId, NutrientPathway> = {
  carbohydrate: {
    id: 'carbohydrate-glucose', nutrient: 'carbohydrate', title: 'From starch to brain fuel', ends: 'brain',
    intro: 'Rice, roti and fruit bring starches and sugars. Most of them end up as glucose.',
    stages: [
      eat('Rice, roti or fruit brings starch and sugars.', ['food-carb']),
      stage('digest', 'Digestion', 'digestion', 'Starch is cut into simple sugars, mostly glucose.', 'Digestible carbohydrates are broken down to simple sugars.', ['food-digest', 'food-carb']),
      stage('absorb', 'Absorption', 'absorption', 'Glucose passes through the wall of the small intestine into the blood.', 'Simple sugars are absorbed mainly in the small intestine.', ['food-digest']),
      stage('blood', 'In the blood', 'vessel', 'It travels in the blood. The body works to keep its level steady.', 'Blood glucose, and the supply to the brain, are tightly regulated.', ['food-carb', 'food-glucose']),
      stage('barrier', 'Into the brain', 'barrier', 'The brain’s small blood vessels have tightly joined walls. Glucose is let through.', 'Endothelial cells with tight junctions restrict entry; glucose is carried across by transporter proteins.', ['food-barrier']),
      stage('use', 'Fuel for cells', 'neuron', 'Brain cells turn glucose into energy they can use.', 'Glucose is the principal energy substrate of the mammalian brain.', ['food-glucose']),
    ],
    limitations: ['More sugar does not mean more brain power. The supply is kept steady.'],
  },
  protein: {
    id: 'protein-amino-acids', nutrient: 'protein', title: 'From protein to building pieces', ends: 'brain',
    intro: 'Dhal, fish and eggs bring protein. Your body takes it apart and builds with the pieces.',
    stages: [
      eat('Dhal, fish or eggs bring protein.', ['food-protein']),
      stage('digest', 'Digestion', 'digestion', 'Protein is cut into amino acids.', 'Dietary protein yields amino acids.', ['food-digest', 'food-protein']),
      stage('absorb', 'Absorption', 'absorption', 'Amino acids pass through the wall of the small intestine.', 'Amino acids are absorbed in the small intestine.', ['food-digest']),
      stage('blood', 'In the blood', 'vessel', 'They travel in the blood, and the whole body uses them to build.', 'Essential amino acids must come from food; the body cannot make them.', ['food-protein']),
      stage('barrier', 'Sharing a door', 'transport', 'Several amino acids use the same door into the brain and compete to get through.', 'Large neutral amino acids compete for one transporter at the blood–brain barrier.', ['food-amino', 'food-barrier']),
      stage('use', 'Signal chemicals', 'synapse', 'Some are used to make chemicals that brain cells signal with.', 'Tryptophan and tyrosine are precursors of serotonin and the catecholamines.', ['food-amino'], {
        title: 'Most are used to build',
        explanation: 'Amino acids are also the pieces of the body’s own proteins, in the brain as elsewhere.',
        claims: ['food-protein'],
      }),
    ],
    limitations: ['Because amino acids compete for one door, a single food does not simply raise serotonin.'],
  },
  fat: {
    id: 'fat-body-energy', nutrient: 'fat', title: 'Fat mostly works elsewhere', ends: 'body',
    intro: 'Oils, nuts and coconut bring fat. Most of it is used by the rest of your body.',
    stages: [
      eat('Nuts, coconut or oil bring fat.', ['food-fat']),
      stage('digest', 'Digestion', 'digestion', 'Fat is split into fatty acids and glycerol.', 'Dietary fats yield fatty acids and glycerol.', ['food-digest']),
      stage('absorb', 'Absorption', 'absorption', 'These are taken in through the small intestine, together with vitamins A, D and E.', 'Dietary fat supplies essential fatty acids and aids absorption of fat-soluble vitamins.', ['food-digest', 'food-fat']),
      stage('body', 'Used by the body', 'vessel', 'Around the body, fat is stored or used for energy. The brain mainly runs on glucose.', 'Glucose, not dietary fat, is the brain’s main fuel.', ['food-fat', 'food-glucose']),
    ],
    limitations: ['This road mostly ends outside the brain. Omega-3 has its own road.'],
  },
  omega3: {
    id: 'omega3-membrane', nutrient: 'omega3', title: 'An omega-3 for cell membranes', ends: 'brain',
    intro: 'Your body cannot make some fats. Oily fish is the best source of the omega-3 kind.',
    stages: [
      eat('Mackerel or sardines bring omega-3 fats.', ['food-omega-source']),
      stage('digest', 'Digestion', 'digestion', 'Fat is split into smaller parts.', 'Dietary fats yield fatty acids and glycerol.', ['food-digest']),
      stage('absorb', 'Absorption', 'absorption', 'They are taken in through the small intestine and pass into the body’s transport system.', 'Absorbed fats are repackaged before they circulate.', ['food-digest']),
      stage('barrier', 'A carrier', 'transport', 'A carrier in the wall of the brain’s blood vessels brings DHA, one omega-3, across. This was shown in mice.', 'In mice, Mfsd2a transports DHA as lysophosphatidylcholine across the blood–brain barrier.', ['food-dha']),
      stage('use', 'Cell membranes', 'membrane', 'DHA becomes part of the outer skin of brain cells.', 'DHA is enriched in brain phospholipids.', ['food-dha']),
    ],
    limitations: ['Being needed is not the same as more being better. Supplements did not improve thinking in healthy older people.', 'How the carrier step was studied: in mice.'],
  },
  vitamins: {
    id: 'b-vitamins', nutrient: 'vitamins', title: 'B vitamins as helpers', ends: 'brain',
    intro: 'Vitamins are many different things. This road follows the B vitamins only.',
    stages: [
      eat('Whole grains, greens, eggs and fish bring different B vitamins.', ['food-b-source']),
      stage('digest', 'Freed from food', 'digestion', 'Digestion frees them from the food.', 'Vitamins are released from the food matrix during digestion.', ['food-digest']),
      stage('absorb', 'Absorption', 'absorption', 'They are taken in through the intestine.', 'Absorption differs from one B vitamin to another.', ['food-digest']),
      stage('use', 'Helpers in cells', 'neuron', 'In cells, including brain cells, they help release energy and make signalling chemicals.', 'B vitamins act as co-enzymes in energy metabolism, methylation and neurochemical synthesis.', ['food-bvit']),
    ],
    limitations: ['Extra B vitamins are not shown to sharpen a well-fed brain.', 'How each one crosses into the brain differs, and is not drawn here.'],
  },
  minerals: {
    id: 'iron-oxygen', nutrient: 'minerals', title: 'Iron helps carry oxygen', ends: 'brain',
    intro: 'There are many minerals. This road follows iron, which helps your blood carry oxygen.',
    stages: [
      eat('Beans, chickpeas or red meat bring iron.', ['food-iron']),
      stage('absorb', 'Absorption', 'absorption', 'Some of the iron is taken in through the intestine.', 'Only part of the iron in food is absorbed.', ['food-iron']),
      stage('blood', 'Red blood cells', 'vessel', 'Much of it goes into red blood cells, which carry oxygen.', 'Iron is needed to make red blood cells; too little can cause anaemia.', ['food-iron']),
      stage('use', 'Oxygen for cells', 'neuron', 'Brain cells use that oxygen to turn fuel into energy. It is the oxygen that arrives here, not the food.', 'Iron reaches the brain too, by a controlled route that is not drawn here.', ['food-iron', 'food-glucose'], {
        title: 'While the brain is first growing',
        explanation: 'Getting enough iron, iodine and some other nutrients matters especially early in life.',
        claims: ['food-early'],
      }),
    ],
    limitations: ['Too much iron can be harmful. If you think you are low, see a health professional and do not guess.'],
  },
  fibre: {
    id: 'fibre-gut', nutrient: 'fibre', title: 'Fibre stays in the gut', ends: 'gut',
    intro: 'Fibre is the part of plants your body does not break down. It does not travel to the brain.',
    stages: [
      eat('Whole grains, pulses, fruit and vegetables bring fibre.', ['food-fibre-source']),
      stage('pass', 'Not broken down', 'digestion', 'Unlike starch, fibre is not broken down to glucose in the small intestine.', 'Dietary fibre resists digestion by human enzymes.', ['food-carb', 'food-fibre']),
      stage('microbes', 'Gut microbes', 'gut', 'In the large intestine, microbes use some of it. This is where the road ends.', 'Effects depend on solubility, viscosity and fermentability of the fibre.', ['food-fibre']),
    ],
    limitations: ['Fibre does not reach the brain. Links between the gut and thinking in people are still being studied.'],
  },
};

export const PATHWAY_LIST: NutrientPathway[] = NUTRIENT_IDS.map((id) => PATHWAYS[id]);

export const ENDS_AT: Record<NutrientPathway['ends'], string> = {
  brain: 'This road is followed into the brain.',
  body: 'This road mostly ends in the rest of the body.',
  gut: 'This road ends in the gut.',
};

export const pathwayName = (p: NutrientPathway) => NUTRIENTS[p.nutrient].name;
