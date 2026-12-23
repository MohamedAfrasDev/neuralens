/**
 * Short everyday stories. They are the same kind of graph as the Scenario Lab's and are walked with the
 * same functions; the areas named are Lifestyle Lab systems. All people and events are invented.
 */
import type { ViewDirection } from '@/engine/BrainEngine';
import type { Choice, Node, Scenario, Scene } from '../scenarios';
import type { SystemId } from './systems';

interface Beat {
  id: string;
  title: string;
  text: string;
  scene: Scene;
  primary: SystemId[];
  supporting?: SystemId[];
  view?: ViewDirection;
  claim?: string;
  choices: Choice[];
}
export type LifeStory = Scenario & { nodes: (Node & { primary: SystemId[]; supporting: SystemId[] })[] };

const go = (label: string, to: string, consequence: string, claim?: string): Choice => ({ label, to, consequence, claim });

function story(id: string, name: string, beats: Beat[]): LifeStory {
  return {
    id, name, headline: name, summary: '', start: beats[0].id,
    nodes: beats.map((b) => ({
      id: b.id, label: b.title, title: b.title, text: b.text, scene: b.scene, choices: b.choices,
      primary: b.primary, supporting: b.supporting ?? [], view: b.view ?? 'left', claims: b.claim ? [b.claim] : [],
      task: 'break', minutes: 1, relations: [],
    })),
    patterns: { a: { label: '', path: [] }, b: { label: '', path: [] } },
    experiment: null, experimentNote: '', strategies: [], limitations: [],
  };
}
const paper = (heading: string, ...lines: string[]): Scene => ({ kind: 'document', heading, lines });
const plan = (heading: string, ...lines: string[]): Scene => ({ kind: 'schedule', heading, lines });
const phone = (heading: string, lines: string[], alert?: string): Scene => ({ kind: 'phone', heading, lines, alert });

export const STORIES: LifeStory[] = [
  story('exam', 'Before an exam', [
    { id: 'start', title: 'The exam is tomorrow.', text: 'You open your notes and your stomach tightens. Your brain has marked this as important.', scene: paper('Biology notes', 'Chapter 4: cells', 'Chapter 5: energy', 'Chapter 6: ?'), primary: ['feelings', 'clock'], supporting: ['body'], claim: 'stress-network',
      choices: [go('Try to read everything tonight', 'cram', 'The pile looks bigger the longer you look at it.'), go('Pick two topics to practise', 'pick', 'The job now has an edge.', 'stress-plan')] },
    { id: 'cram', title: 'The words stop going in.', text: 'You read the same line three times. Holding many things in mind is harder when you feel pressed.', scene: paper('Page 61', 'The same line', 'The same line', 'The same line'), primary: ['goals'], supporting: ['feelings'], claim: 'stress-thinking',
      choices: [go('Stop and write a short plan', 'pick', 'Two topics, half an hour each.', 'stress-plan'), go('Tell someone how you feel', 'talk', 'Saying it out loud makes it easier to look at.', 'stress-who')] },
    { id: 'talk', title: 'A friend feels the same.', text: 'You both laugh. You start to see the exam as something you can prepare for a bit at a time.', scene: phone('Chat', ['I am so nervous', 'Me too! Want to quiz each other?']), primary: ['people', 'goals'], supporting: ['feelings'], claim: 'stress-rethink',
      choices: [go('Quiz each other for a while', 'recall', 'You find out what you already know.', 'learn-recall')] },
    { id: 'pick', title: 'Two topics, one at a time.', text: 'You close the book and say what you remember. Then you check.', scene: plan('Tonight', '19:00 Cells', '19:30 Energy', '20:00 Stop'), primary: ['goals', 'memory'], claim: 'learn-recall',
      choices: [go('Keep practising until you know it', 'recall', 'Some answers come more easily now.'), go('Go straight to bed', 'end', 'You leave the rest for the morning.')] },
    { id: 'recall', title: 'You know more than you thought.', text: 'Some answers come quickly. Others need another look, and now you know which.', scene: paper('Quick check', 'Cells: yes', 'Energy: mostly', 'Water: look again'), primary: ['memory'], supporting: ['goals'], claim: 'learn-recall',
      choices: [go('Pack your bag and go to bed', 'end', 'Tomorrow’s things are ready by the door.', 'sleep-memory')] },
    { id: 'end', title: 'Lights out.', text: 'You may still feel nervous tomorrow. That is common, and it does not mean you will do badly.', scene: plan('Tomorrow', 'Pens packed', 'Breakfast', 'Exam at 9:00'), primary: ['awake', 'memory'], choices: [] },
  ]),
  story('deadline', 'A work deadline', [
    { id: 'start', title: 'Due at five o’clock.', text: 'It is two in the afternoon. The report is half done and three smaller jobs are waiting.', scene: plan('Today', 'Report: half done', 'Reply to Asha', 'Book the room', '17:00 Due'), primary: ['clashes', 'goals'], supporting: ['feelings'], claim: 'stress-plan',
      choices: [go('Do a bit of everything', 'all', 'Four windows are open at once.'), go('Write down the next step for each', 'list', 'The small jobs now have a time of their own.', 'stress-plan')] },
    { id: 'all', title: 'Every job is started. None is finished.', text: 'Each change of task means finding your place again.', scene: paper('Report, page 2', 'Where was I?'), primary: ['goals', 'attention'], supporting: ['clashes'], claim: 'switch-cost',
      choices: [go('Write down the next step for each', 'list', 'You can stop carrying them in your head.', 'stress-plan'), go('Ask for more time', 'ask', 'You say what is done and what is not.')] },
    { id: 'list', title: 'One job at a time.', text: 'The report comes first. The others can wait, because you know when you will do them.', scene: plan('Plan', '14:15 Finish section 2', '15:30 Short break', '15:45 Finish section 3'), primary: ['goals'], supporting: ['attention'], claim: 'goal',
      choices: [go('Take the short break', 'break', 'You stand up and look out of the window.', 'stress-breaks'), go('Work straight through', 'end', 'You finish, and you feel tired.')] },
    { id: 'break', title: 'Five minutes away.', text: 'You feel a little fresher. A break does not always make work faster, and that is not its only purpose.', scene: paper('Window', 'A tree. A bus. Rain.'), primary: ['body'], claim: 'stress-breaks', choices: [go('Go back to section three', 'end', 'You pick up where you left off.')] },
    { id: 'ask', title: 'You ask early.', text: 'Your manager moves one job to tomorrow. The load was too big, and a plan alone would not have fixed that.', scene: phone('Messages', ['Can the room booking wait?', 'Yes, tomorrow is fine.']), primary: ['people', 'speech'], claim: 'stress-who', choices: [go('Finish the report', 'end', 'There is time to read it through.')] },
    { id: 'end', title: 'Sent.', text: 'The pressure lifts slowly. It is normal to need some time afterwards.', scene: paper('Report', 'Sent at 16:52'), primary: ['goals'], choices: [] },
  ]),
  story('speaking', 'Speaking in public', [
    { id: 'start', title: 'You are next to speak.', text: 'Your heart beats faster and your mouth feels dry. Your body is getting ready.', scene: plan('Running order', 'Nimal: done', 'You: next'), primary: ['feelings', 'clock'], supporting: ['body'], claim: 'stress-judged',
      choices: [go('Tell yourself to calm down', 'fight', 'The feeling does not listen.'), go('Take a few slow breaths', 'breathe', 'You notice your feet on the floor.', 'stress-breath')] },
    { id: 'fight', title: 'You think: they will laugh at me.', text: 'It is a guess about other people. Your brain is good at making those, and they can be wrong.', scene: paper('In your head', 'They will laugh', 'I will forget it all'), primary: ['people', 'feelings'], supporting: ['self'], claim: 'people-minds',
      choices: [go('Look at it another way', 'rethink', 'Your body is giving you energy to speak.', 'stress-rethink'), go('Take a few slow breaths', 'breathe', 'One breath, then the next.', 'stress-breath')] },
    { id: 'breathe', title: 'In, and out.', text: 'You may feel a little steadier, or not much different. Either is fine.', scene: paper('Breathing', 'In', 'Out', 'In'), primary: ['body', 'awake'], claim: 'stress-breath-how', choices: [go('Look at it another way', 'rethink', 'You think of it as sharing something you like.', 'stress-rethink')] },
    { id: 'rethink', title: 'It is only a story to tell.', text: 'You are still nervous. The nerves mean something different now.', scene: paper('First line', '“Last year I found a turtle on the beach.”'), primary: ['goals'], supporting: ['feelings'], claim: 'stress-rethink', choices: [go('Stand up and begin', 'end', 'The first line comes out.')] },
    { id: 'end', title: 'You are speaking.', text: 'Words, breath and movement come together. You stumble once, and you carry on.', scene: paper('Your talk', 'Beginning', 'Middle', 'End'), primary: ['speech', 'motor'], supporting: ['hearing'], claim: 'people-language', choices: [] },
  ]),
  story('alerts', 'Many alerts at once', [
    { id: 'start', title: 'Ping. Ping. Ping.', text: 'You are writing. Three messages arrive in a minute, and your attention jumps.', scene: phone('Notifications', ['Group chat: 12 new', 'Your parcel is near'], 'Asha: are you there?'), primary: ['attention'], supporting: ['hearing', 'clashes'], claim: 'notification',
      choices: [go('Check them now', 'check', 'One leads to another.'), go('Turn the sound off until you finish', 'quiet', 'The room feels bigger.', 'digital-batch')] },
    { id: 'check', title: 'What were you writing?', text: 'You go back to your page. It takes a moment to find the thought again.', scene: paper('Your page', 'The main reason is that…'), primary: ['goals', 'memory'], claim: 'switch-cost',
      choices: [go('Turn the sound off now', 'quiet', 'Now you choose when to look.'), go('Leave a note about where you are', 'note', 'Next time you will know where to start.', 'stress-plan')] },
    { id: 'note', title: 'A small marker.', text: 'The note holds your place, so your head does not have to.', scene: paper('Note', 'Next: give the second reason'), primary: ['goals'], claim: 'stress-plan', choices: [go('Carry on writing', 'end', 'You start from the note.')] },
    { id: 'quiet', title: 'You check when you choose.', text: 'You plan to look at four o’clock. Family can still ring if they need you.', scene: plan('Phone', 'Sound off until 16:00', 'Calls from family: on'), primary: ['goals', 'attention'], claim: 'digital-batch', choices: [go('Carry on writing', 'end', 'The second reason comes to you.')] },
    { id: 'end', title: 'The page is finished.', text: 'The messages are still there. None of them had to be answered in that minute.', scene: phone('16:00', ['Asha: found it, thanks!', 'Parcel delivered']), primary: ['goals'], choices: [] },
  ]),
  story('conversation', 'A conversation', [
    { id: 'start', title: '“How was your day?”', text: 'Sounds become words, and words become meaning. It takes less than a second.', scene: phone('A friend says', ['How was your day?']), primary: ['hearing'], supporting: ['relay'], claim: 'people-language',
      choices: [go('Say “fine”', 'short', 'The conversation pauses.'), go('Tell a small story', 'story', 'You look for the first word.')] },
    { id: 'short', title: 'A short answer.', text: 'Your friend looks at your face for more clues. A conversation is more than words.', scene: paper('Fine.', '…'), primary: ['reading', 'people'], claim: 'people-minds', choices: [go('Add one detail', 'story', '“Well, the bus broke down.”'), go('Ask about their day', 'ask', 'Now it is your turn to listen.')] },
    { id: 'story', title: 'You put it into words.', text: 'You choose words, put them in order and move your mouth, all while watching your friend.', scene: paper('“The bus broke down,', 'so we all walked', 'and it started to rain!”'), primary: ['speech', 'motor'], supporting: ['goals'], claim: 'people-language', choices: [go('Ask what they would have done', 'ask', 'They start to smile.')] },
    { id: 'ask', title: 'Now you listen.', text: 'You follow what they say and get your reply ready at the same time.', scene: phone('They say', ['I would have waited for hours!', 'Did you get soaked?']), primary: ['hearing', 'people'], supporting: ['goals'], claim: 'people-together', choices: [go('Laugh and answer', 'end', 'The story now belongs to you both.')] },
    { id: 'end', title: 'You share a joke.', text: 'Language, attention and understanding each other all worked together.', scene: paper('Later', '“Remember the bus?”'), primary: ['people', 'speech'], supporting: ['memory'], choices: [] },
  ]),
  story('listening', 'Listening to a friend', [
    { id: 'start', title: 'Your friend goes quiet.', text: 'Their voice is lower than usual. You notice before you know why.', scene: phone('A friend', ['I had a bad day.']), primary: ['hearing', 'feelings'], claim: 'people-together',
      choices: [go('Give advice straight away', 'advice', 'They nod, but say less.'), go('Put your phone away and listen', 'listen', 'They take a breath and go on.')] },
    { id: 'advice', title: 'It did not land.', text: 'You guessed what they needed. Guesses about other minds are often incomplete.', scene: paper('You said', '“You should just…”'), primary: ['people', 'self'], claim: 'people-minds', choices: [go('Ask, “Do you want ideas, or just to talk?”', 'listen', '“Just to talk,” they say.')] },
    { id: 'listen', title: 'You follow the story.', text: 'You picture what happened. Listening well takes effort.', scene: phone('They tell you', ['We argued', 'I said something I regret']), primary: ['hearing', 'people'], supporting: ['self'], claim: 'people-listening',
      choices: [go('Say what you heard', 'back', '“That sounds hard. You wish you had not said it.”'), go('Sit with them quietly', 'end', 'Nothing needs to be said.')] },
    { id: 'back', title: '“Yes, exactly.”', text: 'They feel understood. You also checked that you had it right.', scene: phone('They say', ['Yes. Exactly that.']), primary: ['speech', 'people'], claim: 'people-listening', choices: [go('Ask what might help now', 'end', '“A walk,” they say.')] },
    { id: 'end', title: 'You were there.', text: 'If a friend’s problem is too big for the two of you, tell an adult or a professional you trust.', scene: paper('Afterwards', '“Thanks for listening.”'), primary: ['people'], supporting: ['feelings'], claim: 'stress-who', choices: [] },
  ]),
  story('teamwork', 'Working together', [
    { id: 'start', title: 'Build a tower with one partner.', text: 'You both want it tall. You have not said how.', scene: plan('Task', '20 blocks', 'Two people', 'As tall as you can'), primary: ['goals'], supporting: ['people'], claim: 'goal',
      choices: [go('Start stacking', 'clash', 'So does your partner, somewhere else.'), go('Agree on a plan first', 'plan', 'Wide at the bottom, you both say.')] },
    { id: 'clash', title: 'Two towers, not one.', text: 'You each had a different picture in mind.', scene: paper('On the table', 'A wide tower', 'A thin tower'), primary: ['clashes', 'people'], claim: 'conflict', choices: [go('Stop and talk about it', 'plan', 'You put the two ideas together.')] },
    { id: 'plan', title: 'One picture, shared.', text: 'You watch their hands and time your own. Joining in is different from watching.', scene: plan('Plan', 'You: base', 'Partner: middle', 'Both: top'), primary: ['attention', 'people'], supporting: ['motor'], claim: 'people-together', choices: [go('Place the last block together', 'end', 'You both hold your breath.')] },
    { id: 'end', title: 'It stands.', text: 'Planning, attention, movement and understanding another person worked together.', scene: paper('Tower', '20 blocks', 'Still standing'), primary: ['goals', 'people'], supporting: ['reward'], choices: [] },
  ]),
  story('group', 'In a group', [
    { id: 'start', title: 'Everyone talks at once.', text: 'You pick one voice from the noise. The others fade a little.', scene: phone('At the table', ['“Pass the rice!”', '“Did you see the match?”', '“So then I said…”']), primary: ['hearing', 'attention'], claim: 'attention-systems',
      choices: [go('Join the talk about the match', 'join', 'You find a gap and speak.'), go('Listen for a while', 'watch', 'You learn who knows whom.')] },
    { id: 'join', title: 'Finding the gap.', text: 'You wait for the right moment. Turn-taking needs good timing.', scene: paper('You say', '“That last goal!”'), primary: ['speech', 'goals'], supporting: ['people'], claim: 'people-language', choices: [go('Bring in someone who is quiet', 'include', '“Were you there too?”'), go('Step outside for some air', 'rest', 'The noise drops.')] },
    { id: 'watch', title: 'Watching the group.', text: 'You work out who is joking and who is serious.', scene: paper('You notice', 'Two old friends', 'One new person'), primary: ['people', 'reading'], claim: 'people-minds', choices: [go('Sit beside the new person', 'include', 'They look glad.'), go('Step outside for some air', 'rest', 'The noise drops.')] },
    { id: 'include', title: 'A smaller conversation.', text: 'With one person it is easier to follow every word.', scene: phone('They say', ['It is my first week here.']), primary: ['hearing', 'people'], claim: 'people-listening', choices: [go('Share something about yourself', 'end', 'You find you both like cricket.')] },
    { id: 'rest', title: 'A quiet moment.', text: 'Wanting a break from people is normal. You can go back when you like.', scene: paper('Outside', 'Cool air', 'Crickets'), primary: ['body'], claim: 'stress-breaks', choices: [go('Go back in', 'end', 'Someone has kept your seat.')] },
    { id: 'end', title: 'Time to go home.', text: 'Some people leave with energy and some leave tired. Both are fine.', scene: paper('Later', 'Three new names', 'One good joke'), primary: ['memory', 'people'], choices: [] },
  ]),
];
export const storyById = (id: string) => STORIES.find((s) => s.id === id);
