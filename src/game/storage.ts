import {
  createDailyChallengeForDate,
  createWeeklyChallengeForWeek,
  ensureCurrentDailyChallenge,
  ensureCurrentWeeklyChallenge,
  getCurrentWeekKey,
  getTodayDateKey,
} from './challenges';
import { DEFAULT_OWNED_COSMETICS, MOOD_TIME_ORDER } from './extras';
import {
  DEFAULT_UNLOCKED_PET_RECIPES,
  PET_RECIPE_ORDER,
  STAFF_ROLE_ORDER,
  createDefaultStaff,
} from './petsAndStaff';
import {
  CHOCOLATE_OPTION_ORDER,
  DAIRY_FREE_BASE_ORDER,
  DEFAULT_UNLOCKED_GF_RECIPES,
  GF_SPECIALTY_RECIPE_IDS,
  SAFE_FLOUR_ORDER,
  createDefaultDietaryPrefs,
} from './dietary';
import { RECIPE_ORDER } from './recipes';
import {
  AudioMode,
  BakeryThemeId,
  CounterStyleId,
  CustomerReviewEntry,
  DailyProgressReport,
  FestivalId,
  Handedness,
  LightingAccentId,
  MoodTimeId,
  MusicTrackId,
  PetRecipeId,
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

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function safeNonNegInt(v: unknown, fallback = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.floor(v));
}

function safeIntRange(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(v)));
}

function safeNumberMap<T extends string | number>(
  v: unknown,
  maxVal?: number
): Record<T, number> {
  const out: Record<string, number> = {};
  if (!isPlainObject(v)) return out as Record<T, number>;
  for (const [k, val] of Object.entries(v)) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      const clamped = maxVal !== undefined ? Math.min(maxVal, val) : val;
      out[k] = Math.floor(clamped);
    }
  }
  return out as Record<T, number>;
}

function sanitizeCustomerReviews(v: unknown): CustomerReviewEntry[] {
  if (!Array.isArray(v)) return [];
  const valid: CustomerReviewEntry[] = [];
  for (const item of v) {
    if (!isPlainObject(item)) continue;
    if (typeof item.customerName !== 'string' || typeof item.comment !== 'string') continue;
    const recipeId =
      typeof item.recipeId === 'string' && RECIPE_ORDER.includes(item.recipeId as RecipeId)
        ? (item.recipeId as RecipeId)
        : 'vanilla_cupcake';
    const entry: CustomerReviewEntry = {
      id: typeof item.id === 'string' && item.id ? item.id : `rev-${valid.length + 1}`,
      customerName: item.customerName.slice(0, 60),
      customerTitle:
        typeof item.customerTitle === 'string' && item.customerTitle
          ? item.customerTitle.slice(0, 60)
          : 'Bakery Guest',
      recipeId,
      recipeName:
        typeof item.recipeName === 'string' && item.recipeName
          ? item.recipeName.slice(0, 80)
          : 'Bakery Treat',
      stars: safeIntRange(item.stars, 1, 5, 5),
      comment: item.comment.slice(0, 240),
      dateLabel:
        typeof item.dateLabel === 'string' && item.dateLabel
          ? item.dateLabel.slice(0, 32)
          : getTodayDateKey(),
    };
    if (typeof item.goldenCrust === 'boolean') entry.goldenCrust = item.goldenCrust;
    if (typeof item.secretRecipeTitle === 'string' && item.secretRecipeTitle) {
      entry.secretRecipeTitle = item.secretRecipeTitle.slice(0, 80);
    }
    valid.push(entry);
    if (valid.length >= 30) break;
  }
  return valid;
}

export function createDailyProgressReport(dateKey = getTodayDateKey()): DailyProgressReport {
  return {
    dateKey,
    ordersServed: 0,
    perfectOrders: 0,
    vipOrders: 0,
    petOrdersServed: 0,
    coinsEarned: 0,
    staffAssistsUsed: 0,
    callsAnswered: 0,
    callsRepliedBusy: 0,
    gfOrdersCompleted: 0,
    regularsServed: 0,
  };
}

export function ensureCurrentDailyReport(saved?: Partial<DailyProgressReport> | null): DailyProgressReport {
  const today = getTodayDateKey();
  if (!isPlainObject(saved) || saved.dateKey !== today) {
    return createDailyProgressReport(today);
  }
  return {
    dateKey: today,
    ordersServed: safeNonNegInt(saved.ordersServed),
    perfectOrders: safeNonNegInt(saved.perfectOrders),
    vipOrders: safeNonNegInt(saved.vipOrders),
    petOrdersServed: safeNonNegInt(saved.petOrdersServed),
    coinsEarned: safeNonNegInt(saved.coinsEarned),
    staffAssistsUsed: safeNonNegInt(saved.staffAssistsUsed),
    callsAnswered: safeNonNegInt(saved.callsAnswered),
    callsRepliedBusy: safeNonNegInt(saved.callsRepliedBusy),
    gfOrdersCompleted: safeNonNegInt(saved.gfOrdersCompleted),
    regularsServed: safeNonNegInt(saved.regularsServed),
  };
}

function createDefaultSave(): SaveData {
  const today = getTodayDateKey();
  const weekKey = getCurrentWeekKey();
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
      ...DEFAULT_UNLOCKED_GF_RECIPES,
    ],
    upgrades: {
      mixerLevel: 1,
      ovenLevel: 1,
      turntableLevel: 1,
      patienceLevel: 1,
      gfKitLevel: 1,
      petCounterLevel: 1,
    },
    muted: false,
    musicMuted: false,
    voiceMuted: false,
    audioMode: 'full',
    handedness: 'right',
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
    recipeBakeCounts: {},
    tutorialCompleted: false,
    dailyChallenge: createDailyChallengeForDate(today),
    weeklyChallenge: createWeeklyChallengeForWeek(weekKey),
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
    customerReviews: [],
    discoveredSecretRecipes: [],
    totalCoinsEarned: 65,
    goldenCrustCount: 0,
    oopsRecoveredCount: 0,
    unlockedPetRecipes: [...DEFAULT_UNLOCKED_PET_RECIPES],
    petOrdersServed: 0,
    petAffectionPoints: 0,
    staff: createDefaultStaff(),
    chefAutoHelpPets: true,
    dailyReport: createDailyProgressReport(today),
    dietaryPrefs: createDefaultDietaryPrefs(),
    unlockedGfRecipes: [...DEFAULT_UNLOCKED_GF_RECIPES],
    gfOrdersServed: 0,
    gfDfOrdersServed: 0,
    gfPerfectSafeStreak: 0,
    safeCocoaOrdersServed: 0,
    regularCustomers: [],
  };
}

export const DEFAULT_SAVE: SaveData = createDefaultSave();

export function xpForNextLevel(level: number): number {
  return 80 + (level - 1) * 55;
}

export function loadSaveData(): SaveData {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultSave();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultSave();
    }
    const rawParsed: unknown = JSON.parse(raw);
    if (!isPlainObject(rawParsed)) {
      return createDefaultSave();
    }
    const parsed = rawParsed as Partial<SaveData>;
    const defaults = createDefaultSave();
    const savedUnlocked =
      Array.isArray(parsed.unlockedRecipes) && parsed.unlockedRecipes.length > 0
        ? parsed.unlockedRecipes.filter(
            (r): r is RecipeId => typeof r === 'string' && RECIPE_ORDER.includes(r as RecipeId)
          )
        : [...defaults.unlockedRecipes];
    // Ensure newly added free starter flavors are available for returning players too
    const unlocked = Array.from(new Set<RecipeId>([...defaults.unlockedRecipes, ...savedUnlocked]));
    const parsedLevel = safeIntRange(parsed.level, 1, 999, 1);
    const highestStageUnlocked = safeIntRange(
      parsed.highestStageUnlocked,
      1,
      999,
      Math.max(1, parsedLevel)
    );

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
        ...(Array.isArray(parsed.ownedCosmetics)
          ? parsed.ownedCosmetics.filter((c): c is string => typeof c === 'string')
          : []),
      ])
    );
    const ordersServed = safeNonNegInt(parsed.ordersServed, 0);
    const coins = safeNonNegInt(parsed.coins, defaults.coins);
    const rawUpgrades: Record<string, unknown> = isPlainObject(parsed.upgrades) ? parsed.upgrades : {};
    const rawBoosts: Record<string, unknown> = isPlainObject(parsed.boosts) ? parsed.boosts : {};

    return {
      coins,
      xp: safeNonNegInt(parsed.xp, 0),
      level: parsedLevel,
      highestStageUnlocked,
      stageStars: safeNumberMap<number>(parsed.stageStars, 5),
      highScores: safeNumberMap<number>(parsed.highScores, 100),
      ordersServed,
      currentStreak: safeNonNegInt(parsed.currentStreak, 0),
      bestStreak: safeNonNegInt(parsed.bestStreak, 0),
      noBurnStreak: safeNonNegInt(parsed.noBurnStreak, 0),
      bestNoBurnStreak: safeNonNegInt(parsed.bestNoBurnStreak, 0),
      vipOrdersCompleted: safeNonNegInt(parsed.vipOrdersCompleted, 0),
      feverActivations: safeNonNegInt(parsed.feverActivations, 0),
      endlessHighScore: safeNonNegInt(parsed.endlessHighScore, 0),
      endlessBestOrders: safeNonNegInt(parsed.endlessBestOrders, 0),
      unlockedRecipes: unlocked,
      upgrades: {
        mixerLevel: safeIntRange(rawUpgrades.mixerLevel, 1, 5, 1),
        ovenLevel: safeIntRange(rawUpgrades.ovenLevel, 1, 5, 1),
        turntableLevel: safeIntRange(rawUpgrades.turntableLevel, 1, 3, 1),
        patienceLevel: safeIntRange(rawUpgrades.patienceLevel, 1, 4, 1),
        gfKitLevel: safeIntRange(rawUpgrades.gfKitLevel, 1, 4, 1),
        petCounterLevel: safeIntRange(rawUpgrades.petCounterLevel, 1, 4, 1),
      },
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      voiceMuted: Boolean(parsed.voiceMuted),
      audioMode: ((): AudioMode => {
        if (
          parsed.audioMode === 'full' ||
          parsed.audioMode === 'sfx_only' ||
          parsed.audioMode === 'mute'
        ) {
          return parsed.audioMode;
        }
        if (parsed.muted) return 'mute';
        if (parsed.musicMuted) return 'sfx_only';
        return 'full';
      })(),
      handedness: (parsed.handedness === 'left' ? 'left' : 'right') as Handedness,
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
      recipeStars: safeNumberMap<RecipeId>(parsed.recipeStars, 5),
      recipeHighScores: safeNumberMap<RecipeId>(parsed.recipeHighScores, 100),
      recipeBakeCounts: safeNumberMap<RecipeId>(parsed.recipeBakeCounts),
      tutorialCompleted:
        typeof parsed.tutorialCompleted === 'boolean'
          ? parsed.tutorialCompleted
          : ordersServed > 0,
      dailyChallenge: ensureCurrentDailyChallenge(parsed.dailyChallenge),
      weeklyChallenge: ensureCurrentWeeklyChallenge(parsed.weeklyChallenge),
      dailyStreakDays: safeIntRange(parsed.dailyStreakDays, 1, 9999, 1),
      lastPlayDate: typeof parsed.lastPlayDate === 'string' ? parsed.lastPlayDate : null,
      dailyBonusClaimedDate:
        typeof parsed.dailyBonusClaimedDate === 'string' ? parsed.dailyBonusClaimedDate : null,
      lastSpinDate: typeof parsed.lastSpinDate === 'string' ? parsed.lastSpinDate : null,
      totalSpins: safeNonNegInt(parsed.totalSpins, 0),
      boosts: {
        patienceBoosts: safeNonNegInt(rawBoosts.patienceBoosts, 0),
        freeFrostingCoats: safeNonNegInt(rawBoosts.freeFrostingCoats, 0),
        freeSprinkles: safeNonNegInt(rawBoosts.freeSprinkles, 0),
      },
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((a): a is string => typeof a === 'string')
        : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements.filter((a): a is string => typeof a === 'string')
        : [],
      customerReviews: sanitizeCustomerReviews(parsed.customerReviews),
      discoveredSecretRecipes: Array.isArray(parsed.discoveredSecretRecipes)
        ? parsed.discoveredSecretRecipes.filter((s): s is string => typeof s === 'string')
        : [],
      totalCoinsEarned: safeNonNegInt(parsed.totalCoinsEarned, coins),
      goldenCrustCount: safeNonNegInt(parsed.goldenCrustCount, 0),
      oopsRecoveredCount: safeNonNegInt(parsed.oopsRecoveredCount, 0),
      unlockedPetRecipes: Array.from(
        new Set<PetRecipeId>([
          ...DEFAULT_UNLOCKED_PET_RECIPES,
          ...(Array.isArray(parsed.unlockedPetRecipes)
            ? parsed.unlockedPetRecipes.filter((id): id is PetRecipeId =>
                PET_RECIPE_ORDER.includes(id as PetRecipeId)
              )
            : []),
        ])
      ),
      petOrdersServed: safeNonNegInt(parsed.petOrdersServed, 0),
      petAffectionPoints: safeNonNegInt(parsed.petAffectionPoints, 0),
      staff: (() => {
        const base = createDefaultStaff();
        if (isPlainObject(parsed.staff)) {
          for (const role of STAFF_ROLE_ORDER) {
            const s = (parsed.staff as Record<string, unknown>)[role];
            if (isPlainObject(s)) {
              base[role] = {
                hired: Boolean(s.hired),
                level: safeIntRange(s.level, 1, 4, 1),
                active: typeof s.active === 'boolean' ? s.active : true,
              };
            }
          }
        }
        return base;
      })(),
      chefAutoHelpPets:
        typeof parsed.chefAutoHelpPets === 'boolean' ? parsed.chefAutoHelpPets : true,
      dailyReport: ensureCurrentDailyReport(parsed.dailyReport),
      dietaryPrefs: (() => {
        const rawPrefs = isPlainObject(parsed.dietaryPrefs) ? parsed.dietaryPrefs : null;
        const safeFlour =
          typeof rawPrefs?.safeFlour === 'string' &&
          SAFE_FLOUR_ORDER.includes(rawPrefs.safeFlour as (typeof SAFE_FLOUR_ORDER)[number])
            ? (rawPrefs.safeFlour as (typeof SAFE_FLOUR_ORDER)[number])
            : 'almond';
        const dairyFreeBase =
          typeof rawPrefs?.dairyFreeBase === 'string' &&
          DAIRY_FREE_BASE_ORDER.includes(
            rawPrefs.dairyFreeBase as (typeof DAIRY_FREE_BASE_ORDER)[number]
          )
            ? (rawPrefs.dairyFreeBase as (typeof DAIRY_FREE_BASE_ORDER)[number])
            : 'oat_milk';
        const chocolateOption =
          typeof rawPrefs?.chocolateOption === 'string' &&
          CHOCOLATE_OPTION_ORDER.includes(
            rawPrefs.chocolateOption as (typeof CHOCOLATE_OPTION_ORDER)[number]
          )
            ? (rawPrefs.chocolateOption as (typeof CHOCOLATE_OPTION_ORDER)[number])
            : 'pure_cocoa';
        return {
          glutenFree: Boolean(rawPrefs?.glutenFree),
          dairyFree: Boolean(rawPrefs?.dairyFree),
          safeFlour,
          dairyFreeBase,
          chocolateOption,
        };
      })(),
      unlockedGfRecipes: Array.from(
        new Set<RecipeId>([
          ...DEFAULT_UNLOCKED_GF_RECIPES,
          ...unlocked.filter((r) => GF_SPECIALTY_RECIPE_IDS.includes(r)),
          ...(Array.isArray(parsed.unlockedGfRecipes)
            ? parsed.unlockedGfRecipes.filter(
                (r): r is RecipeId =>
                  typeof r === 'string' && GF_SPECIALTY_RECIPE_IDS.includes(r as RecipeId)
              )
            : []),
        ])
      ),
      gfOrdersServed: safeNonNegInt(parsed.gfOrdersServed, 0),
      gfDfOrdersServed: safeNonNegInt(parsed.gfDfOrdersServed, 0),
      gfPerfectSafeStreak: safeNonNegInt(parsed.gfPerfectSafeStreak, 0),
      safeCocoaOrdersServed: safeNonNegInt(parsed.safeCocoaOrdersServed, 0),
      regularCustomers: Array.isArray(parsed.regularCustomers)
        ? parsed.regularCustomers
            .filter(
              (r): r is SaveData['regularCustomers'][number] =>
                isPlainObject(r) &&
                typeof r.name === 'string' &&
                r.name.trim().length > 0 &&
                typeof r.favoriteRecipeId === 'string' &&
                RECIPE_ORDER.includes(r.favoriteRecipeId as RecipeId)
            )
            .slice(0, 24)
            .map((r) => ({
              name: r.name.trim(),
              visits: Math.max(1, safeNonNegInt(r.visits, 1)),
              favoriteRecipeId: r.favoriteRecipeId as RecipeId,
              prefersDietary:
                r.prefersDietary === 'gf_df' || r.prefersDietary === 'gluten_free'
                  ? r.prefersDietary
                  : 'standard',
              lastSeenDate:
                typeof r.lastSeenDate === 'string' ? r.lastSeenDate : getTodayDateKey(),
            }))
        : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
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
