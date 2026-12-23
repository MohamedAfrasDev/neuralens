/** Small things a person can choose to try. Educational suggestions, never a prescription. */
import type { CategoryId, PracticalStrategy } from './types';

const s = (id: string, category: CategoryId, title: string, instruction: string, why: string, claim: string): PracticalStrategy => ({ id, category, title, instruction, why, claim });

export const STRATEGIES: PracticalStrategy[] = [
  s('walk', 'move', 'Take a walk', 'Pick a safe route you like and walk it at a pace that suits you.', 'Any movement counts, and some is better than none.', 'move-guidance'),
  s('enjoy', 'move', 'Do a movement you enjoy', 'Dance, play, swim, garden. Choose the one you look forward to.', 'Many kinds of activity count.', 'move-guidance'),
  s('move-break', 'move', 'Stand up and move for a few minutes', 'When you finish a task, get up, stretch or walk around the room.', 'Short breaks can help people feel a bit fresher.', 'stress-breaks'),
  s('skill-move', 'move', 'Practise one movement skill', 'Repeat one small move, such as a ball throw or a dance step, and notice what changes.', 'Learning a movement goes along with changes in the brain.', 'skill-plasticity'),
  s('groups', 'eat', 'Notice the food groups in a meal', 'Look at one meal today and name the groups on the plate. Nothing needs to be left out.', 'Each group adds something different.', 'food-groups'),
  s('new-food', 'eat', 'Try a different plant food', 'Choose a fruit, vegetable or pulse you have not had this week.', 'Variety is part of what healthy diets share.', 'food-diverse'),
  s('nutrient', 'eat', 'Follow one nutrient', 'Pick a food you eat often and trace one nutrient in the food journey.', 'Knowing the route makes food labels easier to read.', 'food-digest'),
  s('water-near', 'drink', 'Keep water within reach', 'Fill a cup or bottle and put it where you can see it. Drink when you want to.', 'Needs change with heat and activity, so having water nearby helps.', 'water-role'),
  s('notice-thirst', 'drink', 'Notice when you feel thirsty', 'Once today, stop and ask what your body is telling you.', 'Thirst is a feeling your brain helps to make.', 'water-thirst'),
  s('same-time', 'sleep', 'Keep similar sleep times', 'Choose a bedtime and wake time you can keep on most days.', 'Experts agree that regular timing matters.', 'sleep-regular'),
  s('screens-off', 'sleep', 'Put screens away before bed', 'Switch devices off about 30 minutes before you want to sleep.', 'Public health advice lists this as a good sleep habit.', 'sleep-amount'),
  s('dim', 'sleep', 'Dim the lights in the evening', 'Turn down bright lights in the last hours of the day, and get daylight in the morning.', 'Light helps set the daily clock.', 'sleep-light-advice'),
  s('breathe', 'relax', 'Breathe gently for a few minutes', 'Use the guided breathing at a comfortable pace. Stop whenever you like.', 'Adults in trials reported feeling a little less stressed.', 'stress-breath'),
  s('quiet', 'relax', 'Take a quiet break', 'Sit somewhere calm for five minutes with nothing to do.', 'Short breaks can help people feel a bit fresher.', 'stress-breaks'),
  s('talk', 'relax', 'Tell someone you trust', 'If something is worrying you, share it with a friend, family member or teacher.', 'Talking to people is part of WHO’s advice on stress.', 'stress-who'),
  s('next-step', 'relax', 'Write down the next step', 'For one unfinished job, write what you will do, when and where.', 'In studies, a specific plan stopped unfinished jobs intruding.', 'stress-plan'),
  s('self-test', 'learn', 'Close the book and recall', 'After reading a page, close it and say or write what you remember. Then check.', 'Recalling helped students remember for longer.', 'learn-recall'),
  s('space', 'learn', 'Spread practice over days', 'Split one long session into shorter ones on different days.', 'Spaced practice is one of the best supported study methods.', 'learn-techniques'),
  s('one-task', 'learn', 'Finish one part before switching', 'Choose a small part of the work and stay with it to the end.', 'Holding a goal and switching between goals draw on linked skills.', 'learn-executive'),
  s('chat', 'connect', 'Have a conversation with full attention', 'Put your phone away and listen to one person for ten minutes.', 'Joining in is different for the brain from only watching.', 'people-together'),
  s('group', 'connect', 'Do something with other people', 'Cook, play, walk or make something together.', 'It brings language, attention and understanding others together.', 'people-together'),
  s('batch', 'focus', 'Check messages at set times', 'Pick a few times a day to check, and keep alerts quiet in between.', 'One study reports that batching notifications can improve well-being.', 'digital-batch'),
  s('focus-block', 'focus', 'Try one quiet work session', 'Choose a task and a length. Put the phone out of reach until it ends.', 'A clear plan leaves less to hold in mind.', 'stress-plan'),
  s('swap', 'focus', 'Choose something else to reach for', 'Decide what you will do when you feel like scrolling: a book, a walk, a call.', 'Doing the same thing in the same situation is how habits form.', 'habit-time'),
];

export const strategyById = (id: string): PracticalStrategy => {
  const found = STRATEGIES.find((x) => x.id === id);
  if (!found) throw new Error(`Unknown strategy ${id}`);
  return found;
};
