/**
 * Scenarios as directed graphs: the person's choices decide which events follow. Minutes are round
 * illustrative numbers used only for time arithmetic. Nothing here is a biological prediction.
 */
import type { ViewDirection } from '@/engine/BrainEngine';
import type { RelationId } from './relations';

export type Task = 'study' | 'work' | 'phone' | 'message' | 'break' | 'evening' | 'sleep' | 'test';

export const TASK_LABEL: Record<Task, string> = {
  study: 'Studying',
  work: 'Working',
  phone: 'On the phone',
  message: 'Messages',
  break: 'Break',
  evening: 'Evening',
  sleep: 'Sleep',
  test: 'Attention task',
};

/** A small drawing of what is happening around the person. All text is invented and mild. */
export interface Scene {
  kind: 'phone' | 'document' | 'schedule';
  heading: string;
  lines: string[];
  /** A banner that arrives on top. */
  alert?: string;
}

export interface Choice {
  label: string;
  to: string;
  consequence: string;
  claim?: string;
}

export interface Node {
  id: string;
  label: string;
  title: string;
  text: string;
  task: Task;
  /** Illustrative length of this moment. */
  minutes: number;
  scene: Scene;
  primary: string[];
  supporting: string[];
  relations: RelationId[];
  view: ViewDirection;
  claims: string[];
  /** Empty at the end of a path. */
  choices: Choice[];
}

export interface Strategy {
  title: string;
  why: string;
  claim: string;
}

export interface Scenario {
  id: string;
  name: string;
  headline: string;
  summary: string;
  start: string;
  nodes: Node[];
  /** Two example paths for the single-session comparison, as node ids from the start. */
  patterns: Record<'a' | 'b', { label: string; path: string[] }>;
  experiment: 'switching' | 'focus' | 'reaction' | null;
  experimentNote: string;
  strategies: Strategy[];
  limitations: string[];
}

type Brain = [primary: string[], supporting: string[], relations: RelationId[], view: ViewDirection, claims: string[]];
const node = (
  id: string,
  task: Task,
  minutes: number,
  label: string,
  title: string,
  text: string,
  [primary, supporting, relations, view, claims]: Brain,
  scene: Scene,
  choices: Choice[] = [],
): Node => ({ id, task, minutes, label, title, text, primary, supporting, relations, view, claims, scene, choices });
const go = (label: string, to: string, consequence: string, claim?: string): Choice => ({ label, to, consequence, claim });
const phone = (heading: string, lines: string[], alert?: string): Scene => ({ kind: 'phone', heading, lines, alert });
const doc = (heading: string, lines: string[], alert?: string): Scene => ({ kind: 'document', heading, lines, alert });
const plan = (heading: string, lines: string[]): Scene => ({ kind: 'schedule', heading, lines });

export const SCENARIOS: Scenario[] = [
  {
    id: 'doomscrolling',
    name: 'Doomscrolling',
    headline: 'The doomscrolling loop',
    summary: 'A news alert interrupts your studying. What you choose changes what happens next.',
    start: 'study',
    nodes: [
      node('study', 'study', 15, 'Studying', 'You are reading for an exam', 'You are holding a goal in mind: finish this chapter.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', ['goal']],
        doc('Chapter 4: Memory', ['Encoding, storage, retrieval', 'Page 12 of 30']),
        [go('Carry on reading', 'notify', 'A few minutes in, your phone lights up.')]),
      node('notify', 'study', 1, 'Alert', 'A news alert arrives', 'A salient signal competes with your goal before you have decided anything.',
        [['insula'], ['acc'], ['salience'], 'left', ['notification', 'salience']],
        doc('Chapter 4: Memory', ['Encoding, storage, retrieval', 'Page 14 of 30'], 'News · Developing story: transport strike announced'),
        [go('Check it now', 'glance', 'Your reading stops here.', 'notification'),
         go('Ignore it', 'hold', 'You keep reading, though the alert may still pull at you.', 'notification'),
         go('Save it for the break', 'defer', 'You decide when the phone gets your attention.')]),
      node('glance', 'phone', 2, 'Glance', 'You open the alert', 'Your eyes and attention move to the screen. The chapter has to be held or rebuilt.',
        [['occipital', 'parietal'], ['insula'], ['looking', 'salience'], 'superior', ['attention-systems']],
        phone('News', ['Transport strike announced', 'Services may change next week']),
        [go('Scroll the feed', 'feed', 'One story leads to a list with no natural end.', 'habit'),
         go('Close it and go back', 'return', 'A short detour, then the work of finding your place.')]),
      node('feed', 'phone', 10, 'Feed', 'Scrolling the feed', 'Novel items keep arriving. Reward and salience systems respond to many kinds of events, not only to news.',
        [['ventral-striatum', 'insula'], ['occipital'], ['value', 'looking'], 'default', ['reward-circuit', 'doom-definition']],
        phone('Feed', ['What the strike means for commuters', 'Live: reactions pour in', 'Ten things to know']),
        [go('Keep looking for updates', 'updates', 'You are now searching for more of the same.', 'doom-correlates'),
         go('Stop here', 'decide', 'You notice the time and choose to stop.')]),
      node('updates', 'phone', 15, 'Updates', 'Looking for more bad news', 'Checking can start to run on cues and worry more than on what you want right now.',
        [['striatum', 'amygdala'], ['ventral-striatum', 'prefrontal'], ['habit', 'value'], 'right', ['habit', 'doom-correlates']],
        phone('Feed', ['Disruption could widen', 'Comments: this will be chaos', 'Refresh for more']),
        [go('Refresh again', 'feed', 'The loop returns to the feed.', 'habit'),
         go('Put the phone down', 'decide', 'You break the loop.')]),
      node('decide', 'phone', 1, 'Stop', 'Deciding to stop', 'Noticing that scrolling conflicts with your goal is a chance to choose. This is not a test of character.',
        [['prefrontal', 'acc'], [], ['control'], 'left', ['conflict']],
        phone('Screen time', ['The chapter is still open', 'Lock the phone?']),
        [go('Return to the chapter', 'return', 'Back to the task.')]),
      node('return', 'study', 4, 'Rebuild', 'Finding your place again', 'You reread to recover where you were. The news may still be on your mind.',
        [['prefrontal', 'hippocampus'], ['acc'], ['place', 'control'], 'left', ['sequence-errors']],
        doc('Chapter 4: Memory', ['Rereading page 13…', 'Page 14 of 30']),
        [go('Finish the study block', 'done', 'The block ends later than it might have, or with less covered.')]),
      node('hold', 'study', 2, 'Hold', 'Keeping the goal', 'Staying with the task takes some control while the alert is still unread.',
        [['prefrontal', 'acc'], ['parietal'], ['control', 'rules'], 'left', ['goal', 'conflict']],
        doc('Chapter 4: Memory', ['Encoding, storage, retrieval', 'Page 15 of 30'], 'News · 1 unread'),
        [go('Finish the study block', 'done', 'You keep your place.')]),
      node('defer', 'study', 2, 'Defer', 'Scheduling the check', 'A plan settles when you will look, so there is less to decide again and again.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', ['goal']],
        doc('Chapter 4: Memory', ['Note: check news at the break', 'Page 15 of 30']),
        [go('Work until the break', 'break', 'The planned break arrives.')]),
      node('break', 'break', 5, 'Break', 'Your planned break', 'You chose this moment. What you do with it is still open.',
        [['prefrontal'], ['ventral-striatum'], ['value'], 'default', ['goal']],
        phone('News', ['Transport strike announced', '1 story to read']),
        [go('Read one story, then stop', 'done', 'You are informed, with a clear end.'),
         go('Scroll the feed', 'feed', 'A break can grow when the feed has no end.', 'habit'),
         go('Stretch instead', 'done', 'The news can wait; nothing requires you to follow it live.')]),
      node('done', 'study', 10, 'Wrap up', 'The study block ends', 'Compare this path with another. Each is one possibility, not what must happen.',
        [['prefrontal'], ['hippocampus'], ['place'], 'left', []],
        doc('Chapter 4: Memory', ['Summary notes written', 'End of block'])),
    ],
    patterns: {
      a: { label: 'Checking the phone now', path: ['study', 'notify', 'glance', 'feed', 'updates', 'feed', 'decide', 'return', 'done'] },
      b: { label: 'Waiting until a break', path: ['study', 'notify', 'defer', 'break', 'done'] },
    },
    experiment: 'switching',
    experimentNote: 'NeuraLens does not measure doomscrolling. This task measures something narrower that moving between studying and a phone involves: how your responses on a simple task differ just after its rule changes.',
    strategies: [
      { title: 'Turn off notifications you do not need', why: 'An alert can disrupt a task even if you never open it.', claim: 'notification' },
      { title: 'Choose times to check the news', why: 'A set time replaces cue-driven checking with a decision.', claim: 'habit' },
      { title: 'Make the phone harder to reach', why: 'Habits depend on context, so changing it can weaken the prompt.', claim: 'habit' },
      { title: 'Try a limited period without mobile internet', why: 'One trial found benefits over two weeks, though it removed far more than news feeds.', claim: 'mobile-rct' },
    ],
    limitations: [
      'No brain-imaging model of doomscrolling is used here. Regions come from related reward, salience, habit and attention research.',
      'The stage order is a teaching device. These processes overlap and do not run in a fixed sequence.',
    ],
  },
  {
    id: 'switching',
    name: 'Task switching',
    headline: 'The cost of switching',
    summary: 'A question arrives while you are writing. When you answer it changes how often you switch.',
    start: 'write',
    nodes: [
      node('write', 'work', 20, 'Writing', 'You are drafting a report', 'One set of goals and rules is in play: what to say, to whom, in what order.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', ['goal']],
        doc('Quarterly report', ['2. Findings', 'The main change this quarter is…']),
        [go('Keep drafting', 'ping', 'A colleague sends a question.')]),
      node('ping', 'work', 1, 'Message', 'A colleague asks a question', 'A second goal is now on offer. Which one you serve is a choice.',
        [['insula', 'acc'], ['prefrontal'], ['salience'], 'left', ['notification']],
        doc('Quarterly report', ['The main change this quarter is…'], 'Sam · Can you check last month’s figures?'),
        [go('Answer now', 'shift', 'You switch mid-sentence.', 'switch-cost'),
         go('Finish the paragraph first', 'breakpoint', 'You will switch at a natural break.'),
         go('Answer at 11:00 with the others', 'batch', 'You keep one rule set for longer.')]),
      node('breakpoint', 'work', 3, 'Finish', 'Closing the thought', 'There is less left to hold when a unit of work is complete.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', ['goal']],
        doc('Quarterly report', ['The main change this quarter is demand.', '¶ complete'], 'Sam · waiting'),
        [go('Now answer Sam', 'shift', 'The switch comes at a tidier point.')]),
      node('shift', 'message', 1, 'Shift', 'Loading the new rules', 'A different file, different figures and a different kind of answer. The new task set has to replace the old one.',
        [['prefrontal', 'parietal'], ['acc'], ['rules', 'control'], 'superior', ['switch-cost', 'switch-preparation']],
        doc('Spreadsheet: March', ['Region · Units · Change', 'Which column did Sam mean?']),
        [go('Answer the question', 'answer', 'You work in the second task for a while.')]),
      node('answer', 'message', 6, 'Answer', 'Checking the figures', 'Parts of the old task can linger and compete, even when you meant to leave them.',
        [['acc', 'prefrontal'], ['parietal'], ['control', 'rules'], 'default', ['conflict', 'switch-preparation']],
        doc('Spreadsheet: March', ['Total checked', 'Reply to Sam: sent']),
        [go('Go straight back', 'rebuild', 'You return without any marker.'),
         go('Go back using a note you left', 'noted', 'This assumes you wrote the next step down before leaving.')]),
      node('rebuild', 'work', 4, 'Rebuild', 'Where was I?', 'You reread to reconstruct the context: the goal, the argument, the next sentence.',
        [['prefrontal', 'hippocampus'], ['parietal'], ['place'], 'left', ['sequence-errors', 'interrupt-stress']],
        doc('Quarterly report', ['The main change this quarter is…', 'Rereading section 2']),
        [go('Carry on drafting', 'done', 'The draft resumes.')]),
      node('noted', 'work', 1, 'Resume', 'Picking up from the note', 'The note supplies part of the context you would otherwise rebuild.',
        [['prefrontal'], ['hippocampus'], ['place'], 'left', ['goal']],
        doc('Quarterly report', ['Next: explain the demand figure', 'The main change this quarter is…']),
        [go('Carry on drafting', 'done', 'The draft resumes.')]),
      node('batch', 'work', 25, 'Stay', 'Staying with the draft', 'One task set stays active. The question is noted for later.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', ['goal']],
        doc('Quarterly report', ['3. Next steps', 'Note: reply to Sam at 11:00']),
        [go('Answer at 11:00', 'shift', 'One planned switch, possibly covering several messages.')]),
      node('done', 'work', 10, 'Draft', 'Back in the report', 'Switching is sometimes necessary. The question is how often, and at what point.',
        [['prefrontal'], ['parietal'], ['rules'], 'left', []],
        doc('Quarterly report', ['Section 2 complete'])),
    ],
    patterns: {
      a: { label: 'Answer immediately', path: ['write', 'ping', 'shift', 'answer', 'rebuild', 'done'] },
      b: { label: 'Batch the replies', path: ['write', 'ping', 'batch', 'shift', 'answer', 'noted', 'done'] },
    },
    experiment: 'switching',
    experimentNote: 'Classify single digits as odd or even, or as less or greater than five, first one rule at a time and then mixed. A switching cost is calculated from your own responses.',
    strategies: [
      { title: 'Group similar work', why: 'Each change of rules has a measurable cost in laboratory tasks.', claim: 'switch-cost' },
      { title: 'Switch at natural breaks', why: 'You have less in hand to lose.', claim: 'sequence-errors' },
      { title: 'Leave yourself a note', why: 'Short interruptions can make people lose their place.', claim: 'sequence-errors' },
    ],
    limitations: [
      'A laboratory switch cost of a fraction of a second does not measure the cost of a workplace interruption.',
      'Imaging research cannot yet cleanly separate the regions that control a switch from those being controlled.',
    ],
  },
  {
    id: 'focus',
    name: 'Deep focus',
    headline: 'Holding one thing in mind',
    summary: 'You sit down to hard work. Set up the session, then deal with what arrives.',
    start: 'plan',
    nodes: [
      node('plan', 'work', 2, 'Plan', 'A demanding task is waiting', 'A clear goal gives control something to hold onto.',
        [['prefrontal'], [], [], 'left', ['goal']],
        doc('Problem set 3', ['Six questions', 'No progress yet']),
        [go('Close other apps first', 'protected', 'Fewer competing cues are in view.'),
         go('Start with everything open', 'open', 'Quick to begin, with more that can interrupt.', 'notification')]),
      node('protected', 'work', 20, 'Block', 'Working in a protected block', 'Attention is directed to the task by choice.',
        [['parietal', 'prefrontal'], [], ['rules'], 'superior', ['attention-systems']],
        doc('Problem set 3', ['Question 2 of 6']),
        [go('Keep going', 'urge', 'A thought about something else turns up.')]),
      node('open', 'work', 8, 'Start', 'Working with alerts on', 'The same goal, with more competing for it.',
        [['parietal', 'prefrontal'], ['insula'], ['rules'], 'superior', ['attention-systems']],
        doc('Problem set 3', ['Question 1 of 6', 'Chat · Mail · Music']),
        [go('Keep going', 'interrupt', 'Something asks for you.')]),
      node('interrupt', 'work', 1, 'Interrupt', 'A chat message pops up', 'A salient event asks for attention. Noticing it is normal.',
        [['insula', 'acc'], ['parietal'], ['salience', 'control'], 'default', ['salience', 'notification']],
        doc('Problem set 3', ['Question 2, half solved'], 'Group chat · Lunch today?'),
        [go('Reply', 'reply', 'You leave your place in the problem.', 'sequence-errors'),
         go('Dismiss and continue', 'resist', 'You keep your place, with a moment of effort.')]),
      node('reply', 'message', 5, 'Chat', 'Replying', 'The problem is no longer the thing you are attending to.',
        [['prefrontal'], ['occipital'], ['looking'], 'left', ['switch-cost']],
        phone('Group chat', ['Lunch today?', 'Sure, 1pm', 'Where?']),
        [go('Return to the problem', 'recover', 'Now the steps have to be found again.')]),
      node('recover', 'work', 4, 'Recover', 'Recovering your place', 'The half-finished step has to be retrieved or redone.',
        [['prefrontal', 'hippocampus'], ['acc'], ['place'], 'left', ['sequence-errors', 'interrupt-stress']],
        doc('Problem set 3', ['Question 2: redo step 3']),
        [go('Finish the session', 'done', 'The session ends.')]),
      node('resist', 'work', 1, 'Return', 'Holding the line', 'Control is engaged briefly and attention returns to the step.',
        [['acc', 'prefrontal'], ['parietal'], ['control'], 'left', ['conflict']],
        doc('Problem set 3', ['Question 2, step 3']),
        [go('Finish the session', 'done', 'The session ends.')]),
      node('urge', 'work', 1, 'Urge', 'You remember an errand', 'Interruptions can come from inside too.',
        [['acc'], ['prefrontal', 'hippocampus'], ['control'], 'default', ['conflict']],
        doc('Problem set 3', ['Question 4 of 6', '“I must email the landlord”']),
        [go('Jot it down', 'jot', 'The thought is kept without leaving the task.'),
         go('Do it now', 'reply', 'You leave your place to clear it.', 'sequence-errors')]),
      node('jot', 'work', 15, 'Continue', 'Back to the thread', 'The goal stays in charge and the errand waits.',
        [['prefrontal', 'parietal'], [], ['rules'], 'superior', ['goal']],
        doc('Problem set 3', ['Question 5 of 6', 'Margin note: landlord']),
        [go('Finish the session', 'done', 'The session ends.')]),
      node('done', 'work', 5, 'Review', 'Reviewing the work', 'A session can be judged by what got done and by how it felt.',
        [['prefrontal'], ['hippocampus'], ['place'], 'left', []],
        doc('Problem set 3', ['Answers checked'])),
    ],
    patterns: {
      a: { label: 'Interrupted session', path: ['plan', 'open', 'interrupt', 'reply', 'recover', 'done'] },
      b: { label: 'Protected session', path: ['plan', 'protected', 'urge', 'jot', 'done'] },
    },
    experiment: 'focus',
    experimentNote: 'Search for a symbol, once without interruptions and once with them.',
    strategies: [
      { title: 'Protect blocks of time', why: 'Fewer interruptions means fewer places to lose.', claim: 'sequence-errors' },
      { title: 'Put alerts out of sight and sound', why: 'An alert alone can disrupt attention.', claim: 'notification' },
      { title: 'Plan for the interruptions you cannot avoid', why: 'People may work faster to compensate, at the price of stress.', claim: 'interrupt-stress' },
    ],
    limitations: ['A few minutes of symbol search says nothing about your capacity to focus or your productivity.'],
  },
  {
    id: 'sleep',
    name: 'Sleep deprivation',
    headline: 'Short on sleep',
    summary: 'One evening, several endings. What controlled studies found, without trying it yourself.',
    start: 'late',
    nodes: [
      node('late', 'evening', 30, '23:00', 'It is 23:00 and work is left', 'This is a hypothetical evening. Please do not try short sleep to see what happens.',
        [['prefrontal'], [], [], 'left', []],
        plan('Tonight', ['23:00 · Work unfinished', '07:00 · Alarm']),
        [go('Stop and sleep', 'full', 'Up to about eight hours in bed.', 'seven-hours'),
         go('Work until 01:00', 'work', 'About six hours in bed.'),
         go('Scroll until 02:00', 'scroll', 'About five hours in bed.')]),
      node('work', 'work', 90, 'Work late', 'Working into the night', 'More gets done tonight. The alarm does not move.',
        [['prefrontal'], ['thalamus', 'brainstem'], ['alert'], 'left', []],
        plan('Tonight', ['01:00 · Finish', '07:00 · Alarm']),
        [go('Go to bed', 'short', 'A shorter night.')]),
      node('scroll', 'phone', 150, 'Scroll late', 'The phone keeps you up', 'Here the cost is time: minutes on screen come out of the night.',
        [['ventral-striatum'], ['prefrontal'], ['value'], 'default', ['reward-circuit']],
        phone('Feed', ['One more…', 'It is 02:00']),
        [go('Go to bed', 'short', 'A shorter night.')]),
      node('full', 'sleep', 480, 'Sleep', 'A full night', 'Arousal systems hand over to sleep.',
        [['brainstem', 'thalamus'], ['hippocampus'], ['wake'], 'right', ['seven-hours', 'sleep-review']],
        plan('In bed', ['23:00 → 07:00', 'About 8 hours']),
        [go('Wake up', 'rested', 'Morning.')]),
      node('short', 'sleep', 330, 'Short sleep', 'A short night', 'Time in bed is cut. No single night’s effect on you can be predicted from this.',
        [['brainstem', 'thalamus'], ['hippocampus'], ['wake'], 'right', ['sleep-review']],
        plan('In bed', ['After 01:00 → 07:00', 'Under 6 hours']),
        [go('Wake up', 'tired', 'Morning.')]),
      node('rested', 'test', 10, 'Morning', 'An attention task, rested', 'In controlled studies, people with longer time in bed stayed near their starting level on vigilance tasks.',
        [['prefrontal', 'parietal'], ['thalamus'], ['alert', 'rules'], 'superior', ['restriction-dose']],
        plan('09:00', ['Watch for the signal', 'Respond when it appears']),
        [go('Make it a routine', 'routine', 'Look at the week, not one night.')]),
      node('tired', 'test', 10, 'Morning', 'An attention task, short of sleep', 'Studies of groups found more lapses after sleep loss. Your own morning could differ.',
        [['prefrontal', 'thalamus'], ['amygdala', 'brainstem'], ['alert', 'emotion'], 'default', ['lapses', 'sleep-emotion']],
        plan('09:00', ['Watch for the signal', 'A lapse is a missed or very late response']),
        [go('This becomes the week’s pattern', 'pattern', 'Short nights repeat.'),
         go('Protect tonight', 'routine', 'You plan a longer night.')]),
      node('pattern', 'test', 10, 'Week', 'Several short nights', 'In one study, deficits kept building over two weeks while felt sleepiness rose much less.',
        [['prefrontal', 'parietal'], ['thalamus'], ['alert', 'rules'], 'superior', ['restriction-accumulates', 'restriction-dose']],
        plan('This week', ['Mon to Fri · about 6 h in bed', '“I feel fine”']),
        [go('Change the routine', 'routine', 'Recovery may take more than a few days.', 'restriction-dose')]),
      node('routine', 'evening', 10, 'Routine', 'Planning regular sleep', 'A regular wind-down protects the time, which is the part you can control.',
        [['prefrontal'], ['hippocampus'], [], 'left', ['seven-hours']],
        plan('From tonight', ['22:45 · Screens away', '23:00 → 07:00'])),
    ],
    patterns: {
      a: { label: 'Scroll into the night', path: ['late', 'scroll', 'short', 'tired', 'pattern', 'routine'] },
      b: { label: 'Stop and sleep', path: ['late', 'full', 'rested', 'routine'] },
    },
    experiment: 'reaction',
    experimentNote: 'A short reaction-time task. Your result cannot tell how much you slept, and your sleep cannot predict your result.',
    strategies: [
      { title: 'Plan for at least seven hours', why: 'This is the consensus recommendation for adults.', claim: 'seven-hours' },
      { title: 'Keep a regular routine', why: 'Short nights accumulate, so the pattern matters more than one night.', claim: 'restriction-accumulates' },
      { title: 'Avoid safety-critical tasks when very short of sleep', why: 'Lapses of attention are the effect seen most strongly.', claim: 'lapses' },
    ],
    limitations: [
      'Laboratory group results cannot predict one person’s performance.',
      'A few reaction-time trials in a browser are not a vigilance test.',
      'If sleep problems persist, talk to a clinician.',
    ],
  },
];

export const scenarioById = (id: string): Scenario => SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
