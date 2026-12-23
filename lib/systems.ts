/** Brain systems a person can pick to look at beside a routine. Picking one changes nothing about it. */
export const SYSTEMS = {
  reward: { label: 'Rewards and learning', icon: '⭐', ids: ['ventral-striatum', 'striatum'], about: 'Helps you learn what feels worth doing again. Feeds are one of many things it responds to.', claim: 'reward-circuit' },
  attention: { label: 'Attention', icon: '👀', ids: ['parietal'], about: 'Helps you point your attention at one thing. Each check asks it to move.', claim: 'attention-systems' },
  memory: { label: 'Memory', icon: '🧠', ids: ['hippocampus'], about: 'Helps you form and organise memories. No research in this app shows that either routine changes it.', claim: null },
  planning: { label: 'Planning', icon: '🗺️', ids: ['prefrontal', 'acc'], about: 'Helps you hold a goal and notice when something pulls against it.', claim: 'goal' },
} as const;

export type SystemId = keyof typeof SYSTEMS;
