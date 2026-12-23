/**
 * The first level of every explanation: short, everyday words. The fuller wording stays in the
 * scenario data and the research stays in the claims; nothing here adds a finding.
 */
import type { RelationId } from './relations';
import type { Scenario } from './scenarios';

export interface PlainStep {
  /** Heading the moment sits under on the story timeline. */
  chapter: string;
  headline: string;
  /** Under 35 words. */
  simple: string;
  /** Asked when there is more than one way on. */
  ask?: string;
}

const s = (chapter: string, headline: string, simple: string, ask?: string): PlainStep => ({ chapter, headline, simple, ask });

export const STEPS: Record<string, Record<string, PlainStep>> = {
  doomscrolling: {
    study: s('Studying', 'You are studying', 'You are reading a chapter. Your brain is keeping your goal in mind: finish it.'),
    notify: s('Phone lights up', 'Your phone lights up', 'Something new catches your attention. Noticing it is normal.', 'Your phone just buzzed. What would you do?'),
    glance: s('Looking', 'You look at the phone', 'Your eyes move to the screen. Your place in the book has to wait.', 'You have read the alert. What next?'),
    feed: s('Scrolling', 'You start scrolling', 'New things keep arriving. There is no natural place to stop.', 'Keep looking, or stop?'),
    updates: s('Scrolling', 'You keep checking', 'Checking can start to happen by habit, even when you do not really want to.', 'Refresh again, or put it down?'),
    decide: s('Choosing', 'You choose to stop', 'You notice that scrolling is getting in the way. That gives you a chance to choose.'),
    hold: s('Choosing', 'You keep reading', 'You stay with your book. The unread alert may still pull at you.'),
    defer: s('Choosing', 'You save it for later', 'You decide when the phone gets your attention. That is one less thing to keep deciding.'),
    break: s('Break', 'It is break time', 'You picked this moment. What you do with it is up to you.', 'What do you do with your break?'),
    return: s('Back to study', 'You find your place again', 'You read the last part again to remember where you were.'),
    done: s('Finished', 'Study time ends', 'This is one way the hour could go. Another choice gives another story.'),
  },
  switching: {
    write: s('Writing', 'You are writing a report', 'You are thinking about one job: what to say and how to say it.'),
    ping: s('Question', 'Someone asks a question', 'Now two jobs want you. You choose which one comes first.', 'A colleague needs a number. What would you do?'),
    breakpoint: s('Writing', 'You finish your paragraph', 'When a piece of work is complete, there is less to remember.'),
    shift: s('Switching', 'You change jobs', 'Your brain has to set aside one set of rules and pick up another.'),
    answer: s('Switching', 'You check the numbers', 'Bits of the first job can stay on your mind.', 'How do you go back to your report?'),
    rebuild: s('Back to writing', 'Where was I?', 'You reread to remember what you were saying.'),
    noted: s('Back to writing', 'Your note helps', 'The note you left tells you the next step.'),
    batch: s('Writing', 'You keep writing', 'You stay on one job. The question is noted for later.'),
    done: s('Finished', 'Back in the report', 'Changing jobs is sometimes needed. What matters is how often and when.'),
  },
  focus: {
    plan: s('Getting ready', 'A hard task is waiting', 'A clear goal helps you stay on it.', 'How will you start?'),
    protected: s('Working', 'You work with no alerts', 'Your attention stays where you put it.'),
    open: s('Working', 'You work with alerts on', 'Same job, but more things can call for you.'),
    interrupt: s('Interrupted', 'A message pops up', 'Something new asks for your attention. Noticing it is normal.', 'Do you reply now?'),
    reply: s('Interrupted', 'You reply', 'You are now thinking about the message, not the problem.'),
    recover: s('Back to work', 'You find your place again', 'The half-done step has to be remembered or done again.'),
    resist: s('Back to work', 'You stay on the problem', 'It takes a moment of effort, and you keep your place.'),
    urge: s('A thought', 'You remember an errand', 'Distractions can come from inside your own head too.', 'What do you do with the thought?'),
    jot: s('Back to work', 'You write it down', 'The thought is safe, so you can keep working.'),
    done: s('Finished', 'You check your work', 'Look at what got done and how it felt.'),
  },
  sleep: {
    late: s('Night', 'It is late and work is left', 'This is a pretend evening. Please do not stay up to test it.', 'It is 23:00. What would you do?'),
    work: s('Staying up', 'You work late', 'More gets done tonight. The alarm does not move.'),
    scroll: s('Staying up', 'The phone keeps you up', 'Time on the screen comes out of your sleep time.'),
    full: s('Sleep', 'You get a full night', 'Your brain moves from being awake to sleeping.'),
    short: s('Sleep', 'You get a short night', 'There is less time in bed. Nobody can say exactly how you would feel.'),
    rested: s('Morning', 'Morning, rested', 'In studies, people with more time in bed stayed about as quick as before.'),
    tired: s('Morning', 'Morning, short of sleep', 'In studies, tired groups missed more signals. You might differ.', 'What happens next?'),
    pattern: s('Many nights', 'Short nights add up', 'In one study, mistakes kept growing, even when people did not feel much sleepier.'),
    routine: s('New plan', 'You plan regular sleep', 'A calm routine protects your time for sleep.'),
  },
};

export const plainStep = (scenario: string, node: string): PlainStep => STEPS[scenario][node];

/** What an area helps with, and one plain sentence. None of these is the area's only job. */
export const AREAS: Record<string, { tag: string; role: string }> = {
  prefrontal: { tag: 'Planning', role: 'Helps you plan and stay on task.' },
  parietal: { tag: 'Attention', role: 'Helps you point your attention at things.' },
  occipital: { tag: 'Seeing', role: 'Helps you make sense of what you see.' },
  insula: { tag: 'Noticing', role: 'Helps you notice things that matter.' },
  acc: { tag: 'Catching clashes', role: 'Helps you notice when two things pull different ways.' },
  'ventral-striatum': { tag: 'Rewards', role: 'Helps you learn what feels rewarding.' },
  striatum: { tag: 'Habits', role: 'Helps actions become habits.' },
  thalamus: { tag: 'Relay', role: 'Passes signals along and helps you stay alert.' },
  hippocampus: { tag: 'Memory', role: 'Helps you form and organise memories.' },
  amygdala: { tag: 'Feelings', role: 'Helps you react to things that feel important.' },
  brainstem: { tag: 'Awake and asleep', role: 'Helps keep you awake or lets you sleep.' },
};

export const LINKS: Record<RelationId, { name: string; simple: string }> = {
  salience: { name: 'Noticing something', simple: 'These areas may work together to say “look at this”.' },
  value: { name: 'Learning from rewards', simple: 'These areas help weigh whether something is worth it.' },
  looking: { name: 'Looking closely', simple: 'What you see gets picked out for attention.' },
  habit: { name: 'Choice and habit', simple: 'Choosing on purpose and acting from habit meet here.' },
  control: { name: 'Making a choice', simple: 'Noticing a clash helps you decide what to do.' },
  rules: { name: 'Remembering your goal', simple: 'You hold a goal and point attention at it.' },
  place: { name: 'Finding your place', simple: 'Your goal and your memory help you pick up again.' },
  wake: { name: 'Staying awake', simple: 'These help keep you alert.' },
  alert: { name: 'Being alert and in charge', simple: 'Being awake enough to stay in control.' },
  emotion: { name: 'Calming big feelings', simple: 'One study looked at how these two work together when tired.' },
};

/** Steps in a row that share a chapter become one stop on the timeline; every step is kept. */
export function chapters(scenario: Scenario, path: readonly string[]) {
  const list: { title: string; steps: number[] }[] = [];
  path.forEach((id, i) => {
    const title = plainStep(scenario.id, id).chapter;
    const last = list[list.length - 1];
    if (last?.title === title) last.steps.push(i);
    else list.push({ title, steps: [i] });
  });
  return list;
}

export const ENDING: Record<string, string> = {
  doomscrolling: 'You finished your study time.',
  switching: 'You finished your writing session.',
  focus: 'You finished your work session.',
  sleep: 'You reached the end of this story.',
};
