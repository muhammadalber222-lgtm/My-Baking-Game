export type GamePhase =
  | 'HUB'
  | 'ORDER'
  | 'PREP_MIX'
  | 'POUR'
  | 'BAKE'
  | 'DECORATE'
  | 'SERVE';

export type VenueId = 'bakery_shop' | 'grand_restaurant' | 'luxury_mall';

export type FestivalId =
  | 'christmas'
  | 'eid'
  | 'diwali'
  | 'lunar_new_year'
  | 'sakura_festival'
  | 'halloween'
  | 'thanksgiving'
  | 'everyday';

export type WallpaperId =
  | 'classic_stripe'
  | 'classic_cream'
  | 'pastel_pink'
  | 'cozy_cocoa'
  | 'mint_fresh'
  | 'floral_rose'
  | 'royal_damask'
  | 'terracotta_tile'
  | 'sage_botanical'
  | 'starry_velvet'
  | 'marble_gold'
  | 'warm_brick';

export type MoodTimeId = 'sunny_morning' | 'golden_evening' | 'cozy_rainy';

export type CounterStyleId = 'warm_oak' | 'gingham_rose' | 'royal_velvet' | 'marble_luxe';

export type LightingAccentId = 'none' | 'fairy_lights' | 'neon_sign' | 'golden_lamps';

export type GameMode = 'career' | 'endless';

export interface PlayerBoosts {
  patienceBoosts: number;
  freeFrostingCoats: number;
  freeSprinkles: number;
}

export interface AchievementToastItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
}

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
  | 'tres_leches_milk_cake'
  | 'butter_croissant'
  | 'chocolate_muffin'
  | 'pistachio_rose_cake'
  | 'tiramisu_gateau'
  | 'lotus_biscoff_cake'
  | 'black_forest_cake'
  | 'gingerbread_spice'
  | 'royal_wedding_tier';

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
  unlockLevel?: number; // automatic unlock milestone level
  venue?: VenueId;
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
    | 'silver_wave'
    | 'hijab'
    | 'turban'
    | 'braids'
    | 'pompadour'
    | 'afro';
  accessory?: 'glasses' | 'earrings' | 'scarf' | 'mustache' | 'bowtie' | 'headband' | 'none';
  outfitColor: string;
  accentColor: string;
  greeting: string;
  partner?: Omit<CustomerProfile, 'partner'>;
}

export interface WaitingCustomer {
  customer: CustomerProfile;
  seatIndex: number; // 0..5
  queueNumber: number; // 1..6 visible line order
  cravingRecipeId: RecipeId;
  seed: number;
  waitSec: number;
}

export interface DialogueMessage {
  id: number;
  speaker: string;
  role: 'customer' | 'chef' | 'phone';
  text: string;
  mood: 'neutral' | 'happy' | 'urgent' | 'upset';
}

export interface IncomingPhoneOrder {
  id: string;
  customer: CustomerProfile;
  recipeId: RecipeId;
  frostingId: FrostingId;
  rewardCoins: number;
  bonusCoins: number;
  urgentNote: string;
  stageLevel: number;
}

export interface RequiredTopping {
  id: ToppingId;
  count: number;
}

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master' | 'Grandmaster';

export interface LevelDef {
  level: number;
  venue: VenueId;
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
  unlockRecipeId?: RecipeId;
}

export interface CustomerOrder {
  id: string;
  stageLevel: number;
  stageTitle: string;
  venue: VenueId;
  difficulty: DifficultyTier;
  isVip: boolean;
  isMysteryVip?: boolean;
  mysteryRequestLabel?: string;
  isEndless?: boolean;
  endlessOrderNum?: number;
  isPhoneDelivery?: boolean;
  deliveryAddress?: string;
  expressBonusCoins?: number;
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
  vipBonusStar?: boolean;
  vipDoubleCoins?: boolean;
  comboMultiplier: 1 | 2 | 3;
  feverActive: boolean;
  passedLevel: boolean;
  isNewHighScore: boolean;
  coinsEarned: number;
  speedBonusCoins: number;
  festivalBonusCoins: number;
  expressBonusCoins: number;
  beatRushTimer: boolean;
  xpEarned: number;
  leveledUp: boolean;
  unlockedNextStage: number | null;
  unlockedVenue: VenueId | null;
  unlockedRecipeName: string | null;
  // Endless Rush fields
  isEndlessRun?: boolean;
  endlessPointsEarned?: number;
  endlessRunScore?: number;
  endlessHeartsLeft?: number;
  endlessHeartLost?: boolean;
  endlessGameOver?: boolean;
  endlessIsNewRecord?: boolean;
  endlessOrdersTotal?: number;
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
  noBurnStreak: number;
  bestNoBurnStreak: number;
  vipOrdersCompleted: number;
  feverActivations: number;
  endlessHighScore: number;
  endlessBestOrders: number;
  unlockedRecipes: RecipeId[];
  upgrades: {
    mixerLevel: number; // 1..3
    ovenLevel: number; // 1..3
    turntableLevel: number; // 1..2
    patienceLevel: number; // 1..3
  };
  muted: boolean;
  musicMuted: boolean;
  voiceMuted: boolean;
  themeId: BakeryThemeId;
  autoChangeTheme: boolean;
  moodTime: MoodTimeId;
  venueId: VenueId;
  festivalId: FestivalId;
  wallpaperId: WallpaperId;
  counterStyleId: CounterStyleId;
  lightingAccentId: LightingAccentId;
  ownedCosmetics: string[];
  musicTrackId: MusicTrackId;
  musicAutoCycle: boolean;
  recipeStars: Partial<Record<RecipeId, number>>;
  recipeHighScores: Partial<Record<RecipeId, number>>;
  tutorialCompleted: boolean;
  dailyChallenge: DailyChallengeState;
  dailyStreakDays: number;
  lastPlayDate: string | null;
  dailyBonusClaimedDate: string | null;
  lastSpinDate: string | null;
  totalSpins: number;
  boosts: PlayerBoosts;
  unlockedAchievements: string[];
  claimedAchievements: string[];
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
  gameMode: GameMode;
  isPaused: boolean;
  order: CustomerOrder | null;
  selectedRecipeId: RecipeId;
  selectedStageLevel: number;
  rushTimeLeftSec: number | null;
  rushTimerTotalSec: number | null;
  // Combo / Fever & Endless Rush live state
  comboStreak: number;
  comboMultiplier: 1 | 2 | 3;
  feverActive: boolean;
  endlessHearts: number;
  endlessScore: number;
  endlessOrdersServed: number;
  themeId: BakeryThemeId;
  moodTime: MoodTimeId;
  venueId: VenueId;
  festivalId: FestivalId;
  wallpaperId: WallpaperId;
  counterStyleId: CounterStyleId;
  lightingAccentId: LightingAccentId;
  waitingCustomersCount: number;
  activeDialogue: DialogueMessage | null;
  incomingCall: IncomingPhoneOrder | null;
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
