/** A few line icons drawn to one weight, so the interface needs neither emoji nor an icon package. */
const PATHS = {
  play: 'M6 4l9 6-9 6z',
  pause: 'M7 4v12M13 4v12',
  stop: 'M5 5h10v10H5z',
  speaker: 'M3 8h3l4-4v12l-4-4H3zM13 7.5a4 4 0 010 5M15.2 5.3a7 7 0 010 9.4',
  chevron: 'M5 8l5 5 5-5',
  pointer: 'M7 3l9 8-5 .6 3 5-2.2 1.2-2.8-5L5 16z',
  book: 'M10 5C8 3.5 5 3.5 3 4.5v11c2-1 5-1 7 .5 2-1.500 5-1.500 7-.500v-11C15 3.500 12 3.500 10 5zm0 0v11',
  return: 'M7 5L3 9l4 4M3 9h9a5 5 0 015 5v1',
  phone: 'M6 2h8v16H6zM9 15h2',
  message: 'M3 4h14v10H9l-4 3v-3H3z',
  cup: 'M4 7h10v5a4 4 0 01-4 4H8a4 4 0 01-4-4zm10 1h1a2 2 0 010 4h-1M7 2v2M11 2v2',
  moon: 'M15 12.500A7 7 0 017.500 5c0-.700.100-1.400.300-2A7.500 7.500 0 1017 12.200c-.600.200-1.300.300-2 .300z',
  bed: 'M3 4v12M3 12h14v4M17 12V9H8v3',
  target: 'M10 3a7 7 0 100 14 7 7 0 000-14zm0 4a3 3 0 100 6 3 3 0 000-6z',
  check: 'M4 10.500l4 4 8-9',
  blank: 'M4 16L16 4',
  layers: 'M10 3l7 4-7 4-7-4zM3 11l7 4 7-4',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'size-3.5' }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`inline-block shrink-0 align-[-0.15em] ${className}`} fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
