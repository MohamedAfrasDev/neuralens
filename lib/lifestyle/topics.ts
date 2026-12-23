/**
 * Every lesson in the Lifestyle Lab. Plain words first; the science line and the study are one step
 * further in. Colour on the brain marks what a lesson is about. It is never measured activity.
 */
import type { ActivityDefinition, BiologicalMechanism, CategoryId, ExperimentConnection, LifePage, LifestyleCategory } from './types';

export const CATEGORIES: LifestyleCategory[] = [
  { id: 'move', name: 'Move', short: 'Walking, sport, dancing and strength.', question: 'What does moving ask of your brain?', visual: { primary: ['motor', 'balance'], view: { azimuth: -70, elevation: 28 } } },
  { id: 'eat', name: 'Eat', short: 'Food, nutrients and the way to the brain.', question: 'How does food reach your brain?', visual: { primary: ['body'], supporting: ['clock'], view: 'left' } },
  { id: 'drink', name: 'Drink', short: 'Water, thirst and balance.', question: 'How does your brain know you are thirsty?', visual: { primary: ['clock'], supporting: ['body'], view: 'left' } },
  { id: 'sleep', name: 'Sleep', short: 'Stages, the daily clock and memory.', question: 'What does your brain do all night?', visual: { primary: ['awake', 'relay'], supporting: ['clock'], view: 'left' } },
  { id: 'relax', name: 'Relax', short: 'Stress, calm and time to recover.', question: 'What happens when you feel under pressure?', visual: { primary: ['feelings', 'clock'], supporting: ['goals'], view: 'left' } },
  { id: 'learn', name: 'Learn', short: 'Remembering, practice and attention.', question: 'How does practice change what you can do?', visual: { primary: ['memory'], supporting: ['goals'], view: 'left' } },
  { id: 'connect', name: 'Connect', short: 'Talking, listening and being together.', question: 'What does your brain do in a conversation?', visual: { primary: ['hearing', 'speech'], supporting: ['people'], view: 'left' } },
  { id: 'focus', name: 'Focus', short: 'Phones, interruptions and habits.', question: 'What pulls your attention away?', visual: { primary: ['attention', 'goals'], view: { azimuth: -55, elevation: 40 } } },
];

const m = (title: string, simple: string, science: string, claim: string): BiologicalMechanism => ({ title, simple, science, claim });

const MOVE_LIMITS = [
  'Most long studies followed older adults. Their results cannot be applied to children or young adults.',
  'Nobody can tell from a walk or a workout how your own brain will change.',
];
const flow = m('More work, more blood', 'Your muscles work, your heart speeds up, and blood flow to the brain changes too.', 'Arterial CO₂ and brain metabolism are the best supported drivers of flow changes during exercise. Which parts of the brain change, and by how much, is not shown here.', 'move-flow');
const steer = m('Smooth and steady', 'The cerebellum helps time each movement and correct it.', 'Consensus work links the cerebellum to grip force, timing and sensorimotor synchronisation, without one agreed role.', 'move-cerebellum');
const skill = m('Practice leaves a mark', 'When you repeat a new movement, the brain changes along with it.', 'Functional and structural changes accompany motor learning over several time scales. A single session cannot be seen on this model.', 'skill-plasticity');
const soon = [
  { scale: 'soon' as const, when: 'During and just after one session', claim: 'move-acute' },
  { scale: 'soon' as const, when: 'After one session, and at rest after training', claim: 'move-bdnf' },
];

const eatLimits = [
  'No single food or vitamin makes a brain work better in someone who already gets enough.',
  'This is general education. If you have an allergy, a condition or a worry about eating, talk to a health professional.',
];

export const TOPICS: ActivityDefinition[] = [
  // Move
  {
    id: 'walking', category: 'move', name: 'Walking', icon: 'footprints',
    headline: 'Every step is a team effort.',
    simple: 'Walking feels automatic. Your brain still sends each step, feels the ground and keeps you upright.',
    visual: { primary: ['motor', 'balance'], supporting: ['touch'], view: { azimuth: -70, elevation: 28 } },
    mechanisms: [steer, flow], scene: 'loop',
    milestones: [...soon, { scale: 'later', when: 'After a training programme (length not given in the abstract)', claim: 'move-hippocampus' }, { scale: 'later', when: 'Weeks to months, 80 trials together', claim: 'move-long' }],
    claims: ['move-guidance', 'move-children', 'move-mood'], strategies: ['walk', 'move-break'], limits: MOVE_LIMITS,
  },
  {
    id: 'running', category: 'move', name: 'Running', icon: 'timer',
    headline: 'Your brain sets the pace.',
    simple: 'Running needs fast, repeated signals to your legs. Your brain also listens to your breathing and heartbeat.',
    visual: { primary: ['motor', 'body'], supporting: ['balance', 'awake'], view: { azimuth: -75, elevation: 20 } },
    mechanisms: [flow, m('Listening to the body', 'You notice your breath and your heart. The brain keeps track of both.', 'Blood flow regulation during exercise depends on blood gases, blood pressure, nerve activity and cardiac output together.', 'move-flow')], scene: 'vessel',
    milestones: [...soon, { scale: 'later', when: 'After a training programme (length not given in the abstract)', claim: 'move-hippocampus' }, { scale: 'later', when: 'Weeks to months, 80 trials together', claim: 'move-long' }],
    claims: ['move-guidance', 'move-children'], strategies: ['enjoy', 'walk'], limits: MOVE_LIMITS,
  },
  {
    id: 'cycling', category: 'move', name: 'Cycling', icon: 'bike',
    headline: 'Balance, pedals and a busy road.',
    simple: 'Your legs repeat one movement while your eyes and balance do something new every second.',
    visual: { primary: ['balance', 'attention'], supporting: ['motor', 'seeing'], view: { azimuth: -45, elevation: 34 } },
    mechanisms: [steer, m('It becomes a habit', 'At first you think about every push. Later your legs just do it.', 'Motor skill learning moves through acquisition, consolidation and retention, with changing brain involvement.', 'skill-plasticity')], scene: 'loop',
    milestones: [...soon, { scale: 'later', when: 'Weeks to months, 80 trials together', claim: 'move-long' }],
    claims: ['move-guidance'], strategies: ['enjoy', 'skill-move'], limits: [...MOVE_LIMITS, 'Wear a helmet and follow local road rules.'],
  },
  {
    id: 'swimming', category: 'move', name: 'Swimming', icon: 'waves',
    headline: 'Arms, legs and breath in one rhythm.',
    simple: 'Swimming joins big movements with careful breathing. Water also changes how your body feels.',
    visual: { primary: ['touch', 'balance'], supporting: ['motor', 'awake'], view: { azimuth: -70, elevation: 28 } },
    mechanisms: [m('Joining the parts', 'The cerebellum helps your arms, legs and breath arrive at the right time.', 'The cerebellum contributes to sensorimotor synchronisation and timing.', 'move-cerebellum'), flow], scene: 'loop',
    milestones: [...soon, { scale: 'later', when: 'Weeks to months, 80 trials together', claim: 'move-long' }],
    claims: ['move-guidance'], strategies: ['enjoy'], limits: [...MOVE_LIMITS, 'Swim where someone is watching, and learn with a teacher.'],
  },
  {
    id: 'strength', category: 'move', name: 'Strength', icon: 'dumbbell',
    headline: 'Force starts as a signal.',
    simple: 'To lift something, your brain calls on more of the muscle. Good technique is something you learn.',
    visual: { primary: ['motor', 'touch'], supporting: ['goals'], view: { azimuth: -75, elevation: 34 } },
    mechanisms: [m('How hard to grip', 'Your brain works out how much force you need, and adjusts it.', 'Grip force control is among the functions linked to the cerebellum.', 'move-cerebellum'), skill], scene: 'loop',
    milestones: [...soon, { scale: 'later', when: '12 months', claim: 'move-strength' }],
    claims: ['move-guidance'], strategies: ['enjoy', 'move-break'],
    limits: [...MOVE_LIMITS, 'In the 12-month study, test scores improved while whole-brain volume fell. More volume does not simply mean better thinking.', 'Young people should learn strength exercises with a trained adult.'],
  },
  {
    id: 'dancing', category: 'move', name: 'Dancing', icon: 'music',
    headline: 'Music, memory and movement together.',
    simple: 'You hear the beat, remember the steps and move in time. Often you do it with other people.',
    visual: { primary: ['hearing', 'motor'], supporting: ['balance', 'memory'], view: { azimuth: -80, elevation: 18 } },
    mechanisms: [m('Moving in time', 'Your brain matches your steps to the beat.', 'The cerebellum is linked to timing and sensorimotor synchronisation.', 'move-cerebellum'), skill], scene: 'practice',
    milestones: [...soon, { scale: 'later', when: '6 months', claim: 'move-dance' }],
    claims: ['move-long', 'move-guidance'], strategies: ['enjoy', 'skill-move'], limits: [...MOVE_LIMITS, 'The dance study had 38 people. Both groups did equally well on thinking tests.'],
  },
  {
    id: 'sport', category: 'move', name: 'Learning a sport', icon: 'volleyball',
    headline: 'New moves, quick choices.',
    simple: 'A game asks you to watch, decide and act in a moment. With practice, it gets easier to do.',
    visual: { primary: ['habits', 'attention'], supporting: ['motor', 'goals'], view: { azimuth: -65, elevation: 26 } },
    mechanisms: [skill, m('Coordination counts', 'Exercise that trains coordination showed larger average effects on thinking tests.', 'In a meta-regression of 80 trials, coordinative exercise had larger effects than other types; the overall effect was small.', 'move-long')], scene: 'practice',
    milestones: [...soon, { scale: 'later', when: 'Weeks to months, 80 trials together', claim: 'move-long' }],
    claims: ['move-children', 'move-guidance'], strategies: ['skill-move', 'enjoy'], limits: MOVE_LIMITS,
    links: [{ label: 'Try the reaction experiment', hash: '#/experiments/reaction' }],
  },

  // Eat
  {
    id: 'foods', category: 'eat', name: 'Food explorer', icon: 'apple', widget: 'foods',
    headline: 'Pick a food. See what it brings.',
    simple: 'No food is good or bad here. Each one brings some nutrients, and your body uses them in different ways.',
    visual: { primary: ['body'], supporting: ['clock'], view: 'left' },
    mechanisms: [m('From plate to parts', 'Digestion breaks food into pieces small enough to enter your blood.', 'Proteins become amino acids, fats become fatty acids and glycerol, and digestible carbohydrates become simple sugars.', 'food-digest'), m('The brain needs a steady supply', 'Glucose is its main fuel. Your body keeps the level steady.', 'Because supply is tightly regulated, eating more sugar does not simply give the brain more energy.', 'food-glucose')],
    claims: ['food-diverse', 'food-groups'], strategies: ['new-food', 'groups'], limits: eatLimits,
  },
  {
    id: 'journey', category: 'eat', name: 'Food to brain', icon: 'route', widget: 'journey',
    headline: 'Follow one nutrient all the way.',
    simple: 'Choose a nutrient and travel with it. Not every nutrient takes the same road, and some never reach the brain.',
    visual: { primary: ['body'], supporting: ['awake'], view: 'left' },
    mechanisms: [m('A guarded border', 'The brain’s blood vessels have tightly joined walls. Doors in the wall let chosen things through.', 'Tight junctions between endothelial cells limit entry; membrane transporters carry selected nutrients.', 'food-barrier')],
    claims: ['food-amino', 'food-dha', 'food-early', 'food-omega-trials', 'food-pattern-trial'], strategies: ['nutrient'],
    limits: ['The pictures are drawings of an idea, not to scale. Nothing here shows what is in your body.', ...eatLimits],
  },
  {
    id: 'meal', category: 'eat', name: 'Meal builder', icon: 'utensils', widget: 'meal',
    headline: 'Put a meal together.',
    simple: 'Add foods and see which groups and nutrients they bring. There is no score and no perfect plate.',
    visual: { primary: ['body'], supporting: ['goals'], view: 'left' },
    mechanisms: [m('Variety over time', 'Different foods bring different things. Balance happens over days, not in one meal.', 'Dietary guidance describes adequacy, balance, moderation and diversity, applied over a day or a week.', 'food-groups')],
    claims: ['food-diverse', 'food-pattern-trial'], strategies: ['groups', 'new-food'], limits: ['It does not count calories or say how much to eat.', ...eatLimits],
  },

  // Drink
  {
    id: 'thirst', category: 'drink', name: 'Feeling thirsty', icon: 'glass-water', widget: 'thirst',
    headline: 'Thirst is made in the brain.',
    simple: 'Parts of the brain check your blood. When your body needs water, they help create the feeling of thirst.',
    visual: { primary: ['clock', 'body'], supporting: ['relay', 'clashes'], view: 'left' },
    mechanisms: [m('Checking the blood', 'Tiny sensors notice when the blood gets saltier.', 'The OVLT and subfornical organ detect changes in osmolality and hormones. They are too small to appear in this atlas.', 'water-thirst')],
    claims: ['water-regulation'], strategies: ['notice-thirst', 'water-near'], limits: ['The drawing shows an idea. It does not measure how much water you have.'],
  },
  {
    id: 'water', category: 'drink', name: 'What water does', icon: 'droplets',
    headline: 'Water keeps things steady.',
    simple: 'It helps control your temperature and cushions parts such as the spinal cord. Food gives you water too.',
    visual: { primary: ['clock'], supporting: ['awake'], view: 'left' },
    mechanisms: [m('Keeping balance', 'Your kidneys and brain work together to keep water at the right level.', 'Fluid balance is regulated by several linked mechanisms, including thirst.', 'water-regulation'), m('Needs change', 'You need more when it is hot, when you move a lot and when you are ill.', 'Requirements vary with age, climate, activity and health, so there is no universal target.', 'water-role')], scene: 'vessel',
    strategies: ['water-near'], limits: ['There is no single amount that suits everyone. Some health conditions change how much is safe, so follow your doctor’s advice.'],
  },
  {
    id: 'thinking', category: 'drink', name: 'Water and attention', icon: 'brain',
    headline: 'Being very dry can make focus harder.',
    simple: 'In studies, clearly dehydrated people did a little worse on attention tasks. That does not mean extra water makes you smarter.',
    visual: { primary: ['attention', 'goals'], view: { azimuth: -55, elevation: 40 } },
    mechanisms: [m('What the studies did', 'People lost water through heat, exercise or not drinking. Then they did tasks.', 'Pooled effect −0.21 overall and −0.52 for attention, greater when more than 2% of body mass was lost as water.', 'water-thinking')],
    strategies: ['water-near', 'notice-thirst'], limits: ['Never try to dehydrate yourself to test this.', 'It does not show that drinking more than you need improves thinking.'],
    links: [{ label: 'Try the attention experiment', hash: '#/experiments/attention' }],
  },

  // Sleep
  {
    id: 'stages', category: 'sleep', name: 'A night of stages', icon: 'moon', widget: 'stages',
    headline: 'Your sleeping brain is not switched off.',
    simple: 'It moves through lighter sleep, deep sleep and dream-rich sleep, several times a night.',
    visual: { primary: ['awake', 'relay'], supporting: ['clock'], view: 'left' },
    mechanisms: [m('A handover', 'Deep parts of the brain keep you awake. At bedtime they step back.', 'Ascending arousal systems activate the thalamus and cortex; hypothalamic neurons inhibit them during sleep.', 'sleep-switch')],
    claims: ['sleep-amount'], strategies: ['same-time', 'screens-off'], limits: ['The chart is an example night. Real nights differ, and this is not a recording of yours.'],
    links: [{ label: 'See the late night story', hash: '#/scenarios/sleep/understand' }],
  },
  {
    id: 'clock', category: 'sleep', name: 'The daily clock', icon: 'sun', widget: 'clock',
    headline: 'Light tells your brain the time.',
    simple: 'A tiny clock deep in your brain keeps a daily rhythm. Light helps set it.',
    visual: { primary: ['clock'], supporting: ['seeing'], view: 'left' },
    mechanisms: [m('A very small clock', 'It has only about ten thousand cells on each side.', 'The suprachiasmatic nucleus of the hypothalamus is the principal circadian clock.', 'sleep-scn'), m('Two forces', 'One makes you sleepier the longer you are awake. The other follows the time of day.', 'In the two-process model, homeostatic sleep pressure interacts with a circadian process.', 'sleep-pressure')],
    claims: ['sleep-clock-light', 'sleep-light-advice'], strategies: ['dim', 'same-time'], limits: ['Teenagers often get sleepy later than adults. People differ, so the circle shows a pattern, not your timing.'],
  },
  {
    id: 'memory', category: 'sleep', name: 'Sleep and memory', icon: 'book-open', widget: 'sleep-memory',
    headline: 'Sleep can help you keep what you learn.',
    simple: 'After learning, the brain goes back over some of it during sleep. This may help it last.',
    visual: { primary: ['memory'], supporting: ['relay'], view: 'left' },
    mechanisms: [m('Going back over it', 'Cells that were busy while learning become active again in deep sleep.', 'Reactivation of recent representations during slow-wave sleep is a leading account of consolidation, not a settled fact.', 'sleep-memory')], scene: 'synapse',
    claims: ['sleep-memory-limits'], strategies: ['same-time', 'self-test'], limits: ['It is not like copying a file from one place to another.', 'Newer reviews find smaller effects than early studies did.', 'Never go without sleep to test this.'],
    links: [{ label: 'Try the memory experiment', hash: '#/experiments/memory' }],
  },
  {
    id: 'routine', category: 'sleep', name: 'Compare sleep times', icon: 'clock', widget: 'sleep-routine',
    headline: 'How much room does your night have?',
    simple: 'Set a bedtime and a wake time for two routines. See how long each leaves for sleep, and how regular it is.',
    visual: { primary: ['clock', 'awake'], view: 'left' },
    mechanisms: [m('Timing matters too', 'Regular times help as well as enough hours.', 'An expert consensus found consistent sleep timing important for health, safety and performance.', 'sleep-regular')],
    claims: ['sleep-amount', 'digital-bedtime', 'digital-screens'], strategies: ['same-time', 'screens-off', 'dim'],
    limits: ['Time set aside for sleep is not the same as time asleep.', 'It cannot say how you will feel or perform. For lasting sleep problems, talk to a health professional.'],
  },

  // Relax
  {
    id: 'pressure', category: 'relax', name: 'What stress is', icon: 'activity',
    headline: 'Your brain gets your body ready.',
    simple: 'When something feels demanding, several brain areas work together. Your heart may beat faster and you feel alert.',
    visual: { primary: ['feelings', 'clock'], supporting: ['memory', 'goals', 'awake'], view: 'left' },
    mechanisms: [
      m('Two routes to the body', 'One is fast and uses nerves. One is slower and uses hormones.', 'The autonomic nervous system acts within seconds. The hypothalamic–pituitary–adrenal axis acts more slowly through hormones. The balance depends on the challenge.', 'stress-network'),
      m('Many messengers', 'There is no single stress chemical.', 'Monoamines, neuropeptides and steroids act in overlapping places at different times.', 'stress-many'),
      m('A moment or a long time', 'A hard moment passes. Stress that goes on for months is different and studied separately.', 'Associations between prolonged exposure and the brain depend on timing, duration and other factors.', 'stress-prolonged'),
    ], scene: 'stress',
    claims: ['stress-thinking', 'stress-who'], strategies: ['talk', 'quiet', 'next-step'],
    limits: ['The areas do not follow one fixed path, and people respond differently.', 'NeuraLens cannot measure stress or hormones. If stress is hard to cope with, talk to someone you trust or a health professional.'],
  },
  {
    id: 'exam', category: 'relax', name: 'Before an exam', icon: 'graduation-cap', widget: 'story:exam',
    headline: 'The night before an exam.',
    simple: 'Walk through it and choose what to do. There are no wrong answers.',
    visual: { primary: ['feelings', 'goals'], supporting: ['memory'], view: 'left' },
    mechanisms: [m('Less room to think', 'Under pressure, holding many things in mind can be harder.', 'Acute stress impaired working memory and cognitive flexibility on average.', 'stress-thinking')],
    claims: ['stress-rethink'], strategies: ['next-step', 'breathe', 'self-test'], limits: ['A made-up story. Feeling nervous before an exam is common.'],
  },
  {
    id: 'deadline', category: 'relax', name: 'A work deadline', icon: 'briefcase', widget: 'story:deadline',
    headline: 'Too much to do, not enough time.',
    simple: 'A deadline moves closer. See what different choices lead to.',
    visual: { primary: ['clashes', 'goals'], supporting: ['feelings'], view: 'left' },
    mechanisms: [m('Unfinished jobs intrude', 'Jobs you have not finished keep popping up in your mind.', 'Unfulfilled goals produced intrusive thoughts in laboratory tasks, and specific plans removed the effect.', 'stress-plan')],
    claims: ['stress-breaks'], strategies: ['next-step', 'move-break'], limits: ['A made-up story. A plan cannot fix a workload that is too large. Ask for help when it is.'],
  },
  {
    id: 'speaking', category: 'relax', name: 'Speaking in public', icon: 'presentation', widget: 'story:speaking',
    headline: 'Everyone is looking at you.',
    simple: 'Many people find this hard. See why, and what can help.',
    visual: { primary: ['feelings', 'speech'], supporting: ['people', 'body'], view: 'left' },
    mechanisms: [m('Being judged', 'Being watched and judged is a strong trigger in studies.', 'Tasks combining social evaluation and low control showed the largest average cortisol responses across 208 studies.', 'stress-judged')],
    claims: ['stress-rethink', 'stress-breath'], strategies: ['breathe', 'talk'], limits: ['A made-up story. Your own reaction may be quite different.'],
  },
  {
    id: 'alerts', category: 'relax', name: 'Many alerts at once', icon: 'bell', widget: 'story:alerts',
    headline: 'Three messages arrive while you work.',
    simple: 'Each one asks for a little attention. Choose how to handle them.',
    visual: { primary: ['attention', 'clashes'], supporting: ['goals'], view: { azimuth: -60, elevation: 30 } },
    mechanisms: [m('Pulled two ways', 'Part of your brain helps notice when two things compete.', 'Inhibition, working memory and flexibility are the core executive functions used to stay with a goal.', 'learn-executive')],
    claims: ['digital-batch'], strategies: ['batch', 'focus-block'], limits: ['A made-up story with round numbers.'],
    links: [{ label: 'Open the full interruptions story', hash: '#/scenarios/switching/understand' }],
  },
  {
    id: 'breathing', category: 'relax', name: 'Guided breathing', icon: 'wind', widget: 'breathing',
    headline: 'Breathe in, and out.',
    simple: 'Follow the shape at a gentle pace. You can stop at any time.',
    visual: { primary: ['body', 'awake'], view: 'left' },
    mechanisms: [m('What was measured', 'Adults who did breathing exercises said they felt a little less stressed.', 'A small-to-medium average effect on self-reported stress in 12 trials with moderate risk of bias. Hormones are not measured here.', 'stress-breath')],
    claims: ['stress-breath-how'], strategies: ['breathe'], limits: ['If you feel dizzy or uncomfortable, stop and breathe normally.', 'It is not a treatment, and it may not feel helpful to you.'],
  },
  {
    id: 'recover', category: 'relax', name: 'Taking a break', icon: 'armchair', widget: 'break',
    headline: 'Resting is part of the day.',
    simple: 'A quiet moment, a gentle stretch or writing down what is next. Pick one and take your time.',
    visual: { primary: ['body'], supporting: ['goals'], view: 'left' },
    mechanisms: [m('A little fresher', 'After short breaks, people felt slightly more energetic and less tired.', 'Small effects on vigour and fatigue; the overall effect on performance was not significant.', 'stress-breaks'), m('Seeing it differently', 'Thinking about a hard moment in a new way can change how it feels.', 'Cognitive reappraisal engages control regions and modulates the amygdala in imaging studies.', 'stress-rethink')],
    claims: ['stress-who', 'move-mood'], strategies: ['quiet', 'move-break', 'next-step'], limits: ['Short breaks may not be enough after very hard work.'],
  },

  // Learn
  {
    id: 'recall', category: 'learn', name: 'Active recall', icon: 'lightbulb', widget: 'recall',
    headline: 'Try to remember before you look.',
    simple: 'Pulling something out of your memory is practice. Reading it again feels easier, but it often fades sooner.',
    visual: { primary: ['memory', 'goals'], view: 'left' },
    mechanisms: [m('Why testing helps', 'Students who recalled a text kept more of it a week later.', 'Restudy won after 5 minutes; retrieval won after 2 days and 1 week.', 'learn-recall'), m('Connections can change', 'Experience can make signals between cells stronger or weaker.', 'Synaptic plasticity is studied mostly in the laboratory. A quiz score does not show it.', 'learn-synapse')], scene: 'synapse',
    claims: ['learn-techniques'], strategies: ['self-test', 'space'], limits: ['Your score here says how you did on five facts, nothing more.'],
    links: [{ label: 'Try the memory experiment', hash: '#/experiments/memory' }],
  },
  {
    id: 'spacing', category: 'learn', name: 'Spaced practice', icon: 'calendar-days', widget: 'spacing',
    headline: 'A little, and then again later.',
    simple: 'Coming back to something after a gap helps it last. Plan when to look again.',
    visual: { primary: ['memory'], supporting: ['goals'], view: 'left' },
    mechanisms: [m('Gaps help', 'The longer you want to remember, the longer the best gap.', 'Across 317 experiments, the optimal spacing grew with the retention interval.', 'learn-spacing')],
    claims: ['learn-techniques', 'sleep-memory'], strategies: ['space', 'self-test'], limits: ['There is no perfect schedule. The dates are a suggestion you can change.'],
  },
  {
    id: 'practice', category: 'learn', name: 'Practising a skill', icon: 'repeat', widget: 'skill',
    headline: 'Do it again, and watch it change.',
    simple: 'Repeat one short key pattern. Your times come from what you do here.',
    visual: { primary: ['motor', 'habits'], supporting: ['balance'], view: { azimuth: -70, elevation: 28 } },
    mechanisms: [skill, m('You learn what you practise', 'Getting faster here mostly means you are faster at this.', 'Strong evidence for trained tasks and little for distant ones.', 'learn-training')], scene: 'practice',
    strategies: ['skill-move', 'space'], limits: ['Getting faster at one pattern does not show that your brain changed or that you improved in general.'],
  },
  {
    id: 'reading', category: 'learn', name: 'Reading', icon: 'book-open', widget: 'reading',
    headline: 'Marks on a page become a story.',
    simple: 'Reading joins seeing, language and meaning. People had to learn it. No one is born able to read.',
    visual: { primary: ['reading', 'hearing'], supporting: ['seeing', 'speech'], view: { azimuth: -80, elevation: -14 } },
    mechanisms: [m('Reading reshapes seeing', 'Learning to read changes how part of the visual system works.', 'Literacy reorganises the ventral occipito-temporal pathway and links letters with speech sounds.', 'learn-reading')],
    claims: ['people-language', 'learn-recall'], strategies: ['self-test'], limits: ['Three questions about one short text are not a reading test.'],
  },
  {
    id: 'switching', category: 'learn', name: 'Switching tasks', icon: 'shuffle',
    headline: 'Changing jobs has a cost.',
    simple: 'Each time you switch, your brain has to bring back the new rules. This usually takes a moment.',
    visual: { primary: ['goals', 'clashes'], supporting: ['attention'], view: { azimuth: -120, elevation: 22 } },
    mechanisms: [m('Loading the rules', 'After a switch, people are usually a little slower.', 'Task-switch costs are a robust laboratory finding, reduced but not removed by preparation.', 'switch-cost'), m('Linked skills', 'Stopping, holding and switching work together.', 'Inhibition, working memory and cognitive flexibility are described as core executive functions.', 'learn-executive')],
    claims: ['learn-training'], strategies: ['one-task', 'focus-block'], limits: ['Switching is a normal skill, not a fault.'],
    links: [{ label: 'Try the switching experiment', hash: '#/experiments/switching' }, { label: 'Open the interruptions story', hash: '#/scenarios/switching/understand' }],
  },
  {
    id: 'new-skill', category: 'learn', name: 'Starting something new', icon: 'sprout', widget: 'new-skill',
    headline: 'Being a beginner is a stage.',
    simple: 'At the start you think about every step. Later, some steps need less thought.',
    visual: { primary: ['goals', 'habits'], supporting: ['motor'], view: { azimuth: -75, elevation: 24 } },
    mechanisms: [skill, m('Habits take their own time', 'It can take weeks or many months, and missing a day is fine.', 'Estimates ran from 18 to 254 days for simple daily behaviours.', 'habit-time')], scene: 'practice',
    claims: ['learn-training'], strategies: ['skill-move', 'space'], limits: ['Four different things are often called “brain change”: changes in activity, in synapses, in structure on scans, and in test results. They are not the same, and none can be read from the others.'],
  },

  // Connect
  {
    id: 'conversation', category: 'connect', name: 'A conversation', icon: 'message-circle', widget: 'story:conversation',
    headline: 'Taking turns is fast work.',
    simple: 'You listen, understand and get your answer ready, almost at once.',
    visual: { primary: ['hearing', 'speech'], supporting: ['people', 'goals'], view: 'left' },
    mechanisms: [m('Words to meaning', 'Areas at the side of the brain work together on words and sentences.', 'Temporo-frontal networks support syntax and semantics; syntax is mostly left-lateralised.', 'people-language')],
    claims: ['people-together'], strategies: ['chat'], limits: ['Sign languages and other ways of communicating are full languages too. This lesson uses speech as its example.'],
  },
  {
    id: 'listening', category: 'connect', name: 'Listening to a friend', icon: 'ear', widget: 'story:listening',
    headline: 'Listening is something you do.',
    simple: 'You follow the words, notice the tone and think about how your friend feels.',
    visual: { primary: ['hearing', 'people'], supporting: ['feelings', 'self'], view: 'left' },
    mechanisms: [m('Following along', 'When listeners understood a story well, their brain activity followed the speaker’s more closely.', 'Speaker–listener coupling measured with functional MRI and recorded stories.', 'people-listening'), m('Guessing what others think', 'Some areas are often active when we think about someone’s thoughts.', 'Medial prefrontal cortex and posterior temporo-parietal junction overlapped across tasks.', 'people-minds')],
    strategies: ['chat', 'talk'], limits: ['Nothing here measures how social or caring you are.'],
  },
  {
    id: 'teamwork', category: 'connect', name: 'Working together', icon: 'handshake', widget: 'story:teamwork',
    headline: 'Two people, one goal.',
    simple: 'You keep the shared goal in mind and watch what the other person is doing.',
    visual: { primary: ['goals', 'people'], supporting: ['attention'], view: { azimuth: -60, elevation: 28 } },
    mechanisms: [m('Taking part is different', 'Your brain works differently when you join in than when you only watch.', 'Interaction and observation appear to rely on partly different processes.', 'people-together')],
    claims: ['people-minds'], strategies: ['group'], limits: ['Research with two people at once is still young.'],
  },
  {
    id: 'group', category: 'connect', name: 'In a group', icon: 'users', widget: 'story:group',
    headline: 'Many voices at once.',
    simple: 'You choose who to listen to, when to speak and when to rest.',
    visual: { primary: ['attention', 'hearing'], supporting: ['people', 'feelings'], view: { azimuth: -65, elevation: 22 } },
    mechanisms: [m('Links, not proof', 'Older adults with more social activity did better on some tests. We cannot say which came first.', 'Mostly observational evidence in healthy adults over 50.', 'people-older')],
    claims: ['people-together'], strategies: ['group', 'quiet'], limits: ['Some people enjoy groups and some prefer one friend. Neither is better for being human.'],
  },

  // Focus
  {
    id: 'scrolling', category: 'focus', name: 'Endless scrolling', icon: 'smartphone',
    headline: 'Why is it hard to stop?',
    simple: 'Each swipe might bring something new. Your brain learns what is worth checking again.',
    visual: { primary: ['reward', 'goals'], supporting: ['seeing', 'habits'], view: 'left' },
    mechanisms: [m('Learning what to seek', 'Reward systems help you learn what to go back to. This is true of many things, not just phones.', 'The reward circuit is studied with rewards in general. It does not show that a feed harms the brain.', 'reward-circuit'), m('Cues and habits', 'Doing the same thing in the same place makes it more automatic.', 'Goal-directed and habitual control are described as partly separate systems.', 'habit')],
    claims: ['habit-time'], strategies: ['swap', 'batch'], limits: ['Scrolling is not shown here to damage the brain or to cause ADHD.', 'Nobody can read a dopamine level from how long you scroll.'],
    links: [{ label: 'Open the scrolling story', hash: '#/scenarios/doomscrolling/understand' }, { label: 'Compare two scrolling routines', hash: '#/scenarios/doomscrolling/compare' }],
  },
  {
    id: 'notifications', category: 'focus', name: 'Notifications', icon: 'bell-ring', widget: 'checks',
    headline: 'A small sound, a big pull.',
    simple: 'A sudden alert can take your attention, even if you do not pick up the phone.',
    visual: { primary: ['attention', 'clashes'], supporting: ['hearing', 'goals'], view: { azimuth: -60, elevation: 30 } },
    mechanisms: [m('Two kinds of attention', 'One you aim yourself. The other is caught by sudden things.', 'Goal-directed and stimulus-driven attention are described as partly separate systems.', 'attention-systems')],
    claims: ['digital-batch'], strategies: ['batch', 'swap'], limits: ['Some alerts matter. Keep the ones you need for safety and family.'],
    links: [{ label: 'Open the interruptions story', hash: '#/scenarios/switching/understand' }, { label: 'Try the switching experiment', hash: '#/experiments/switching' }],
  },
  {
    id: 'deep-focus', category: 'focus', name: 'A quiet session', icon: 'target', widget: 'timer',
    headline: 'One thing for a while.',
    simple: 'Choose a task, choose a length and start. You can stop early, and that is fine.',
    visual: { primary: ['goals', 'attention'], supporting: ['clashes'], view: { azimuth: -55, elevation: 40 } },
    mechanisms: [m('Holding the goal', 'Part of your brain helps keep the aim in mind and ignore the rest.', 'Prefrontal cortex is proposed to maintain goals that bias processing elsewhere.', 'goal')],
    claims: ['stress-plan', 'stress-breaks'], strategies: ['focus-block', 'move-break'], limits: ['There is no best session length for everyone.'],
    links: [{ label: 'Open the deep focus story', hash: '#/scenarios/focus/understand' }, { label: 'Try the focus experiment', hash: '#/experiments/focus' }],
  },
  {
    id: 'evening', category: 'focus', name: 'Screens at night', icon: 'moon-star',
    headline: 'Late screens and sleep.',
    simple: 'What you watch can keep you awake, and time on a phone is time not asleep.',
    visual: { primary: ['clock', 'awake'], supporting: ['reward'], view: 'left' },
    mechanisms: [m('A link in children', 'Children who used devices at bedtime were more likely to sleep too little.', 'An association in cross-sectional studies. It cannot show the cause.', 'digital-bedtime'), m('What experts agree on', 'What young people watch before bed can disturb sleep.', 'Consensus covered children and adolescents. The panel did not agree on every statement about adults.', 'digital-screens')],
    strategies: ['screens-off', 'dim', 'swap'], limits: ['The effect of screen light on its own is still debated.'],
    links: [{ label: 'Compare sleep times', hash: '#/lifestyle/sleep/routine' }, { label: 'See the late night story', hash: '#/scenarios/sleep/understand' }],
  },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
export const topicsOf = (id: CategoryId) => TOPICS.filter((t) => t.category === id);
export const isCategory = (page: string | undefined): page is CategoryId => CATEGORIES.some((c) => c.id === page);
export const isLifePage = (page: string | undefined): page is LifePage =>
  isCategory(page) || ['home', 'day', 'compare', 'plan', 'progress'].includes(page ?? '');
export const isTopic = (page: LifePage, topic: string | undefined): topic is string => TOPICS.some((t) => t.category === page && t.id === topic);
export const topicFor = (page: CategoryId, topic: string | null) => topicsOf(page).find((t) => t.id === topic) ?? topicsOf(page)[0];

/** Where an experiment's task connects to everyday life. It never explains one person's result. */
export const EXPERIMENT_CONNECTIONS: ExperimentConnection[] = [
  { experiment: 'reaction', category: 'sleep', topic: 'routine', why: 'Sleep research often uses reaction tasks like this one.', limit: 'One run cannot show whether you slept well.' },
  { experiment: 'memory', category: 'learn', topic: 'recall', why: 'See how recalling something can help you keep it.', limit: 'This score is about one short list, not your memory in general.' },
  { experiment: 'switching', category: 'focus', topic: 'notifications', why: 'See what everyday alerts have in common with this task.', limit: 'A slower switch here does not measure how you work.' },
  { experiment: 'attention', category: 'relax', topic: 'alerts', why: 'See how attention is pulled in an everyday moment.', limit: 'One run does not measure your attention in daily life.' },
  { experiment: 'focus', category: 'focus', topic: 'deep-focus', why: 'Try a quiet session with a task you choose.', limit: 'The interruption here is a simple one. Real ones differ.' },
];
export const connectionFor = (id: string) => EXPERIMENT_CONNECTIONS.find((c) => c.experiment === id);
