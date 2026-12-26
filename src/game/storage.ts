import { createDailyChallengeForDate, ensureCurrentDailyChallenge, getTodayDateKey } from './challenges';
import { DEFAULT_OWNED_COSMETICS, MOOD_TIME_ORDER } from './extras';
import {
  BakeryThemeId,
  CounterStyleId,
  FestivalId,
  LightingAccentId,
  MoodTimeId,
  MusicTrackId,
  RecipeId,
  SaveData,
  VenueId,
  WallpaperId,
} from './types';
import {
  FESTIVAL_ORDER,
  VENUE_ORDER,
  WALLPAPER_ORDER,
  getDefaultSeasonalFestival,
  getVenueForLevel,
  isVenueUnlocked,
} from './worlds';

const STORAGE_KEY = 'crumb_and_whisk_bakery_save_v1';

const VALID_THEMES: BakeryThemeId[] = [
  'sakura_cafe',
  'parisian_sunset',
  'midnight_starry',
  'mint_garden',
  'alpine_winter',
];

const VALID_TRACKS: MusicTrackId[] = [
  'sakura_lofi',
  'parisian_morning',
  'sugar_waltz',
  'berry_swing',
  'midnight_jazz',
  'caramel_box',
];

const VALID_COUNTERS: CounterStyleId[] = [
  'warm_oak',
  'gingham_rose',
  'royal_velvet',
  'marble_luxe',
];

const VALID_LIGHTINGS: LightingAccentId[] = [
  'none',
  'fairy_lights',
  'neon_sign',
  'golden_lamps',
];

function createDefaultSave(): SaveData {
  const today = getTodayDateKey();
  return {
    coins: 65,
    xp: 0,
    level: 1,
    highestStageUnlocked: 1,
    stageStars: {},
    highScores: {},
    ordersServed: 0,
    currentStreak: 0,
    bestStreak: 0,
    noBurnStreak: 0,
    bestNoBurnStreak: 0,
    vipOrdersCompleted: 0,
    feverActivations: 0,
    endlessHighScore: 0,
    endlessBestOrders: 0,
    unlockedRecipes: [
      'vanilla_cupcake',
      'chocolate_fudge',
      'caramel_pudding',
      'dry_pound_cake',
      'soft_sponge_cake',
      'tres_leches_milk_cake',
      'strawberry_tart',
      'sugar_cookies',
      'red_velvet',
      'lemon_meringue',
    ],
    upgrades: {
      mixerLevel: 1,
      ovenLevel: 1,
      turntableLevel: 1,
      patienceLevel: 1,
    },
    muted: false,
    musicMuted: false,
    voiceMuted: false,
    themeId: 'sakura_cafe',
    autoChangeTheme: true,
    moodTime: 'sunny_morning',
    venueId: 'bakery_shop',
    festivalId: getDefaultSeasonalFestival(),
    wallpaperId: 'classic_stripe',
    counterStyleId: 'warm_oak',
    lightingAccentId: 'none',
    ownedCosmetics: [...DEFAULT_OWNED_COSMETICS],
    musicTrackId: 'sakura_lofi',
    musicAutoCycle: false,
    recipeStars: {},
    recipeHighScores: {},
    tutorialCompleted: false,
    dailyChallenge: createDailyChallengeForDate(today),
    dailyStreakDays: 1,
    lastPlayDate: null,
    dailyBonusClaimedDate: null,
    lastSpinDate: null,
    totalSpins: 0,
    boosts: {
      patienceBoosts: 0,
      freeFrostingCoats: 0,
      freeSprinkles: 0,
    },
    unlockedAchievements: [],
    claimedAchievements: [],
  };
}

export const DEFAULT_SAVE: SaveData = createDefaultSave();

export function xpForNextLevel(level: number): number {
  return 80 + (level - 1) * 55;
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultSave();
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    const savedUnlocked = Array.isArray(parsed.unlockedRecipes) && parsed.unlockedRecipes.length > 0
      ? (parsed.unlockedRecipes as RecipeId[])
      : [...defaults.unlockedRecipes];
    // Ensure newly added free starter flavors are available for returning players too
    const unlocked = Array.from(new Set<RecipeId>([...defaults.unlockedRecipes, ...savedUnlocked]));
    const parsedLevel = typeof parsed.level === 'number' ? Math.max(1, parsed.level) : 1;
    const highestStageUnlocked =
      typeof parsed.highestStageUnlocked === 'number'
        ? Math.max(1, parsed.highestStageUnlocked)
        : Math.max(1, parsedLevel);

    const themeId =
      parsed.themeId && VALID_THEMES.includes(parsed.themeId)
        ? parsed.themeId
        : defaults.themeId;
    const musicTrackId =
      parsed.musicTrackId && VALID_TRACKS.includes(parsed.musicTrackId)
        ? parsed.musicTrackId
        : defaults.musicTrackId;
    const moodTime: MoodTimeId =
      parsed.moodTime && MOOD_TIME_ORDER.includes(parsed.moodTime)
        ? parsed.moodTime
        : defaults.moodTime;
    const venueCandidate: VenueId =
      parsed.venueId && VENUE_ORDER.includes(parsed.venueId)
        ? parsed.venueId
        : getVenueForLevel(highestStageUnlocked);
    const venueId: VenueId = isVenueUnlocked(venueCandidate, highestStageUnlocked)
      ? venueCandidate
      : 'bakery_shop';
    const festivalId: FestivalId =
      parsed.festivalId && FESTIVAL_ORDER.includes(parsed.festivalId)
        ? parsed.festivalId
        : defaults.festivalId;
    const wallpaperId: WallpaperId =
      parsed.wallpaperId && WALLPAPER_ORDER.includes(parsed.wallpaperId)
        ? parsed.wallpaperId
        : defaults.wallpaperId;
    const counterStyleId: CounterStyleId =
      parsed.counterStyleId && VALID_COUNTERS.includes(parsed.counterStyleId)
        ? parsed.counterStyleId
        : defaults.counterStyleId;
    const lightingAccentId: LightingAccentId =
      parsed.lightingAccentId && VALID_LIGHTINGS.includes(parsed.lightingAccentId)
        ? parsed.lightingAccentId
        : defaults.lightingAccentId;
    const ownedCosmetics = Array.from(
      new Set<string>([
        ...DEFAULT_OWNED_COSMETICS,
        ...(Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : []),
      ])
    );
    const ordersServed = typeof parsed.ordersServed === 'number' ? parsed.ordersServed : 0;

    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : defaults.coins,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      level: parsedLevel,
      highestStageUnlocked,
      stageStars: parsed.stageStars ?? {},
      highScores: parsed.highScores ?? {},
      ordersServed,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      noBurnStreak: typeof parsed.noBurnStreak === 'number' ? parsed.noBurnStreak : 0,
      bestNoBurnStreak: typeof parsed.bestNoBurnStreak === 'number' ? parsed.bestNoBurnStreak : 0,
      vipOrdersCompleted:
        typeof parsed.vipOrdersCompleted === 'number' ? parsed.vipOrdersCompleted : 0,
      feverActivations:
        typeof parsed.feverActivations === 'number' ? parsed.feverActivations : 0,
      endlessHighScore:
        typeof parsed.endlessHighScore === 'number' ? parsed.endlessHighScore : 0,
      endlessBestOrders:
        typeof parsed.endlessBestOrders === 'number' ? parsed.endlessBestOrders : 0,
      unlockedRecipes: unlocked,
      upgrades: {
        mixerLevel: parsed.upgrades?.mixerLevel ?? 1,
        ovenLevel: parsed.upgrades?.ovenLevel ?? 1,
        turntableLevel: parsed.upgrades?.turntableLevel ?? 1,
        patienceLevel: parsed.upgrades?.patienceLevel ?? 1,
      },
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      voiceMuted: Boolean(parsed.voiceMuted),
      themeId,
      autoChangeTheme:
        typeof parsed.autoChangeTheme === 'boolean'
          ? parsed.autoChangeTheme
          : defaults.autoChangeTheme,
      moodTime,
      venueId,
      festivalId,
      wallpaperId,
      counterStyleId,
      lightingAccentId,
      ownedCosmetics,
      musicTrackId,
      musicAutoCycle:
        typeof parsed.musicAutoCycle === 'boolean'
          ? parsed.musicAutoCycle
          : defaults.musicAutoCycle,
      recipeStars: parsed.recipeStars ?? {},
      recipeHighScores: parsed.recipeHighScores ?? {},
      tutorialCompleted:
        typeof parsed.tutorialCompleted === 'boolean'
          ? parsed.tutorialCompleted
          : ordersServed > 0,
      dailyChallenge: ensureCurrentDailyChallenge(parsed.dailyChallenge),
      dailyStreakDays:
        typeof parsed.dailyStreakDays === 'number' && parsed.dailyStreakDays >= 1
          ? parsed.dailyStreakDays
          : 1,
      lastPlayDate: typeof parsed.lastPlayDate === 'string' ? parsed.lastPlayDate : null,
      dailyBonusClaimedDate:
        typeof parsed.dailyBonusClaimedDate === 'string' ? parsed.dailyBonusClaimedDate : null,
      lastSpinDate: typeof parsed.lastSpinDate === 'string' ? parsed.lastSpinDate : null,
      totalSpins: typeof parsed.totalSpins === 'number' ? parsed.totalSpins : 0,
      boosts: {
        patienceBoosts:
          typeof parsed.boosts?.patienceBoosts === 'number' ? parsed.boosts.patienceBoosts : 0,
        freeFrostingCoats:
          typeof parsed.boosts?.freeFrostingCoats === 'number'
            ? parsed.boosts.freeFrostingCoats
            : 0,
        freeSprinkles:
          typeof parsed.boosts?.freeSprinkles === 'number' ? parsed.boosts.freeSprinkles : 0,
      },
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements
        : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSaveData(fresh);
  return fresh;
}
