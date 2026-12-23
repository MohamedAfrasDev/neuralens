/** A picture of what you will do, and one sentence saying it. */
import type { ExperimentId } from '@/lib/experiment-guides';
import { Icon } from './icons';

const box = 'grid h-16 min-w-16 place-items-center rounded-xl border border-anatomy/20 bg-panel px-3 font-serif text-2xl';
const arrow = (
  <span aria-hidden className="text-mute">
    →
  </span>
);

export const DEMOS: Record<ExperimentId, { question: string; say: string; picture: React.ReactNode }> = {
  reaction: {
    question: 'How quickly can you react?',
    say: 'When the panel changes colour, tap it.',
    picture: (
      <>
        <span className={box}>Wait…</span>
        {arrow}
        <span className={`${box} !bg-accent text-white`}>Now!</span>
        {arrow}
        <span className={box}>
          <Icon name="pointer" className="size-7" />
        </span>
      </>
    ),
  },
  attention: {
    question: 'Can you ignore the word?',
    say: 'Press the colour of the ink, not the word you read.',
    picture: (
      <>
        <span className={`${box} font-bold text-[#b3261e]`}>BLUE</span>
        {arrow}
        <span className={box}>
          <span>
            <span aria-hidden className="mr-2 inline-block size-4 rounded-full bg-[#b3261e]" />
            Red
          </span>
        </span>
      </>
    ),
  },
  memory: {
    question: 'How long a pattern can you remember?',
    say: 'Watch the squares light up, then tap them in the same order.',
    picture: (
      <span className="grid grid-cols-3 gap-1">
        {['1', '', '', '', '2', '', '', '', '3'].map((n, i) => (
          <span key={i} className={`grid size-8 place-items-center rounded ${n ? 'bg-accent text-white' : 'bg-anatomy/10'}`}>
            {n}
          </span>
        ))}
      </span>
    ),
  },
  switching: {
    question: 'What happens when the rule changes?',
    say: 'Read the rule above each number, then press F or J. Buttons work too.',
    picture: (
      <span className="grid grid-cols-2 gap-2 text-center text-[13px]">
        <span className="rounded-xl border border-anatomy/20 bg-panel p-2">
          <strong className="block">Odd or even?</strong>
          <span className="block font-serif text-2xl">3</span>
          Odd = F · Even = J
        </span>
        <span className="rounded-xl border border-anatomy/20 bg-panel p-2">
          <strong className="block">Less or more than 5?</strong>
          <span className="block font-serif text-2xl">8</span>
          Less = F · More = J
        </span>
      </span>
    ),
  },
  focus: {
    question: 'What does being interrupted do?',
    say: 'Find the symbol each time, even after a short interruption.',
    picture: (
      <>
        <span className={box}>○ ○ ◐ ○</span>
        {arrow}
        <span className={box}>7 + 5?</span>
        {arrow}
        <span className={box}>○ ◐ ○ ○</span>
      </>
    ),
  },
};
