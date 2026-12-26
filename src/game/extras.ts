import {
  AchievementToastItem,
  CounterStyleId,
  FrostingId,
  LightingAccentId,
  MoodTimeId,
  RecipeId,
  SaveData,
  ShiftEventId,
  ToppingId,
  WallpaperId,
} from './types';

// =============================================================================
// MOOD / TIME-OF-DAY ATMOSPHERE PRESETS
// =============================================================================
export interface MoodTimeDef {
  id: MoodTimeId;
  name: string;
  shortLabel: string;
  description: string;
  accentColor: string;
}

export const MOOD_TIMES: Record<MoodTimeId, MoodTimeDef> = {
  sunny_morning: {
    id: 'sunny_morning',
    name: 'Sunny Morning',
    shortLabel: 'Sunny',
    description: 'Bright sunlit café windows with crisp morning beams',
    accentColor: '#D97706',
  },
  golden_evening: {
    id: 'golden_evening',
    name: 'Golden Evening',
    shortLabel: 'Evening',
    description: 'Warm sunset amber glow & cozy twilight warmth',
    accentColor: '#C2410C',
  },
  cozy_rainy: {
    id: 'cozy_rainy',
    name: 'Cozy Rainy Day',
    shortLabel: 'Rainy',
    description: 'Soft rain streaks on the window glass & warm indoor glow',
    accentColor: '#2563EB',
  },
};

export const MOOD_TIME_ORDER: MoodTimeId[] = [
  'sunny_morning',
  'golden_evening',
  'cozy_rainy',
];

// =============================================================================
// BAKERY COSMETICS SHOP CATALOG (Wallpapers, Table Cloths/Counters, Lighting)
// =============================================================================
export type CosmeticCategory = 'wallpaper' | 'counter' | 'lighting';

export interface CosmeticItemDef {
  key: string; // unique ownership key stored in save.ownedCosmetics
  category: CosmeticCategory;
  valueId: WallpaperId | CounterStyleId | LightingAccentId;
  name: string;
  description: string;
  cost: number;
  swatchA: string;
  swatchB: string;
}

export const COSMETIC_ITEMS: CosmeticItemDef[] = [
  // Wallpapers
  {
    key: 'wp:classic_cream',
    category: 'wallpaper',
    valueId: 'classic_cream',
    name: 'Classic Cream',
    description: 'Warm whipped-vanilla bakery wall with golden trim',
    cost: 0,
    swatchA: '#FFF9ED',
    swatchB: '#D4A14E',
  },
  {
    key: 'wp:pastel_pink',
    category: 'wallpaper',
    valueId: 'pastel_pink',
    name: 'Pastel Pink',
    description: 'Soft strawberry-macaron pink with cream polka accents',
    cost: 60,
    swatchA: '#FFEBF2',
    swatchB: '#E87298',
  },
  {
    key: 'wp:cozy_cocoa',
    category: 'wallpaper',
    valueId: 'cozy_cocoa',
    name: 'Cozy Cocoa',
    description: 'Rich hot-chocolate café wood paneling with caramel sheen',
    cost: 75,
    swatchA: '#6E4736',
    swatchB: '#D99B5E',
  },
  {
    key: 'wp:mint_fresh',
    category: 'wallpaper',
    valueId: 'mint_fresh',
    name: 'Mint Fresh',
    description: 'Breezy pistachio-mint patisserie tiles & cream lattice',
    cost: 70,
    swatchA: '#E5F8F0',
    swatchB: '#3AA87E',
  },

  // Table Cloths & Counter Styles
  {
    key: 'ct:warm_oak',
    category: 'counter',
    valueId: 'warm_oak',
    name: 'Warm Oak Counter',
    description: 'Classic handcrafted oak counter & cream bistro tables',
    cost: 0,
    swatchA: '#C68B59',
    swatchB: '#FFF8EC',
  },
  {
    key: 'ct:gingham_rose',
    category: 'counter',
    valueId: 'gingham_rose',
    name: 'Rose Gingham Cloths',
    description: 'Charming pink gingham table cloths & lace counter runner',
    cost: 65,
    swatchA: '#F48FB1',
    swatchB: '#FFF5F8',
  },
  {
    key: 'ct:royal_velvet',
    category: 'counter',
    valueId: 'royal_velvet',
    name: 'Royal Velvet Runners',
    description: 'Plush burgundy velvet table cloths with brushed gold trim',
    cost: 95,
    swatchA: '#8B2635',
    swatchB: '#EAB308',
  },
  {
    key: 'ct:marble_luxe',
    category: 'counter',
    valueId: 'marble_luxe',
    name: 'Calacatta Marble Luxe',
    description: 'Polished white-gold marble countertop & gleaming tabletops',
    cost: 120,
    swatchA: '#FAF8F5',
    swatchB: '#D4A14E',
  },

  // Cute Lighting Accents
  {
    key: 'lt:none',
    category: 'lighting',
    valueId: 'none',
    name: 'Natural Daylight',
    description: 'Clean sunlit bakery lighting with no extra fixtures',
    cost: 0,
    swatchA: '#FFF6E6',
    swatchB: '#E5D3BC',
  },
  {
    key: 'lt:fairy_lights',
    category: 'lighting',
    valueId: 'fairy_lights',
    name: 'Twinkling Fairy Lights',
    description: 'Warm golden string bulbs draped softly across the bakery',
    cost: 70,
    swatchA: '#FEF08A',
    swatchB: '#F59E0B',
  },
  {
    key: 'lt:neon_sign',
    category: 'lighting',
    valueId: 'neon_sign',
    name: '"Fafa Bakery" Neon Sign',
    description: 'Glowing pink & gold cursive Fafa Bakery neon wall sign!',
    cost: 110,
    swatchA: '#F472B6',
    swatchB: '#FDE047',
  },
  {
    key: 'lt:golden_lamps',
    category: 'lighting',
    valueId: 'golden_lamps',
    name: 'Brass Bistro Lamps',
    description: 'Cozy hanging brass pendant lamps casting warm golden halos',
    cost: 90,
    swatchA: '#D4A14E',
    swatchB: '#FEF3C7',
  },
];

export const DEFAULT_OWNED_COSMETICS: string[] = [
  'wp:classic_cream',
  'ct:warm_oak',
  'lt:none',
];

// =============================================================================
// DAILY SPIN WHEEL REWARDS
// =============================================================================
export interface SpinWheelSegment {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  textColor: string;
  rewardType: 'coins' | 'patience' | 'frosting' | 'sprinkles';
  amount: number;
  description: string;
}

export const SPIN_WHEEL_SEGMENTS: SpinWheelSegment[] = [
  {
    id: 'coins_40',
    label: '+40 Coins',
    shortLabel: '+40c',
    color: '#FDE68A',
    textColor: '#78350F',
    rewardType: 'coins',
    amount: 40,
    description: 'A warm handful of bakery coins!',
  },
  {
    id: 'patience_2',
    label: '2× Patience Boost',
    shortLabel: '+20s ×2',
    color: '#A7F3D0',
    textColor: '#065F46',
    rewardType: 'patience',
    amount: 2,
    description: 'Adds +20s customer patience anytime during a rush!',
  },
  {
    id: 'coins_85',
    label: '+85 Coins',
    shortLabel: '+85c',
    color: '#FBCFE8',
    textColor: '#831843',
    rewardType: 'coins',
    amount: 85,
    description: 'Sweet patisserie tip jar bonus!',
  },
  {
    id: 'frosting_2',
    label: '2× Free Base Coat',
    shortLabel: 'Frost ×2',
    color: '#DDD6FE',
    textColor: '#4C1D95',
    rewardType: 'frosting',
    amount: 2,
    description: 'Instant silky full-cake frosting swirl boost!',
  },
  {
    id: 'sprinkles_3',
    label: '3× Rainbow Sprinkles',
    shortLabel: 'Sprink ×3',
    color: '#FED7AA',
    textColor: '#7C2D12',
    rewardType: 'sprinkles',
    amount: 3,
    description: 'Tap to shower dazzling bonus sprinkles on any bake!',
  },
  {
    id: 'coins_160',
    label: '+160 JACKPOT!',
    shortLabel: '160c ★',
    color: '#F43F5E',
    textColor: '#FFFFFF',
    rewardType: 'coins',
    amount: 160,
    description: 'Golden Oven Jackpot! Huge coin prize!',
  },
];

// =============================================================================
// ACHIEVEMENTS / BADGES SYSTEM
// =============================================================================
export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  getProgress: (save: SaveData) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_bake',
    title: 'First Bake',
    description: 'Serve your very first delicious order at Fafa Bakery.',
    rewardCoins: 25,
    target: 1,
    getProgress: (s) => Math.min(1, s.ordersServed),
  },
  {
    id: 'vip_host',
    title: 'VIP Star Host',
    description: 'Impress a VIP / Mystery Customer before patience runs out.',
    rewardCoins: 50,
    target: 1,
    getProgress: (s) => Math.min(1, s.vipOrdersCompleted),
  },
  {
    id: 'fever_starter',
    title: 'Fever Starter',
    description: 'Trigger x3 Fever Mode with 5 consecutive perfect orders.',
    rewardCoins: 60,
    target: 1,
    getProgress: (s) => Math.min(1, s.feverActivations),
  },
  {
    id: 'no_burn_10',
    title: 'No Burn Streak',
    description: 'Bake 10 consecutive orders without burning a single cake.',
    rewardCoins: 120,
    target: 10,
    getProgress: (s) => Math.min(10, Math.max(s.noBurnStreak, s.bestNoBurnStreak)),
  },
  {
    id: 'decorator',
    title: 'Bakery Decorator',
    description: 'Purchase any Wallpaper, Table Cloth, or Lighting cosmetic.',
    rewardCoins: 45,
    target: 1,
    getProgress: (s) =>
      Math.min(
        1,
        s.ownedCosmetics.filter((k) => !DEFAULT_OWNED_COSMETICS.includes(k)).length
      ),
  },
  {
    id: 'endless_pro',
    title: 'Endless Rush Pro',
    description: 'Serve 5+ orders in a single Endless Rush shift.',
    rewardCoins: 80,
    target: 5,
    getProgress: (s) => Math.min(5, s.endlessBestOrders),
  },
  {
    id: 'lucky_spinner',
    title: 'Daily Lucky Spin',
    description: 'Spin the Daily Reward Wheel at Fafa Bakery.',
    rewardCoins: 25,
    target: 1,
    getProgress: (s) => Math.min(1, s.totalSpins),
  },
  {
    id: 'master_baker_50',
    title: 'Master Baker',
    description: 'Serve 50 total orders across Fafa Bakery.',
    rewardCoins: 200,
    target: 50,
    getProgress: (s) => Math.min(50, s.ordersServed),
  },
  {
    id: 'golden_crust_pro',
    title: 'Golden Crust Whisperer',
    description: 'Nail the oven Golden Crust timing bar 3 times.',
    rewardCoins: 75,
    target: 3,
    getProgress: (s) => Math.min(3, s.goldenCrustCount ?? 0),
  },
  {
    id: 'secret_alchemist',
    title: 'Secret Recipe Discoverer',
    description: 'Uncover a hidden Easter Egg combo at Fafa Bakery!',
    rewardCoins: 90,
    target: 1,
    getProgress: (s) => Math.min(1, (s.discoveredSecretRecipes ?? []).length),
  },
];

/**
 * Evaluates all achievements against updated SaveData.
 * Newly unlocked achievements are recorded and returned for toast notifications.
 */
export function evaluateNewAchievements(save: SaveData): {
  nextSave: SaveData;
  newlyUnlocked: AchievementToastItem[];
} {
  const unlockedSet = new Set(save.unlockedAchievements);
  const newlyUnlocked: AchievementToastItem[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (!unlockedSet.has(ach.id) && ach.getProgress(save) >= ach.target) {
      unlockedSet.add(ach.id);
      newlyUnlocked.push({
        id: ach.id,
        title: ach.title,
        description: ach.description,
        rewardCoins: ach.rewardCoins,
      });
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextSave: save, newlyUnlocked: [] };
  }

  return {
    nextSave: {
      ...save,
      unlockedAchievements: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}

export const GAME_SHARE_URL = 'https://my-baking-game.vercel.app';

// =============================================================================
// SHIFT EVENTS (Rush Hour & Warm Lamp / Slow Oven)
// =============================================================================
export interface ShiftEventDef {
  id: ShiftEventId;
  title: string;
  shortLabel: string;
  description: string;
  accentColor: string;
  bgClass: string;
}

export const SHIFT_EVENTS: Record<ShiftEventId, ShiftEventDef> = {
  none: {
    id: 'none',
    title: 'Cozy Bakery Shift',
    shortLabel: 'Normal',
    description: 'Standard oven heat and relaxed café pace.',
    accentColor: '#9A5A3A',
    bgClass: 'bg-[#FAF2E6] border-[#E5D3BC] text-[#5C4436]',
  },
  rush_hour: {
    id: 'rush_hour',
    title: 'Rush Hour! 2× Tips',
    shortLabel: 'Rush Hour · 2× Tips',
    description: 'Customers move faster, but every order pays Double Tips!',
    accentColor: '#DC2626',
    bgClass: 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]',
  },
  warm_lamp: {
    id: 'warm_lamp',
    title: 'Warm Lamp · Slow Oven',
    shortLabel: 'Slow Oven · Easy Golden',
    description: 'Gentle amber heat slows the oven & timing bar for crisp Golden Crusts!',
    accentColor: '#D97706',
    bgClass: 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]',
  },
};

// =============================================================================
// 3 SECRET RECIPES / EASTER EGG COMBOS
// =============================================================================
export interface SecretRecipeDef {
  id: string;
  title: string;
  subtitle: string;
  crypticHint: string;
  recipeSummary: string;
  bonusCoins: number;
  baseRecipes: RecipeId[];
  frostings: FrostingId[];
  requiredToppings: ToppingId[];
}

export const SECRET_RECIPES: SecretRecipeDef[] = [
  {
    id: 'midnight_berry_crown',
    title: 'Midnight Berry Crown',
    subtitle: 'Velvety dark chocolate crowned with twin forest berries',
    crypticHint: 'Pair any Chocolate base + Chocolate or Berry frosting + Strawberries & Blueberries.',
    recipeSummary: 'Chocolate Base · Chocolate/Berry Frosting · Strawberries + Blueberries',
    bonusCoins: 45,
    baseRecipes: ['chocolate_fudge', 'chocolate_muffin', 'black_forest_cake'],
    frostings: ['chocolate', 'strawberry', 'caramel'],
    requiredToppings: ['strawberry', 'blueberry'],
  },
  {
    id: 'fafa_rainbow_fiesta',
    title: "Fafa's Rainbow Fiesta",
    subtitle: 'Celebration sponge sparkling with sprinkles & a birthday candle',
    crypticHint: 'Pair Vanilla, Cookie, Sponge, or Celebration base + Sprinkles & a Birthday Candle.',
    recipeSummary: 'Vanilla/Cookie/Sponge Base · Any Sweet Frosting · Sprinkles + Candle',
    bonusCoins: 50,
    baseRecipes: ['vanilla_cupcake', 'sugar_cookies', 'soft_sponge_cake', 'tres_leches_milk_cake', 'royal_wedding_tier'],
    frostings: ['vanilla', 'strawberry', 'lemon', 'chocolate', 'mint', 'matcha', 'caramel'],
    requiredToppings: ['sprinkles', 'candle'],
  },
  {
    id: 'royal_matcha_macaron',
    title: 'Royal Garden Macaron',
    subtitle: 'Fragrant botanical patisserie topped with French macaron & fresh mint',
    crypticHint: 'Top any Tart, Matcha, Caramel, or Red Velvet bake with a Macaron & Mint Leaf.',
    recipeSummary: 'Matcha/Tart/Caramel/Red Velvet Base · Macaron + Mint Leaf',
    bonusCoins: 55,
    baseRecipes: ['matcha_cake', 'strawberry_tart', 'caramel_pudding', 'red_velvet', 'lemon_meringue', 'pistachio_rose_cake'],
    frostings: ['matcha', 'vanilla', 'strawberry', 'lemon', 'chocolate', 'mint', 'caramel'],
    requiredToppings: ['macaron', 'mint_leaf'],
  },
];

export function detectSecretRecipe(
  recipeId: RecipeId,
  dominantFrosting: FrostingId,
  placedCounts: Record<ToppingId, number>
): SecretRecipeDef | null {
  for (const secret of SECRET_RECIPES) {
    const baseMatch = secret.baseRecipes.includes(recipeId);
    const frostMatch = secret.frostings.includes(dominantFrosting);
    const toppingsMatch = secret.requiredToppings.every((tid) => (placedCounts[tid] ?? 0) >= 1);
    if (baseMatch && frostMatch && toppingsMatch) {
      return secret;
    }
  }
  return null;
}

// =============================================================================
// FUNNY CUSTOMER REVIEWS GENERATOR
// =============================================================================
export function buildShortReviewComment(
  stars: number,
  recipeName: string,
  toppingsPlaced: number,
  goldenCrust: boolean,
  secretTitle?: string
): string {
  if (secretTitle) {
    return `5 stars! Discovered the secret "${secretTitle}"—my taste buds are doing backflips!`;
  }
  if (goldenCrust && stars >= 4) {
    return `That Golden Crust on the ${recipeName} actually crunched in harmony. Pure magic!`;
  }
  if (stars === 5) {
    const pool = [
      toppingsPlaced >= 3
        ? `5 stars, best sprinkles & toppings ever on this ${recipeName}!`
        : `5 stars! Melt-in-your-mouth ${recipeName}, Fafa Bakery never misses!`,
      `I came for one bite of ${recipeName} and accidentally ate the whole plate. 10/10!`,
      `Fluffier than a cloud and prettier than a postcard—my new favorite bakery!`,
      `Best ${recipeName} in town! Already telling my whole group chat to visit Fafa Bakery!`,
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (stars === 4) {
    const pool = [
      `Super tasty ${recipeName}! Warm, cozy, and vanished in 30 seconds flat.`,
      `4 stars! Loved the frosting swirl—just save me an extra slice tomorrow!`,
      `Yummy ${recipeName} with great cozy vibes. Worth every crumb!`,
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (stars === 3) {
    const pool = [
      `Pretty decent ${recipeName}! Cute vibe, could use a tiny bit more polish.`,
      `3 stars—solid afternoon snack with coffee, excited to try it even crisper next time!`,
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool = [
    `Whoa, my ${recipeName} came out extra crispy—let's pretend it's "campfire style"!`,
    `Haha, a little messy today, Chef! I'll come back once the oven cools down.`,
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

// =============================================================================
// GIFT CAKE CARD PRESET NOTES
// =============================================================================
export const GIFT_CARD_NOTES: string[] = [
  'Baked a fresh slice just for you at Fafa Bakery! Hope your day is sweet!',
  'Sending warm oven hugs and extra rainbow sprinkles your way!',
  'Happy celebration! Made you a five-star custom cake—come try beating my score!',
  'Thinking of you! Grab a cozy cup of tea and enjoy this virtual treat!',
];

