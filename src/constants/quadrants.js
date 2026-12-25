export const QUADRANT_IDS = {
  MOST_IMPORTANT: 'most_important',
  LESS_IMPORTANT: 'less_important',
  CAN_SKIP: 'can_skip',
};

export const QUADRANTS = [
  {
    id: QUADRANT_IDS.MOST_IMPORTANT,
    title: 'Most Important',
    placeholder: 'Write an important task and press Enter...',
    emptyText: 'Nothing urgent here yet. Write down what matters most today.',
    accentDot: 'bg-sky-500',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200/80',
  },
  {
    id: QUADRANT_IDS.LESS_IMPORTANT,
    title: 'Less Important',
    placeholder: 'Add a secondary task...',
    emptyText: 'Keep lighter tasks here so your focus stays clear.',
    accentDot: 'bg-blue-300',
    badgeBg: 'bg-blue-50/70 text-slate-600 border-blue-200/70',
  },
  {
    id: QUADRANT_IDS.CAN_SKIP,
    title: 'Can be skipped today',
    placeholder: 'Park a low-priority task...',
    emptyText: 'Safe space for tasks that can comfortably wait until tomorrow.',
    accentDot: 'bg-slate-300',
    badgeBg: 'bg-slate-50 text-slate-500 border-slate-200/80',
  },
];

export const QUADRANT_MAP = Object.fromEntries(QUADRANTS.map((q) => [q.id, q]));

export const ALL_QUADRANT_IDS = QUADRANTS.map((q) => q.id);
