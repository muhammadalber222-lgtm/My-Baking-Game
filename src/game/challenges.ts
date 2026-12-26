import { CustomerOrder, DailyChallengeState, SaveData, ScoreBreakdown } from './types';

export interface DailyChallengeTemplate {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  metric: 'orders_served' | 'perfect_bakes' | 'high_scores' | 'toppings_placed';
}

const DAILY_TEMPLATES: DailyChallengeTemplate[] = [
  {
    id: 'bake_3_orders',
    title: 'Morning Rush',
    description: 'Serve 3 customer orders today',
    target: 3,
    rewardCoins: 60,
    metric: 'orders_served',
  },
  {
    id: 'perfect_oven_2',
    title: 'Golden Touch',
    description: 'Pull 2 cakes out in the Perfect oven zone',
    target: 2,
    rewardCoins: 75,
    metric: 'perfect_bakes',
  },
  {
    id: 'four_star_2',
    title: 'Patisserie Star',
    description: 'Earn 4+ stars on 2 bakes today',
    target: 2,
    rewardCoins: 80,
    metric: 'high_scores',
  },
  {
    id: 'garnish_artist',
    title: 'Garnish Artist',
    description: 'Place 8 toppings across today’s orders',
    target: 8,
    rewardCoins: 65,
    metric: 'toppings_placed',
  },
  {
    id: 'bake_4_orders',
    title: 'Busy Bakery',
    description: 'Serve 4 happy customers today',
    target: 4,
    rewardCoins: 85,
    metric: 'orders_served',
  },
];

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getTodayDateKey(prev);
}

export function getDailyTemplateForDate(dateKey: string): DailyChallengeTemplate {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 9973;
  }
  return DAILY_TEMPLATES[hash % DAILY_TEMPLATES.length];
}

export function createDailyChallengeForDate(dateKey: string): DailyChallengeState {
  const tpl = getDailyTemplateForDate(dateKey);
  return {
    dateKey,
    challengeId: tpl.id,
    title: tpl.title,
    description: tpl.description,
    progress: 0,
    target: tpl.target,
    rewardCoins: tpl.rewardCoins,
    claimed: false,
  };
}

export function ensureCurrentDailyChallenge(
  existing: DailyChallengeState | undefined,
  todayKey = getTodayDateKey()
): DailyChallengeState {
  if (existing && existing.dateKey === todayKey && existing.target > 0) {
    return existing;
  }
  return createDailyChallengeForDate(todayKey);
}

export function getDailyStreakRewardCoins(streakDays: number): number {
  return Math.min(100, 25 + Math.max(0, streakDays - 1) * 10);
}

export function applyOrderToDailyProgress(
  save: SaveData,
  _order: CustomerOrder,
  score: ScoreBreakdown,
  toppingsPlacedCount: number
): Pick<SaveData, 'dailyChallenge' | 'dailyStreakDays' | 'lastPlayDate'> {
  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey();

  // Advance daily streak when playing on a new calendar day
  let nextStreakDays = save.dailyStreakDays || 1;
  if (save.lastPlayDate !== todayKey) {
    if (save.lastPlayDate === yesterdayKey) {
      nextStreakDays = (save.dailyStreakDays || 1) + 1;
    } else {
      nextStreakDays = 1;
    }
  }

  const current = ensureCurrentDailyChallenge(save.dailyChallenge, todayKey);
  const tpl = getDailyTemplateForDate(todayKey);

  let delta = 0;
  if (tpl.metric === 'orders_served') {
    delta = 1;
  } else if (tpl.metric === 'perfect_bakes') {
    delta = score.bakingStatus === 'Perfect' ? 1 : 0;
  } else if (tpl.metric === 'high_scores') {
    delta = score.stars >= 4 ? 1 : 0;
  } else if (tpl.metric === 'toppings_placed') {
    delta = Math.max(0, toppingsPlacedCount);
  }

  const nextProgress = Math.min(current.target, current.progress + delta);

  return {
    dailyStreakDays: nextStreakDays,
    lastPlayDate: todayKey,
    dailyChallenge: {
      ...current,
      progress: nextProgress,
    },
  };
}
