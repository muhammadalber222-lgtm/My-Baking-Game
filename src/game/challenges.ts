import {
  CustomerOrder,
  DailyChallengeState,
  SaveData,
  ScoreBreakdown,
  WeeklyChallengeState,
} from './types';

export interface DailyChallengeTemplate {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  metric: 'orders_served' | 'perfect_bakes' | 'high_scores' | 'toppings_placed';
}

export interface WeeklyChallengeTemplate {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  metric: 'orders_served' | 'vip_orders' | 'golden_crust' | 'high_scores';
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

const WEEKLY_TEMPLATES: WeeklyChallengeTemplate[] = [
  {
    id: 'weekly_serve_15',
    title: 'Grand Patisserie Week',
    description: 'Serve 15 orders across Fafa Bakery this week',
    target: 15,
    rewardCoins: 260,
    metric: 'orders_served',
  },
  {
    id: 'weekly_vip_3',
    title: 'VIP Hospitality Week',
    description: 'Complete 3 VIP or Mystery Customer orders this week',
    target: 3,
    rewardCoins: 300,
    metric: 'vip_orders',
  },
  {
    id: 'weekly_golden_5',
    title: 'Golden Crust Master',
    description: 'Hit the oven Golden Crust sweet spot 5 times this week',
    target: 5,
    rewardCoins: 280,
    metric: 'golden_crust',
  },
  {
    id: 'weekly_stars_10',
    title: 'Five-Star Showcase',
    description: 'Earn 4+ stars on 10 customer orders this week',
    target: 10,
    rewardCoins: 290,
    metric: 'high_scores',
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

/** ISO-style calendar week key (YYYY-Www), resets every Monday */
export function getCurrentWeekKey(now = new Date()): string {
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getDailyTemplateForDate(dateKey: string): DailyChallengeTemplate {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 9973;
  }
  return DAILY_TEMPLATES[hash % DAILY_TEMPLATES.length];
}

export function getWeeklyTemplateForWeek(weekKey: string): WeeklyChallengeTemplate {
  let hash = 0;
  for (let i = 0; i < weekKey.length; i++) {
    hash = (hash * 37 + weekKey.charCodeAt(i)) % 9973;
  }
  return WEEKLY_TEMPLATES[hash % WEEKLY_TEMPLATES.length];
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

export function createWeeklyChallengeForWeek(weekKey: string): WeeklyChallengeState {
  const tpl = getWeeklyTemplateForWeek(weekKey);
  return {
    weekKey,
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
  const fallback = createDailyChallengeForDate(todayKey);
  if (
    existing &&
    typeof existing === 'object' &&
    existing.dateKey === todayKey &&
    typeof existing.target === 'number' &&
    Number.isFinite(existing.target) &&
    existing.target > 0
  ) {
    const target = Math.max(1, Math.floor(existing.target));
    const rawProgress =
      typeof existing.progress === 'number' && Number.isFinite(existing.progress)
        ? Math.floor(existing.progress)
        : 0;
    const rawReward =
      typeof existing.rewardCoins === 'number' && Number.isFinite(existing.rewardCoins) && existing.rewardCoins >= 0
        ? Math.floor(existing.rewardCoins)
        : fallback.rewardCoins;
    return {
      dateKey: todayKey,
      challengeId: typeof existing.challengeId === 'string' && existing.challengeId ? existing.challengeId : fallback.challengeId,
      title: typeof existing.title === 'string' && existing.title ? existing.title : fallback.title,
      description: typeof existing.description === 'string' && existing.description ? existing.description : fallback.description,
      progress: Math.max(0, Math.min(target, rawProgress)),
      target,
      rewardCoins: rawReward,
      claimed: Boolean(existing.claimed),
    };
  }
  return fallback;
}

export function ensureCurrentWeeklyChallenge(
  existing: WeeklyChallengeState | undefined,
  weekKey = getCurrentWeekKey()
): WeeklyChallengeState {
  const fallback = createWeeklyChallengeForWeek(weekKey);
  if (
    existing &&
    typeof existing === 'object' &&
    existing.weekKey === weekKey &&
    typeof existing.target === 'number' &&
    Number.isFinite(existing.target) &&
    existing.target > 0
  ) {
    const target = Math.max(1, Math.floor(existing.target));
    const rawProgress =
      typeof existing.progress === 'number' && Number.isFinite(existing.progress)
        ? Math.floor(existing.progress)
        : 0;
    const rawReward =
      typeof existing.rewardCoins === 'number' && Number.isFinite(existing.rewardCoins) && existing.rewardCoins >= 0
        ? Math.floor(existing.rewardCoins)
        : fallback.rewardCoins;
    return {
      weekKey,
      challengeId: typeof existing.challengeId === 'string' && existing.challengeId ? existing.challengeId : fallback.challengeId,
      title: typeof existing.title === 'string' && existing.title ? existing.title : fallback.title,
      description: typeof existing.description === 'string' && existing.description ? existing.description : fallback.description,
      progress: Math.max(0, Math.min(target, rawProgress)),
      target,
      rewardCoins: rawReward,
      claimed: Boolean(existing.claimed),
    };
  }
  return fallback;
}

export function getDailyStreakRewardCoins(streakDays: number): number {
  return Math.min(100, 25 + Math.max(0, streakDays - 1) * 10);
}

export function applyOrderToDailyProgress(
  save: SaveData,
  order: CustomerOrder,
  score: ScoreBreakdown,
  toppingsPlacedCount: number
): Pick<SaveData, 'dailyChallenge' | 'weeklyChallenge' | 'dailyStreakDays' | 'lastPlayDate'> {
  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey();
  const weekKey = getCurrentWeekKey();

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

  // Weekly Bakery Challenge progress
  const currentWeekly = ensureCurrentWeeklyChallenge(save.weeklyChallenge, weekKey);
  const weeklyTpl = getWeeklyTemplateForWeek(weekKey);
  let weeklyDelta = 0;
  if (weeklyTpl.metric === 'orders_served') {
    weeklyDelta = 1;
  } else if (weeklyTpl.metric === 'vip_orders') {
    weeklyDelta = order.isVip && score.stars >= 3 && score.bakingStatus !== 'Burnt' ? 1 : 0;
  } else if (weeklyTpl.metric === 'golden_crust') {
    weeklyDelta = score.goldenCrustBonus ? 1 : 0;
  } else if (weeklyTpl.metric === 'high_scores') {
    weeklyDelta = score.stars >= 4 ? 1 : 0;
  }

  return {
    dailyStreakDays: nextStreakDays,
    lastPlayDate: todayKey,
    dailyChallenge: {
      ...current,
      progress: nextProgress,
    },
    weeklyChallenge: {
      ...currentWeekly,
      progress: Math.min(currentWeekly.target, currentWeekly.progress + weeklyDelta),
    },
  };
}
