import { BakeryThemeId, MusicTrackId, RecipeId, SaveData } from './types';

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

export const DEFAULT_SAVE: SaveData = {
  coins: 45,
  xp: 0,
  level: 1,
  highestStageUnlocked: 1,
  stageStars: {},
  ordersServed: 0,
  currentStreak: 0,
  bestStreak: 0,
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
  },
  muted: false,
  musicMuted: false,
  themeId: 'sakura_cafe',
  autoChangeTheme: true,
  musicTrackId: 'sakura_lofi',
  musicAutoCycle: false,
  recipeStars: {},
};

export function xpForNextLevel(level: number): number {
  return 80 + (level - 1) * 55;
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        upgrades: { ...DEFAULT_SAVE.upgrades },
        unlockedRecipes: [...DEFAULT_SAVE.unlockedRecipes],
        recipeStars: {},
        stageStars: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const savedUnlocked = Array.isArray(parsed.unlockedRecipes) && parsed.unlockedRecipes.length > 0
      ? (parsed.unlockedRecipes as RecipeId[])
      : [...DEFAULT_SAVE.unlockedRecipes];
    // Ensure newly added free starter flavors are available for returning players too
    const unlocked = Array.from(new Set<RecipeId>([...DEFAULT_SAVE.unlockedRecipes, ...savedUnlocked]));
    const parsedLevel = typeof parsed.level === 'number' ? Math.max(1, parsed.level) : 1;
    const highestStageUnlocked =
      typeof parsed.highestStageUnlocked === 'number'
        ? Math.max(1, parsed.highestStageUnlocked)
        : Math.max(1, parsedLevel);

    const themeId =
      parsed.themeId && VALID_THEMES.includes(parsed.themeId)
        ? parsed.themeId
        : DEFAULT_SAVE.themeId;
    const musicTrackId =
      parsed.musicTrackId && VALID_TRACKS.includes(parsed.musicTrackId)
        ? parsed.musicTrackId
        : DEFAULT_SAVE.musicTrackId;

    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_SAVE.coins,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      level: parsedLevel,
      highestStageUnlocked,
      stageStars: parsed.stageStars ?? {},
      ordersServed: typeof parsed.ordersServed === 'number' ? parsed.ordersServed : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      unlockedRecipes: unlocked,
      upgrades: {
        mixerLevel: parsed.upgrades?.mixerLevel ?? 1,
        ovenLevel: parsed.upgrades?.ovenLevel ?? 1,
        turntableLevel: parsed.upgrades?.turntableLevel ?? 1,
      },
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      themeId,
      autoChangeTheme:
        typeof parsed.autoChangeTheme === 'boolean'
          ? parsed.autoChangeTheme
          : DEFAULT_SAVE.autoChangeTheme,
      musicTrackId,
      musicAutoCycle:
        typeof parsed.musicAutoCycle === 'boolean'
          ? parsed.musicAutoCycle
          : DEFAULT_SAVE.musicAutoCycle,
      recipeStars: parsed.recipeStars ?? {},
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedRecipes: [...DEFAULT_SAVE.unlockedRecipes],
      recipeStars: {},
      stageStars: {},
    };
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
  const fresh: SaveData = {
    ...DEFAULT_SAVE,
    upgrades: { ...DEFAULT_SAVE.upgrades },
    unlockedRecipes: [...DEFAULT_SAVE.unlockedRecipes],
    recipeStars: {},
    stageStars: {},
  };
  persistSaveData(fresh);
  return fresh;
}
