/**
 * Everyday foods and the nutrients their sources list for them. No amounts, scores or advice on what
 * to avoid. A nutrient is only listed where a cited public health page names the food or its group.
 */
export type NutrientId = 'carbohydrate' | 'protein' | 'fat' | 'omega3' | 'vitamins' | 'minerals' | 'fibre';
export type FoodGroup = 'grains' | 'protein' | 'vegetables' | 'fruit' | 'dairy' | 'fats';

export const FOOD_GROUPS: Record<FoodGroup, { name: string; brings: string }> = {
  grains: { name: 'Grains and starchy foods', brings: 'a main source of energy; whole grains add fibre and B vitamins' },
  protein: { name: 'Pulses, fish, eggs and meat', brings: 'amino acids that the body builds with' },
  vegetables: { name: 'Vegetables', brings: 'vitamins, minerals and fibre' },
  fruit: { name: 'Fruit', brings: 'vitamins and fibre' },
  dairy: { name: 'Milk and curd', brings: 'protein, some B vitamins and iodine' },
  fats: { name: 'Nuts, seeds and oils', brings: 'fats, including some the body cannot make' },
};

export interface Food {
  id: string;
  name: string;
  /** Other names people search for. */
  also?: string;
  icon: string;
  group: FoodGroup;
  nutrients: NutrientId[];
  /** What a source says is in it. */
  brings: string;
  claims: string[];
  note?: string;
}

const f = (id: string, name: string, icon: string, group: FoodGroup, nutrients: NutrientId[], brings: string, claims: string[], more: Partial<Food> = {}): Food => ({ id, name, icon, group, nutrients, brings, claims, ...more });

const LOCAL = 'We checked its food group, not this exact food.';

export const FOODS: Food[] = [
  f('red-rice', 'Red or brown rice', 'wheat', 'grains', ['carbohydrate', 'fibre', 'vitamins'], 'Starch for energy. As a whole grain it also brings fibre and thiamin.', ['food-carb', 'food-fibre-source', 'food-b-source'], { also: 'rathu kakulu whole grain' }),
  f('white-rice', 'White rice', 'wheat', 'grains', ['carbohydrate'], 'Starch, which your body turns into glucose.', ['food-carb'], { also: 'samba keeri' }),
  f('string-hoppers', 'String hoppers and hoppers', 'cooking-pot', 'grains', ['carbohydrate'], 'Starch from rice flour, for energy.', ['food-carb'], { also: 'idiyappam indiappa appa appam', note: LOCAL }),
  f('kurakkan', 'Kurakkan', 'wheat', 'grains', ['carbohydrate', 'fibre'], 'A whole grain: starch and fibre.', ['food-carb', 'food-fibre-source'], { also: 'finger millet ragi roti', note: LOCAL }),
  f('roti', 'Wholemeal roti or bread', 'wheat', 'grains', ['carbohydrate', 'fibre', 'vitamins', 'minerals'], 'Starch, fibre, thiamin and magnesium.', ['food-carb', 'food-mineral', 'food-b-source'], { also: 'chapati atta' }),
  f('oats', 'Oats', 'wheat', 'grains', ['carbohydrate', 'fibre', 'vitamins'], 'Starch, fibre and vitamin B6.', ['food-carb', 'food-fibre-source', 'food-b-source'], { also: 'porridge' }),
  f('sweet-potato', 'Sweet potato', 'carrot', 'grains', ['carbohydrate', 'fibre', 'vitamins'], 'Starch, fibre and beta-carotene.', ['food-carb', 'food-a-source'], { also: 'bathala' }),
  f('potato', 'Potato', 'cooking-pot', 'grains', ['carbohydrate', 'fibre', 'vitamins'], 'Starch, some fibre and vitamin C.', ['food-carb', 'food-c-source'], { also: 'ala' }),
  f('dhal', 'Dhal', 'soup', 'protein', ['protein', 'carbohydrate', 'fibre', 'minerals'], 'Lentils are a pulse: protein, starch, fibre and potassium.', ['food-protein', 'food-fibre-source', 'food-mineral'], { also: 'parippu lentils dal curry' }),
  f('chickpeas', 'Chickpeas', 'bean', 'protein', ['protein', 'carbohydrate', 'fibre', 'vitamins', 'minerals'], 'Protein, starch, fibre, folate and iron.', ['food-protein', 'food-iron', 'food-b-source'], { also: 'kadala chana' }),
  f('kidney-beans', 'Kidney beans', 'bean', 'protein', ['protein', 'carbohydrate', 'fibre', 'vitamins', 'minerals'], 'Protein, starch, fibre, folate and iron.', ['food-protein', 'food-iron', 'food-b-source'], { also: 'rajma pulses' }),
  f('soya', 'Soya and tofu', 'bean', 'protein', ['protein', 'vitamins'], 'Protein, and vitamin B6 in soya beans.', ['food-protein', 'food-b-source'], { also: 'soy tofu' }),
  f('egg', 'Eggs', 'egg', 'protein', ['protein', 'vitamins', 'minerals'], 'Protein, vitamin A, several B vitamins and iodine.', ['food-protein', 'food-a-source', 'food-iodine', 'food-b-source'], { also: 'bittara' }),
  f('mackerel', 'Mackerel', 'fish', 'protein', ['protein', 'omega3', 'fat', 'vitamins', 'minerals'], 'An oily fish: protein, omega-3 fats, vitamins A and B12, and iodine.', ['food-omega-source', 'food-iodine', 'food-a-source'], { also: 'oily fish salaya linna' }),
  f('sardines', 'Sardines', 'fish', 'protein', ['protein', 'omega3', 'fat', 'vitamins', 'minerals'], 'An oily fish: protein, omega-3 fats, vitamins A and B12, and iodine.', ['food-omega-source', 'food-iodine', 'food-a-source'], { also: 'oily fish hurulla small fish' }),
  f('chicken', 'Chicken', 'drumstick', 'protein', ['protein', 'vitamins'], 'Protein and vitamin B6.', ['food-protein', 'food-b-source'], { also: 'poultry kukul mas' }),
  f('milk', 'Milk and curd', 'milk', 'dairy', ['protein', 'fat', 'vitamins', 'minerals'], 'Protein, riboflavin, vitamin B12 and iodine.', ['food-protein', 'food-b-source', 'food-iodine'], { also: 'yoghurt yogurt kiri mudawapu dairy' }),
  f('spinach', 'Spinach', 'leafy-green', 'vegetables', ['fibre', 'vitamins', 'minerals'], 'Beta-carotene, folate, magnesium and fibre.', ['food-a-source', 'food-b-source', 'food-mineral'], { also: 'nivithi leafy greens' }),
  f('gotukola', 'Gotukola', 'leafy-green', 'vegetables', ['fibre', 'vitamins'], 'A leafy green. Leafy greens bring beta-carotene, folate and fibre.', ['food-a-source', 'food-b-source'], { also: 'pennywort sambol mallung leafy greens', note: `${LOCAL} We have not checked claims that it helps memory, so we do not repeat them.` }),
  f('carrot', 'Carrot', 'carrot', 'vegetables', ['fibre', 'vitamins'], 'Beta-carotene and fibre.', ['food-a-source', 'food-fibre-source']),
  f('broccoli', 'Broccoli', 'salad', 'vegetables', ['fibre', 'vitamins'], 'Vitamin C and fibre.', ['food-c-source', 'food-fibre-source'], { also: 'cabbage' }),
  f('mushrooms', 'Mushrooms', 'soup', 'vegetables', ['vitamins'], 'Riboflavin, a B vitamin.', ['food-b-source'], { also: 'hathu' }),
  f('mango', 'Mango', 'cherry', 'fruit', ['fibre', 'vitamins'], 'Beta-carotene and fibre.', ['food-a-source', 'food-fibre-source'], { also: 'amba' }),
  f('papaya', 'Papaya', 'cherry', 'fruit', ['fibre', 'vitamins'], 'Beta-carotene and fibre.', ['food-a-source', 'food-fibre-source'], { also: 'papol' }),
  f('banana', 'Banana', 'banana', 'fruit', ['carbohydrate', 'fibre', 'vitamins', 'minerals'], 'Carbohydrate, fibre, vitamin B6 and potassium.', ['food-carb', 'food-mineral', 'food-b-source'], { also: 'kesel ambul' }),
  f('orange', 'Orange', 'citrus', 'fruit', ['fibre', 'vitamins'], 'Vitamin C, thiamin and fibre.', ['food-c-source', 'food-b-source'], { also: 'dodam citrus lime' }),
  f('cashews', 'Cashews and other nuts', 'nut', 'fats', ['fat', 'protein', 'fibre', 'minerals'], 'Fats, protein, fibre and magnesium.', ['food-mineral', 'food-protein', 'food-fibre-source'], { also: 'kaju almonds', note: 'Nuts are a common allergy. Whole nuts can choke young children.' }),
  f('peanuts', 'Peanuts', 'nut', 'fats', ['fat', 'protein', 'fibre', 'vitamins'], 'Fats, protein, fibre and vitamin B6.', ['food-protein', 'food-b-source'], { also: 'ratakaju groundnut', note: 'Peanuts are a common allergy.' }),
  f('coconut', 'Coconut and coconut milk', 'tree-palm', 'fats', ['fat'], 'Fat. Coconut oil is high in saturated fat, so guidance suggests other fats too.', ['food-fat'], { also: 'pol sambol kiri' }),
];

export const foodById = (id: string) => FOODS.find((x) => x.id === id);

/** Matches any word typed against names, other names, groups and nutrients. */
export function searchFoods(query: string, group: FoodGroup | null = null): Food[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return FOODS.filter((x) => {
    if (group && x.group !== group) return false;
    const text = `${x.name} ${x.also ?? ''} ${FOOD_GROUPS[x.group].name} ${x.nutrients.map((n) => NUTRIENTS[n].name).join(' ')} ${x.brings}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** What a set of foods covers. Counts variety only: no amounts, no verdict. */
export function mealSummary(ids: readonly string[]) {
  const foods = [...new Set(ids)].flatMap((id) => foodById(id) ?? []);
  const has = <T,>(items: T[]) => [...new Set(items)];
  return { foods, groups: has(foods.map((x) => x.group)), nutrients: has(foods.flatMap((x) => x.nutrients)) };
}

export interface Nutrient {
  name: string;
  what: string;
  /** What it does in the body and, where a source supports it, the brain. */
  role: string;
  science: string;
  piece: string;
  claims: string[];
  limit: string;
}

export const NUTRIENTS: Record<NutrientId, Nutrient> = {
  carbohydrate: {
    name: 'Carbohydrate', piece: 'Glucose', what: 'Starches and sugars in rice, bread, fruit and pulses.',
    role: 'Becomes glucose, the brain’s main fuel.', science: 'Glucose is the principal energy substrate of the brain and its supply is tightly regulated.',
    claims: ['food-digest', 'food-carb', 'food-glucose', 'food-barrier'], limit: 'More sugar does not mean more brain power. The supply is kept steady.',
  },
  protein: {
    name: 'Protein', piece: 'Amino acids', what: 'In pulses, fish, eggs, meat, milk, nuts and some grains.',
    role: 'Gives amino acids. The brain uses some to make signalling chemicals.', science: 'Tryptophan and tyrosine are precursors of serotonin and the catecholamines.',
    claims: ['food-digest', 'food-protein', 'food-amino', 'food-barrier'], limit: 'Because they compete for one door, a single food does not simply raise serotonin.',
  },
  fat: {
    name: 'Fats', piece: 'Fatty acids', what: 'In oils, nuts, coconut, milk, meat and fish.',
    role: 'Stores energy and helps the body take in vitamins A, D and E.', science: 'Dietary fat provides fatty acids and aids uptake of fat-soluble vitamins. Glucose, not fat, is the brain’s main fuel.',
    claims: ['food-digest', 'food-fat', 'food-glucose'], limit: 'This road mostly ends outside the brain. Omega-3 has its own road.',
  },
  omega3: {
    name: 'Essential fatty acids', piece: 'DHA, an omega-3', what: 'Fats the body cannot make. Oily fish is the best source of omega-3.',
    role: 'DHA is part of the outer skin of brain cells.', science: 'DHA is enriched in brain phospholipids. In mice it is transported by Mfsd2a as lysophosphatidylcholine.',
    claims: ['food-digest', 'food-omega-source', 'food-dha', 'food-omega-trials'], limit: 'Being needed is not the same as more being better. Supplements did not improve thinking in healthy older people.',
  },
  vitamins: {
    name: 'Vitamins', piece: 'B vitamins', what: 'Many different helpers, found across many foods.',
    role: 'B vitamins help release energy from food and help nerves work.', science: 'B vitamins act as co-enzymes in energy metabolism and in the synthesis of neurochemicals.',
    claims: ['food-bvit', 'food-b-source', 'food-a-source', 'food-c-source'], limit: 'Vitamins are not one thing. This road shows B vitamins only. Extra vitamins are not shown to sharpen a well-fed brain.',
  },
  minerals: {
    name: 'Minerals', piece: 'Iron', what: 'Such as iron, iodine, magnesium and potassium.',
    role: 'Iron helps the blood carry oxygen, which every cell needs.', science: 'Iron supports red blood cells. In early life, iron shortage affects myelination and hippocampal energy metabolism.',
    claims: ['food-iron', 'food-iodine', 'food-mineral', 'food-early'], limit: 'Too much iron can be harmful. If you think you are low, see a health professional and do not guess.',
  },
  fibre: {
    name: 'Fibre', piece: 'Fibre', what: 'The part of plants that the body does not break down.',
    role: 'Helps the gut work and feeds the microbes that live there.', science: 'Effects depend on solubility, viscosity and fermentability of the fibre.',
    claims: ['food-carb', 'food-fibre', 'food-fibre-source'], limit: 'This road ends in the gut. Links between the gut and thinking in people are still being studied.',
  },
};

export const NUTRIENT_IDS = Object.keys(NUTRIENTS) as NutrientId[];
