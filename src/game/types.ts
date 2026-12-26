export type GamePhase =
  | 'HUB'
  | 'ORDER'
  | 'PREP_MIX'
  | 'POUR'
  | 'BAKE'
  | 'DECORATE'
  | 'SERVE';

export type BakeryThemeId =
  | 'sakura_cafe'
  | 'parisian_sunset'
  | 'midnight_starry'
  | 'mint_garden'
  | 'alpine_winter';

export type MusicTrackId =
  | 'sakura_lofi'
  | 'parisian_morning'
  | 'sugar_waltz'
  | 'berry_swing'
  | 'midnight_jazz'
  | 'caramel_box';

export type RecipeId =
  | 'vanilla_cupcake'
  | 'chocolate_fudge'
  | 'strawberry_tart'
  | 'sugar_cookies'
  | 'red_velvet'
  | 'lemon_meringue'
  | 'blueberry_velvet'
  | 'caramel_tart'
  | 'matcha_cake'
  | 'mango_cheesecake'
  | 'caramel_pudding'
  | 'dry_pound_cake'
  | 'soft_sponge_cake'
  | 'tres_leches_milk_cake';

export type IngredientId =
  | 'flour'
  | 'eggs'
  | 'sugar'
  | 'milk'
  | 'butter'
  | 'cocoa'
  | 'vanilla'
  | 'baking_powder'
  | 'cream'
  | 'berries';

export type FrostingId =
  | 'strawberry'
  | 'chocolate'
  | 'vanilla'
  | 'mint'
  | 'lemon'
  | 'matcha'
  | 'caramel';

export type ToppingId =
  | 'strawberry'
  | 'cherry'
  | 'sprinkles'
  | 'choco_chips'
  | 'candle'
  | 'blueberry'
  | 'macaron'
  | 'mint_leaf';

export type MoldType = 'cupcake_tin' | 'round_pan' | 'tart_tin' | 'cookie_sheet';

export interface RecipeDef {
  id: RecipeId;
  name: string;
  tagline: string;
  mold: MoldType;
  moldLabel: string;
  ingredients: IngredientId[];
  batterColorRaw: string;
  batterColorMixed: string;
  bakedColorPerfect: string;
  bakedColorLight: string;
  bakedColorDark: string;
  targetTemp: 160 | 180 | 200;
  bakeDurationSec: number; // time to reach center of perfect zone at exact temp
  baseCoins: number;
  baseXp: number;
  unlockCost: number; // 0 means unlocked from start
  defaultFrosting: FrostingId;
}

export interface IngredientDef {
  id: IngredientId;
  name: string;
  shortLabel: string;
  color: string;
  accentColor: string;
  actionHint: string;
}

export interface FrostingDef {
  id: FrostingId;
  name: string;
  color: string;
  highlight: string;
  shadow: string;
}

export interface ToppingDef {
  id: ToppingId;
  name: string;
  shortName: string;
  color: string;
  radius: number;
}

export interface CustomerProfile {
  name: string;
  title: string;
  gender: 'female' | 'male';
  ageGroup?: 'child' | 'young' | 'senior';
  faceShape?: 'oval' | 'round' | 'angular';
  freckles?: boolean;
  beard?: 'full' | 'mustache' | 'none';
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  lipColor: string;
  hairStyle:
    | 'bun'
    | 'bob'
    | 'curly'
    | 'beret'
    | 'chef'
    | 'pigtails'
    | 'short_messy'
    | 'silver_wave';
  accessory?: 'glasses' | 'earrings' | 'scarf' | 'mustache' | 'bowtie' | 'none';
  outfitColor: string;
  accentColor: string;
  greeting: string;
  partner?: Omit<CustomerProfile, 'partner'>;
}

export interface WaitingCustomer {
  customer: CustomerProfile;
  seatIndex: number; // 0, 1, 2
  cravingRecipeId: RecipeId;
  seed: number;
}

export interface RequiredTopping {
  id: ToppingId;
  count: number;
}

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master' | 'Grandmaster';

export interface LevelDef {
  level: number;
  title: string;
  subtitle: string;
  difficulty: DifficultyTier;
  perfectHalfWidth: number;
  bakeSpeedMult: number;
  mixEffortMult: number;
  toppingTypes: number;
  minToppingCount: number;
  maxToppingCount: number;
  allowCustomDoneness: boolean;
  allowCustomTemp: boolean;
  exactToppingsRule: boolean;
  rushTimerSec: number | null;
  vipChance: number;
  frostingMatchThreshold: number;
  coinMultiplier: number;
  xpMultiplier: number;
  modifiers: string[];
}

export interface CustomerOrder {
  id: string;
  stageLevel: number;
  stageTitle: string;
  difficulty: DifficultyTier;
  isVip: boolean;
  recipeId: RecipeId;
  customer: CustomerProfile;
  targetTemp: 160 | 180 | 200;
  bakingLabel: 'Light Golden' | 'Golden Baked' | 'Deep Golden';
  perfectMin: number; // 0..1 baking progress
  perfectMax: number; // 0..1 baking progress
  frostingId: FrostingId;
  toppings: RequiredTopping[];
  exactToppings: boolean;
  rushTimerSec: number | null;
  bakeSpeedMult: number;
  mixEffortMult: number;
  frostingMatchThreshold: number;
  modifiers: string[];
  rewardCoins: number;
  xpMultiplier: number;
}

export interface FrostingDot {
  lx: number; // cake-local X (relative to turntable center)
  ly: number; // cake-local Y (relative to turntable center)
  color: string;
  highlight: string;
  shadow: string;
  radius: number;
  frostingId: FrostingId;
}

export interface PlacedTopping {
  id: ToppingId;
  lx: number;
  ly: number;
  rot: number;
  scale: number;
  seed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'sparkle' | 'smoke' | 'heart' | 'crumb' | 'confetti' | 'shell';
  rot: number;
  vrot: number;
}

export interface DailyChallengeState {
  dateKey: string;
  challengeId: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface ScoreBreakdown {
  mixingPct: number;
  bakingPct: number;
  bakingStatus: 'Raw' | 'Underbaked' | 'Perfect' | 'Overbaked' | 'Burnt';
  frostingPct: number;
  frostingColorMatch: boolean;
  toppingsPct: number;
  wrongToppingsPenalty: number;
  totalPct: number;
  stars: number; // 1..5
  passedLevel: boolean;
  isNewHighScore: boolean;
  coinsEarned: number;
  speedBonusCoins: number;
  beatRushTimer: boolean;
  xpEarned: number;
  leveledUp: boolean;
  unlockedNextStage: number | null;
  qualityTier: 'great' | 'mid' | 'bad';
  customerReaction: string;
  chefComment: string;
  betterLuckMessage: string | null;
}

export interface SaveData {
  coins: number;
  xp: number;
  level: number;
  highestStageUnlocked: number;
  stageStars: Record<number, number>;
  highScores: Record<number, number>;
  ordersServed: number;
  currentStreak: number;
  bestStreak: number;
  unlockedRecipes: RecipeId[];
  upgrades: {
    mixerLevel: number; // 1..3
    ovenLevel: number; // 1..3
    turntableLevel: number; // 1..2
    patienceLevel: number; // 1..3
  };
  muted: boolean;
  musicMuted: boolean;
  themeId: BakeryThemeId;
  autoChangeTheme: boolean;
  musicTrackId: MusicTrackId;
  musicAutoCycle: boolean;
  recipeStars: Partial<Record<RecipeId, number>>;
  tutorialCompleted: boolean;
  dailyChallenge: DailyChallengeState;
  dailyStreakDays: number;
  lastPlayDate: string | null;
  dailyBonusClaimedDate: string | null;
}

export interface DragItem {
  kind: 'ingredient' | 'whisk' | 'bowl' | 'pan' | 'topping';
  id: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  tilt: number;
  added?: boolean;
  pouring?: boolean;
  crackAnim?: number; // 0..1 for egg crack animation
}

export interface UISnapshot {
  phase: GamePhase;
  isPaused: boolean;
  order: CustomerOrder | null;
  selectedRecipeId: RecipeId;
  selectedStageLevel: number;
  rushTimeLeftSec: number | null;
  rushTimerTotalSec: number | null;
  themeId: BakeryThemeId;
  waitingCustomersCount: number;
  // Prep & Mix
  ingredientsAdded: IngredientId[];
  allIngredientsAdded: boolean;
  whiskActive: boolean;
  smoothness: number; // 0..100
  // Pour
  pourProgress: number; // 0..100
  // Bake
  panInOven: boolean;
  ovenDoorClosed: boolean;
  ovenTemp: 0 | 160 | 180 | 200;
  bakeProgress: number; // 0..1.35 (0..0.45 raw/under, 0.55..0.80 perfect, >1.0 burnt)
  bakingActive: boolean;
  bakeFinished: boolean;
  bakeStatus: 'Waiting' | 'Raw' | 'Underbaked' | 'Perfect' | 'Overbaked' | 'Burnt';
  bakeTimerSec: number;
  // Decorate
  activeTool: 'pipe' | 'topping';
  selectedFrosting: FrostingId;
  selectedTopping: ToppingId | null;
  pipeBrushSize: 'wide' | 'fine';
  turntableSpinning: boolean;
  turntableSpeed: number;
  frostingCoverage: number; // 0..100
  placedToppingsCount: Record<ToppingId, number>;
  canUndoDecor: boolean;
  // Serve
  score: ScoreBreakdown | null;
  // Hint banner text
  hintText: string;
}
