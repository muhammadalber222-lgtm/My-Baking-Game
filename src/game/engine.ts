import { sound } from './audio';
import { triggerHaptic } from './haptics';
import {
  CUSTOMERS,
  FROSTING_ORDER,
  FROSTINGS,
  INGREDIENTS,
  INSCRIPTION_INKS,
  PRESET_INSCRIPTIONS,
  RECIPES,
  TOPPING_ORDER,
  TOPPINGS,
  generateCustomerOrder,
  getLevelDef,
} from './recipes';
import {
  BOWL_CENTER,
  OVEN_CHAMBER,
  OVEN_DIAL,
  POUR_MOLD_CENTER,
  RenderState,
  SceneBubble,
  TURNTABLE_CENTER,
  VIRTUAL_H,
  VIRTUAL_W,
  getPastryDecorZones,
  getPastryShortNoun,
  getPastryVisualKind,
  getToppingTrayPos,
  isLocalPointOnPastry,
  renderGame,
} from './renderer';
import { applyOrderToDailyProgress } from './challenges';
import {
  MOOD_TIME_ORDER,
  buildShortReviewComment,
  detectSecretRecipe,
} from './extras';
import {
  PET_RECIPES,
  STAFF_ROLE_ORDER,
  STAFF_ROSTER,
  generatePetOrder,
  getDailyTeamBriefing,
  getStaffChatDialogue,
} from './petsAndStaff';
import {
  GF_SPECIALTY_RECIPE_IDS,
  evaluateDietaryPrep,
  getDietaryRequirementLabel,
  orderInvolvesChocolate,
} from './dietary';
import {
  assignUniqueCustomerIdentity,
  cleanQuoteRedundancy,
} from './nameManager';
import { ensureCurrentDailyReport, xpForNextLevel } from './storage';
import { BAKERY_THEMES, THEME_ORDER } from './themes';
import {
  ActiveOopsEvent,
  CakeInscription,
  ChocolateOptionId,
  CustomerOrder,
  CustomerReviewEntry,
  DailyProgressReport,
  DairyFreeBaseId,
  DialogueMessage,
  DietaryRequirement,
  DragItem,
  SafeFlourId,
  FrostingDot,
  FrostingId,
  GameMode,
  GamePhase,
  HubZoneId,
  IncomingPhoneOrder,
  IngredientId,
  InscriptionInkId,
  KitchenActorState,
  Particle,
  PetOrder,
  PlacedTopping,
  RecipeId,
  RequiredTopping,
  SaveData,
  ScoreBreakdown,
  ShiftEventId,
  StaffRoleId,
  ToppingId,
  UISnapshot,
  VenueId,
  WaitingCustomer,
} from './types';
import { voice } from './voice';
import { FESTIVALS, getVenueForLevel, isVenueUnlocked } from './worlds';

type SnapshotListener = (snapshot: UISnapshot) => void;
type SaveListener = (save: SaveData) => void;

// Call Orders vs. Restaurant/Shop Fairness & Cooldown Constants
export const CALL_MAX_CONCURRENT = 1;
export const CALL_RING_DURATION_SEC = 14;
export const CALL_INITIAL_DELAY_SEC = 28;
export const CALL_MIN_COOLDOWN_SEC = 30;
export const CALL_COOLDOWN_AFTER_ANSWER_SEC = 45;
export const CALL_COOLDOWN_AFTER_DECLINE_SEC = 50;
export const CALL_COOLDOWN_AFTER_BUSY_REPLY_SEC = 40;
export const CALL_COOLDOWN_AFTER_MISS_SEC = 35;
export const CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC = 26;
export const CALL_SNOOZE_HOLD_SEC = 20;
export const CALL_MAX_SNOOZES = 2;
export const CALL_RINGING_PATIENCE_MULT = 0.25; // 75% slower while phone rings
export const CALL_ACTIVE_ORDER_PATIENCE_MULT = 0.35; // 65% slower while preparing a call order
export const CALL_GRACE_BUFFER_SEC = 8; // 8s full patience pause on answer/snooze/dismiss

const DRY_INGREDIENTS: IngredientId[] = ['flour', 'sugar', 'cocoa', 'baking_powder'];

const DESKTOP_LEFT_TRAY_SLOTS = [
  { x: 155, y: 462 },
  { x: 303, y: 462 },
  { x: 155, y: 584 },
  { x: 303, y: 584 },
];

const DESKTOP_RIGHT_TRAY_SLOTS = [
  { x: 977, y: 462 },
  { x: 1125, y: 462 },
  { x: 977, y: 584 },
  { x: 1125, y: 584 },
];

const PORTRAIT_SLOTS = [
  { x: 468, y: 248 },
  { x: 582, y: 248 },
  { x: 698, y: 248 },
  { x: 812, y: 248 },
  { x: 468, y: 626 },
  { x: 576, y: 626 },
  { x: 684, y: 626 },
  { x: 760, y: 342 },
];

const WHISK_HOME = { x: 842, y: 326 };
const PORTRAIT_WHISK_HOME = { x: 814, y: 616 };

export class BakingGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  // Viewport transform from CSS canvas pixels to virtual 1280x720
  private viewScale = 1;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  private cssW = 1280;
  private cssH = 720;
  private isPortrait = false;
  // Portrait HUB horizontal camera focus & smooth touch swipe panning (Single Source of Truth)
  private activeHubZone: HubZoneId = 'counter';
  private hubFocusX = 640;
  private hubTargetFocusX = 640;
  private hubPanning = false;
  private hubPanMoved = false;
  private hubPanLockedAxis: 'none' | 'x' | 'y' = 'none';
  private hubPanStartClientX = 0;
  private hubPanStartClientY = 0;
  private hubPanStartFocusX = 640;
  private hubPanLastClientX = 0;
  private hubPanLastTime = 0;
  private hubPanVelocityX = 0;
  private hubPendingTapPt: { x: number; y: number } | null = null;

  // Game & save state
  private save: SaveData;
  private onSnapshot: SnapshotListener;
  private onSaveChange: SaveListener;
  private lastEmitTime = 0;
  private forceEmit = true;

  private phase: GamePhase = 'HUB';
  private gameMode: GameMode = 'career';
  private isPaused = false;
  private time = 0;
  private selectedRecipeId: RecipeId = 'vanilla_cupcake';
  private selectedStageLevel = 1;
  private rushTimeLeftSec: number | null = null;
  private order: CustomerOrder | null = null;
  private waitingCustomers: WaitingCustomer[] = [];
  private ordersStartedCount = 0;

  // Combo / Fever Mode & Endless Rush state
  private comboStreak = 0;
  private endlessHearts = 3;
  private endlessScore = 0;
  private endlessOrdersServed = 0;
  private lastScatterPt: { x: number; y: number } | null = null;

  // Gameplay Twists, Mini-Games, Shift Events & Oops state
  private shiftEvent: ShiftEventId = 'none';
  private grabMiniGamePending = false;
  private grabBonusCoins = 0;
  private ovenMeterPos = 0.5;
  private ovenMeterDir = 1;
  private goldenCrustEarned = false;
  private ovenPullFeedback: 'none' | 'golden_crust' | 'slightly_raw' | 'slightly_burnt' = 'none';
  private activeOops: ActiveOopsEvent | null = null;
  private oopsTriggeredThisOrder = false;
  private oopsRecoveryCoins = 0;

  // Separate Pet Treats Counter & Animated Chef/Staff Movement
  private petOrders: PetOrder[] = [];
  private petSpawnTimer = 6.5;
  private kitchenActors: KitchenActorState[] = [];
  private chefAutoPetBusy = false;
  private staffTipNotice: string | null = null;
  private staffTipTimer = 0;
  private staffAssistCooldownSec = 0;
  private lastAssistDisplaySec = 0;
  private propBounce = {
    cake: 0,
    phone: 0,
    petStall: 0,
    shelf: 0,
    window: 0,
    booth: 0,
    boothSeatIdx: -1,
  };
  private actorBounce: Record<string, number> = {};
  private sceneBubbles: SceneBubble[] = [];
  private bubbleIdCounter = 1;
  private lastPropTapAt = 0;
  private propTapCombo = 0;
  private idleCheerTimer = 7.5;
  private nearBurnWarned = false;

  // Spoken dialogue & urgent phone delivery state
  private activeDialogue: DialogueMessage | null = null;
  private dialogueTimer = 0;
  private dialogueIdCounter = 1;
  private queuedChefReply: { text: string; delaySec: number; mood: DialogueMessage['mood'] } | null = null;
  private incomingCall: IncomingPhoneOrder | null = null;
  private snoozedCall: IncomingPhoneOrder | null = null;
  private phoneSnoozeTimer = 0;
  private lastSnoozeDisplaySec = -1;
  private lastCallRingDisplaySec = -1;
  private phoneCallCooldownSec = CALL_INITIAL_DELAY_SEC;
  private lastCooldownDisplaySec = CALL_INITIAL_DELAY_SEC;
  private callGraceBufferSec = 0;
  private lastGraceDisplaySec = 0;
  private lastOrderWasPhoneDelivery = false;
  private phoneRingCount = 0;
  private phoneRingRepeatTimer = 0;
  private impatientWarnedHalf = false;
  private impatientWarnedLow = false;
  private burntWarned = false;

  // Prep & Mix
  private ingredients: DragItem[] = [];
  private ingredientsAdded: IngredientId[] = [];
  private whisk: DragItem = {
    kind: 'whisk',
    id: 'whisk',
    x: WHISK_HOME.x,
    y: WHISK_HOME.y,
    homeX: WHISK_HOME.x,
    homeY: WHISK_HOME.y,
    vx: 0,
    vy: 0,
    tilt: 0.25,
  };
  private smoothness = 0;
  private batterAngle = 0;
  private batterSpinVel = 0;
  private prevWhiskAngle: number | null = null;
  private whiskDockedInBowl = false;
  private whiskAutoMixSoundTimer = 0;
  private staffLoungeTasks: Partial<
    Record<
      StaffRoleId,
      {
        stage: 'cooldown' | 'prepping' | 'delivering';
        seatIndex: number | null;
        recipeId: RecipeId;
        pastryColor: string;
        progress: number;
        cooldownSec: number;
      }
    >
  > = {};
  private eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
  private pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };
  private customHint = '';
  private customHintTimer = 0;
  private prepGlutenFree = false;
  private prepDairyFree = false;
  private cleanPanVerified = false;
  private prepSafeFlour: SafeFlourId = 'almond';
  private prepDairyFreeBase: DairyFreeBaseId = 'oat_milk';
  private prepChocolateOption: ChocolateOptionId = 'pure_cocoa';

  // Pour
  private pourBowl: DragItem = {
    kind: 'bowl',
    id: 'bowl',
    x: 340,
    y: 380,
    homeX: 340,
    homeY: 380,
    vx: 0,
    vy: 0,
    tilt: 0,
  };
  private pourProgress = 0;
  private isPouringBatter = false;

  // Bake
  private ovenPan: DragItem = {
    kind: 'pan',
    id: 'pan',
    x: 215,
    y: 525,
    homeX: 215,
    homeY: 525,
    vx: 0,
    vy: 0,
    tilt: 0,
  };
  private panInOven = false;
  private ovenDoorClosed = false;
  private ovenDoorAnim = 0;
  private ovenTemp: 0 | 160 | 180 | 200 = 0;
  private lastBakeTemp: 0 | 160 | 180 | 200 = 180;
  private bakeProgress = 0;
  private bakeFinished = false;
  private bakeTimerSec = 0;
  private lastTickSecond = -1;
  private perfectChimePlayed = false;

  // Decorate
  private turntableAngle = 0;
  private turntableSpinning = false;
  private turntableSpeed = 0.45; // rad/s
  private activeTool: 'pipe' | 'topping' | 'write' = 'pipe';
  private selectedFrosting: FrostingId = 'strawberry';
  private selectedTopping: ToppingId | null = null;
  private pipeBrushSize: 'wide' | 'fine' = 'wide';
  private frostingDots: FrostingDot[] = [];
  private frostingStrokeSizes: number[] = [];
  private currentStrokeCount = 0;
  private lastPipeLocal: { lx: number; ly: number } | null = null;
  private placedToppings: PlacedTopping[] = [];
  private inscription: CakeInscription | null = null;
  private selectedInkId: InscriptionInkId = 'chocolate';
  private decorUndoStack: Array<'stroke' | 'topping' | 'inscription'> = [];
  private draggingTopping: { id: ToppingId; x: number; y: number } | null = null;

  // Serve
  private score: ScoreBreakdown | null = null;

  // Pointer & dragging
  private pointerX = VIRTUAL_W / 2;
  private pointerY = VIRTUAL_H / 2;
  private pointerDown = false;
  private activeDrag: DragItem | null = null;

  // Particles
  private particles: Particle[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    onSnapshot: SnapshotListener,
    onSaveChange: SaveListener
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D canvas context');
    this.ctx = context;
    this.save = initialSave;
    this.selectedStageLevel = Math.max(1, initialSave.highestStageUnlocked);
    this.onSnapshot = onSnapshot;
    this.onSaveChange = onSaveChange;
    sound.setMuted(initialSave.muted);
    sound.setMusicMuted(initialSave.musicMuted);
    sound.setTrack(initialSave.musicTrackId, false);
    sound.setAutoCycle(initialSave.musicAutoCycle);
    voice.setMuted(initialSave.voiceMuted);

    this.initWaitingCustomers();
    this.initPetCounterAndStaff();
    this.resetIngredients();
    this.bindEvents();
    this.handleResize();
    this.startLoop();
    this.emitSnapshot(true);
  }

  private destroyed = false;

  public destroy(): void {
    this.destroyed = true;
    sound.setOvenHum(0, true);
    this.clearCallTimers(0);
    voice.stop();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  public updateSave(nextSave: SaveData): void {
    this.save = nextSave;
    sound.setMuted(nextSave.muted);
    sound.setMusicMuted(nextSave.musicMuted);
    sound.setTrack(nextSave.musicTrackId, false);
    sound.setAutoCycle(nextSave.musicAutoCycle);
    voice.setMuted(nextSave.voiceMuted);
    this.syncKitchenActors();
    this.forceEmit = true;
  }

  private getStaffLevel(role: StaffRoleId): number {
    const s = this.save.staff?.[role];
    return s && s.hired && s.active ? s.level : 0;
  }

  private getActiveStaffRoles(): StaffRoleId[] {
    return STAFF_ROLE_ORDER.filter((role) => this.getStaffLevel(role) > 0);
  }

  private withUpdatedDailyReport(
    baseSave: SaveData,
    updater: (prev: DailyProgressReport) => Partial<DailyProgressReport>
  ): SaveData {
    const current = ensureCurrentDailyReport(baseSave.dailyReport);
    return {
      ...baseSave,
      dailyReport: {
        ...current,
        ...updater(current),
      },
    };
  }

  private getOvenSweetHalfWidth(): number {
    const assistantLv = this.getStaffLevel('assistant_baker');
    return 0.12 + assistantLv * 0.025;
  }

  private rollShiftEvent(stageLevel: number, isEndless: boolean): ShiftEventId {
    if (!isEndless && stageLevel < 2 && this.ordersStartedCount < 2) return 'none';
    const roll = Math.random();
    if (roll < 0.22) return 'rush_hour';
    if (roll < 0.4) return 'warm_lamp';
    return 'none';
  }

  private getActiveCustomerNames(): Set<string> {
    const names = new Set<string>();
    for (const w of this.waitingCustomers) {
      if (w.customer?.name) names.add(w.customer.name);
    }
    if (this.order?.customer?.name) names.add(this.order.customer.name);
    if (this.incomingCall?.customer?.name) names.add(this.incomingCall.customer.name);
    if (this.snoozedCall?.customer?.name) names.add(this.snoozedCall.customer.name);
    for (const rev of (this.save.customerReviews ?? []).slice(0, 6)) {
      if (rev.customerName) names.add(rev.customerName);
    }
    return names;
  }

  private getActivePetNames(): Set<string> {
    const names = new Set<string>();
    for (const p of this.petOrders) {
      if (p.petName) names.add(p.petName);
    }
    return names;
  }

  private initPetCounterAndStaff(): void {
    // Seed 1 adorable waiting pet customer right away so the Pet Treats Counter feels alive
    this.petOrders = [
      generatePetOrder(this.save.unlockedPetRecipes ?? [], this.getActivePetNames()),
    ];
    this.petSpawnTimer = 11;
    this.syncKitchenActors();
  }

  private syncKitchenActors(): void {
    const existingMap = new Map(this.kitchenActors.map((a) => [a.id, a]));
    const nextActors: KitchenActorState[] = [];
    const seenIds = new Set<string>();

    const headChef = existingMap.get('head_chef') ?? {
      id: 'head_chef',
      name: 'Fafa',
      roleLabel: 'Head Chef',
      x: 760,
      y: 446,
      targetX: 760,
      targetY: 446,
      facing: 1 as const,
      walking: false,
      carryingPetTreat: false,
      station: 'bakery' as const,
      shirtColor: '#FFFFFF',
      apronColor: '#D94668',
      hatColor: '#FFFFFF',
    };
    seenIds.add(headChef.id);
    nextActors.push(headChef);

    const homeCoords: Record<
      StaffRoleId,
      { x: number; y: number; station: KitchenActorState['station'] }
    > = {
      pet_attendant: { x: 220, y: 448, station: 'pet_counter' },
      salesman: { x: 468, y: 448, station: 'front_counter' },
      shift_manager: { x: 610, y: 448, station: 'bakery' },
      assistant_baker: { x: 948, y: 446, station: 'oven' },
    };

    for (const role of STAFF_ROLE_ORDER) {
      if (seenIds.has(role)) continue;
      const state = this.save.staff?.[role];
      if (!state || !state.hired || !state.active) continue;
      const def = STAFF_ROSTER[role];
      const home = homeCoords[role];
      const prev = existingMap.get(role);
      seenIds.add(role);
      nextActors.push(
        prev ?? {
          id: role,
          name: def.name,
          roleLabel: def.roleTitle.split(' ')[0],
          x: home.x,
          y: home.y,
          targetX: home.x,
          targetY: home.y,
          facing: 1,
          walking: false,
          carryingPetTreat: false,
          station: home.station,
          shirtColor: def.shirtColor,
          apronColor: def.apronColor,
          hatColor: def.hatColor,
        }
      );
    }

    this.kitchenActors = nextActors;
  }

  public completeIngredientGrab(caught: number, wrong: number): void {
    if (!this.grabMiniGamePending) return;
    this.grabMiniGamePending = false;
    const netGood = Math.max(0, caught - wrong);
    const smoothnessHeadStart = Math.min(26, netGood * 4);
    this.grabBonusCoins = Math.max(0, caught * 4 - wrong * 2);
    this.smoothness = Math.min(30, this.smoothness + smoothnessHeadStart);
    if (smoothnessHeadStart > 0) {
      sound.playOvenPerfectChime();
      this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 16, 14, '#FCD34D');
      this.showTempHint(
        `Fresh Pantry Grab! +${smoothnessHeadStart}% batter boost & +${this.grabBonusCoins} bonus coins!`
      );
    } else if (wrong > 0) {
      this.showTempHint('Oops, a couple silly items slipped in — no worries, mix away!');
    }
    this.emitSnapshot(true);
  }

  public recoverFromOops(): void {
    if (!this.activeOops) return;
    const kind = this.activeOops.id;
    this.activeOops = null;
    this.oopsRecoveryCoins += 8;
    sound.playRecoverChime();
    this.spawnSparkleBurst(
      kind === 'whisk_splash' ? BOWL_CENTER.x : TURNTABLE_CENTER.x,
      kind === 'whisk_splash' ? BOWL_CENTER.y - 12 : TURNTABLE_CENTER.y,
      16,
      '#34D399'
    );
    const updated: SaveData = {
      ...this.save,
      oopsRecoveredCount: (this.save.oopsRecoveredCount ?? 0) + 1,
    };
    this.save = updated;
    this.onSaveChange(updated);
    this.showTempHint(
      kind === 'whisk_splash'
        ? 'Sparkling clean! Quick Recovery +8 bonus coins!'
        : 'Smoothed into a pro swirl! Quick Recovery +8 bonus coins!'
    );
    this.emitSnapshot(true);
  }

  private getActivePetOrders(): PetOrder[] {
    return this.petOrders.filter((p) => p.patienceSec > 0 && p.prepProgress < 100);
  }

  public prepPetOrder(orderId: string): void {
    if (this.isPaused) return;
    sound.unlock();
    const order = this.petOrders.find((p) => p.id === orderId);
    if (!order || order.prepProgress >= 100 || order.patienceSec <= 0) return;
    const recipe = PET_RECIPES[order.recipeId];
    if (!recipe) return;
    const petBarLv = this.save.upgrades.petCounterLevel ?? 1;
    const petSpeedMult =
      petBarLv >= 4 ? 1.9 : petBarLv === 3 ? 1.55 : petBarLv === 2 ? 1.25 : 1.0;
    const stepPct = Math.ceil((100 / Math.max(1, recipe.prepTapsNeeded)) * petSpeedMult);
    order.prepProgress = Math.min(100, order.prepProgress + stepPct);

    // Route Head Chef smoothly over to the left-side Pet Treats Counter (clean spacing from Maya · Pets)
    const headChef = this.kitchenActors.find((a) => a.id === 'head_chef');
    if (headChef) {
      headChef.targetX = 342;
      headChef.targetY = 448;
      headChef.station = 'pet_counter';
      headChef.carryingPetTreat = true;
    }

    if (order.prepProgress >= 100) {
      this.completePetOrder(orderId, 'chef');
    } else {
      sound.playCatchGood();
      this.spawnSparkleBurst(220, 425, 6, recipe.colorAccent);
      this.emitSnapshot(true);
    }
  }

  private completePetOrder(orderId: string, servedBy: 'chef' | 'pet_attendant'): void {
    const idx = this.petOrders.findIndex((p) => p.id === orderId);
    if (idx === -1) return;
    const [served] = this.petOrders.splice(idx, 1);
    const petAttLv = this.getStaffLevel('pet_attendant');
    const managerLv = this.getStaffLevel('shift_manager');
    const petBarLv = this.save.upgrades.petCounterLevel ?? 1;
    const petTipMult =
      1 + (petAttLv === 1 ? 0.1 : petAttLv === 2 ? 0.25 : petAttLv === 3 ? 0.45 : petAttLv >= 4 ? 0.7 : 0);
    const petBarTipMult =
      petBarLv >= 4 ? 1.65 : petBarLv === 3 ? 1.38 : petBarLv === 2 ? 1.18 : 1.0;
    const mgrMult = 1 + managerLv * 0.15;
    const timeRatio = served.patienceSec / Math.max(1, served.maxPatienceSec);
    const speedBonus = timeRatio >= 0.4 ? 6 : 0;
    const totalCoins = Math.round(
      (served.rewardCoins + speedBonus) * petTipMult * petBarTipMult * mgrMult
    );
    const extraAffection =
      (petBarLv >= 4 ? 2 : petBarLv >= 3 ? 1 : 0) + (petAttLv >= 4 ? 1 : 0);
    const totalAffection = served.affectionBonus + extraAffection;

    const updated = this.withUpdatedDailyReport(
      {
        ...this.save,
        coins: this.save.coins + totalCoins,
        totalCoinsEarned: (this.save.totalCoinsEarned ?? this.save.coins) + totalCoins,
        petOrdersServed: (this.save.petOrdersServed ?? 0) + 1,
        petAffectionPoints: (this.save.petAffectionPoints ?? 0) + totalAffection,
      },
      (r) => ({
        petOrdersServed: r.petOrdersServed + 1,
        coinsEarned: r.coinsEarned + totalCoins,
      })
    );
    this.save = updated;
    this.onSaveChange(updated);

    sound.playOvenPerfectChime();
    triggerHaptic('success');
    this.spawnSparkleBurst(220, 405, 16, '#86EFAC');
    this.spawnSceneBubble(220, 316, `Happy paws! +${totalCoins}c ♥`, 'pet', 2.6);
    this.particles.push({
      x: 220,
      y: 392,
      vx: 0,
      vy: -55,
      size: 13,
      color: '#F43F5E',
      alpha: 1,
      life: 0,
      maxLife: 1.1,
      gravity: -12,
      shape: 'heart',
      rot: 0,
      vrot: 0,
    });

    const serverName = servedBy === 'pet_attendant' ? 'Maya (Pet Clerk)' : 'Chef Fafa';
    this.staffTipNotice = `${serverName} served ${served.petName}! +${totalCoins}c & +${served.affectionBonus} ♥`;
    this.staffTipTimer = 3.2;

    // Return Head Chef to bakery station after serving
    const headChef = this.kitchenActors.find((a) => a.id === 'head_chef');
    if (headChef && servedBy === 'chef') {
      headChef.carryingPetTreat = false;
      headChef.targetX = this.phase === 'BAKE' ? 790 : 760;
      headChef.station = this.phase === 'BAKE' ? 'oven' : 'bakery';
    }

    this.emitSnapshot(true);
  }

  public setSelectedRecipe(recipeId: RecipeId): void {
    if (!this.save.unlockedRecipes.includes(recipeId)) return;
    this.selectedRecipeId = recipeId;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setSelectedStageLevel(stageLevel: number): void {
    const clamped = Math.max(1, Math.min(this.save.highestStageUnlocked, Math.floor(stageLevel)));
    this.selectedStageLevel = clamped;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public startNewOrder(useSelectedRecipe = false, overrideStageLevel?: number): void {
    sound.unlock();
    sound.playClick();
    this.gameMode = 'career';

    // Rotate café theme background turn-by-turn automatically when Auto-Change is enabled!
    if (this.ordersStartedCount > 0 && this.save.autoChangeTheme) {
      const curIdx = THEME_ORDER.indexOf(this.save.themeId);
      const nextTheme = THEME_ORDER[(curIdx + 1) % THEME_ORDER.length];
      this.save = { ...this.save, themeId: nextTheme };
      this.onSaveChange(this.save);
    }
    this.ordersStartedCount++;

    const targetStage = overrideStageLevel
      ? Math.max(1, Math.min(this.save.highestStageUnlocked, Math.floor(overrideStageLevel)))
      : Math.max(1, Math.min(this.save.highestStageUnlocked, this.selectedStageLevel));
    this.selectedStageLevel = targetStage;

    // Auto-sync venue map to the selected stage's venue if unlocked
    const stageVenue = getVenueForLevel(targetStage);
    if (stageVenue !== this.save.venueId && isVenueUnlocked(stageVenue, this.save.highestStageUnlocked)) {
      this.save = { ...this.save, venueId: stageVenue };
      this.onSaveChange(this.save);
    }

    // Strictly line-wise FIFO: Customer #1 steps up to the counter; everyone behind moves up 1 seat!
    const nextUp = this.popNextWaitingCustomer();

    this.isPaused = false;
    this.lastOrderWasPhoneDelivery = false;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC);
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;

    const preferred = useSelectedRecipe ? this.selectedRecipeId : null;
    this.shiftEvent = this.rollShiftEvent(targetStage, false);
    const savedDietaryPrefs = this.save.dietaryPrefs ?? { glutenFree: false, dairyFree: false };
    const requestedFromMenu =
      useSelectedRecipe && savedDietaryPrefs.glutenFree
        ? savedDietaryPrefs.dairyFree
          ? ('gf_df' as const)
          : ('gluten_free' as const)
        : undefined;
    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      preferred,
      this.save.upgrades.ovenLevel,
      targetStage,
      nextUp?.customer,
      this.save.upgrades.patienceLevel ?? 1,
      {
        forceMysteryVip: Boolean(nextUp?.isVip),
        excludeNames: this.getActiveCustomerNames(),
        dietaryOverride: requestedFromMenu,
        preferDairyFree: savedDietaryPrefs.dairyFree,
      }
    );
    this.order.shiftEvent = this.shiftEvent;
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.grabMiniGamePending = false;
    this.grabBonusCoins = 0;
    this.goldenCrustEarned = false;
    this.ovenPullFeedback = 'none';
    this.activeOops = null;
    this.oopsTriggeredThisOrder = false;
    this.oopsRecoveryCoins = 0;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    if (this.order.isMysteryVip) {
      sound.playVipFanfare();
      this.spawnSparkleBurst(325, 290, 22, '#FCD34D');
    }
    this.speakCustomerOrder(this.order);
    this.emitSnapshot(true);
  }

  public startEndlessRush(): void {
    sound.unlock();
    sound.playFeverActivate();
    this.gameMode = 'endless';
    this.endlessHearts = 3;
    this.endlessScore = 0;
    this.endlessOrdersServed = 0;
    this.comboStreak = 0;
    this.nextEndlessOrder();
  }

  public nextEndlessOrder(): void {
    if (this.endlessHearts <= 0) {
      this.startEndlessRush();
      return;
    }
    this.gameMode = 'endless';
    const nextUp = this.popNextWaitingCustomer();
    this.isPaused = false;
    this.lastOrderWasPhoneDelivery = false;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC);
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;

    const orderNum = this.endlessOrdersServed + 1;
    this.shiftEvent = this.rollShiftEvent(orderNum + 1, true);
    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      null,
      this.save.upgrades.ovenLevel,
      Math.min(45, this.save.highestStageUnlocked),
      nextUp?.customer,
      this.save.upgrades.patienceLevel ?? 1,
      {
        isEndless: true,
        endlessOrderNum: orderNum,
        excludeNames: this.getActiveCustomerNames(),
      }
    );
    this.order.shiftEvent = this.shiftEvent;
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.grabMiniGamePending = false;
    this.grabBonusCoins = 0;
    this.goldenCrustEarned = false;
    this.ovenPullFeedback = 'none';
    this.activeOops = null;
    this.oopsTriggeredThisOrder = false;
    this.oopsRecoveryCoins = 0;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    if (this.order.isMysteryVip) {
      sound.playVipFanfare();
      this.spawnSparkleBurst(325, 290, 22, '#FCD34D');
    }
    this.speakCustomerOrder(this.order);
    this.emitSnapshot(true);
  }

  public usePatienceBoost(): void {
    const boosts = this.save.boosts;
    if (!boosts || boosts.patienceBoosts <= 0 || this.rushTimeLeftSec === null) return;
    this.rushTimeLeftSec += 20;
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, patienceBoosts: boosts.patienceBoosts - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    sound.playOvenPerfectChime();
    this.showTempHint('+20s Patience Boost activated! Take a calm breath, Chef.');
    this.emitSnapshot(true);
  }

  public useFreeFrostingBoost(): void {
    const boosts = this.save.boosts;
    if (this.phase !== 'DECORATE' || !boosts || boosts.freeFrostingCoats <= 0) return;
    if (this.order) {
      this.selectedFrosting = this.order.frostingId;
    }
    this.applyBaseFrosting();
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, freeFrostingCoats: boosts.freeFrostingCoats - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    this.showTempHint('Free Royal Frosting Coat applied cleanly!');
    this.emitSnapshot(true);
  }

  public useFreeSprinklesBoost(): void {
    const boosts = this.save.boosts;
    if (this.phase !== 'DECORATE' || !boosts || boosts.freeSprinkles <= 0) return;
    const recipe = this.getCurrentRecipe();
    const zones = getPastryDecorZones(recipe);
    if (zones.length > 1) {
      for (let i = 0; i < Math.min(4, zones.length); i++) {
        const z = zones[i];
        this.placeToppingAtScreenPoint('sprinkles', TURNTABLE_CENTER.x + z.lx, TURNTABLE_CENTER.y + z.ly);
      }
    } else {
      const count = 3;
      const z = zones[0];
      const ringR = Math.min(TURNTABLE_CENTER.cakeRadius * 0.46, z.rx * 0.56);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.4;
        this.placeToppingAtScreenPoint(
          'sprinkles',
          TURNTABLE_CENTER.x + Math.cos(a) * ringR,
          TURNTABLE_CENTER.y + Math.sin(a) * ringR
        );
      }
    }
    sound.playSprinkleBurst();
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, freeSprinkles: boosts.freeSprinkles - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    this.showTempHint(`Free Rainbow Sprinkles showered onto the ${getPastryShortNoun(recipe).toLowerCase()}!`);
    this.emitSnapshot(true);
  }

  private clearCallTimers(minCooldownSec?: number): void {
    sound.stopPhoneRing();
    this.incomingCall = null;
    this.snoozedCall = null;
    this.phoneSnoozeTimer = 0;
    this.lastSnoozeDisplaySec = -1;
    this.phoneRingCount = 0;
    this.phoneRingRepeatTimer = 0;
    this.lastCallRingDisplaySec = -1;
    if (minCooldownSec !== undefined) {
      this.phoneCallCooldownSec =
        minCooldownSec <= 0 ? 0 : Math.max(this.phoneCallCooldownSec, minCooldownSec);
      this.lastCooldownDisplaySec = Math.ceil(this.phoneCallCooldownSec);
    }
  }

  private getLoungePatienceRate(): number {
    if (this.callGraceBufferSec > 0) return 0;
    if (this.incomingCall !== null) return CALL_RINGING_PATIENCE_MULT;
    if (this.order?.isPhoneDelivery && this.phase !== 'HUB' && this.phase !== 'SERVE') {
      return CALL_ACTIVE_ORDER_PATIENCE_MULT;
    }
    return 1;
  }

  public triggerIncomingPhoneCall(force = false): void {
    // Hard cap: max 1 concurrent incoming call at any time (even on manual trigger)
    if (this.incomingCall || this.phase !== 'HUB' || this.isPaused) return;
    if (this.snoozedCall) {
      if (force) {
        this.resumeSnoozedPhoneCall();
      }
      return;
    }
    if (!force && this.phoneCallCooldownSec > 0) return;

    sound.unlock();
    const targetStage = Math.max(1, Math.min(this.save.highestStageUnlocked, this.selectedStageLevel));
    const pool = this.save.unlockedRecipes;
    const recipeId = pool[Math.floor(Math.random() * pool.length)] ?? 'vanilla_cupcake';
    const recipe = RECIPES[recipeId];
    const frostingId = FROSTING_ORDER[Math.floor(Math.random() * FROSTING_ORDER.length)] ?? recipe.defaultFrosting;
    const customerTemplate = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const customer = assignUniqueCustomerIdentity(customerTemplate, {
      isVip: false,
      excludeNames: this.getActiveCustomerNames(),
    });
    const levelDef = getLevelDef(targetStage);
    const rewardCoins = Math.round(recipe.baseCoins * levelDef.coinMultiplier * 1.15);
    const bonusCoins = Math.max(25, Math.round(rewardCoins * 0.45));

    const shuffledToppings = [...TOPPING_ORDER].sort(() => Math.random() - 0.5);
    const toppings: RequiredTopping[] = shuffledToppings
      .slice(0, Math.min(2, Math.max(1, levelDef.toppingTypes)))
      .map((tid) => ({
        id: tid,
        count: Math.min(3, Math.max(2, levelDef.minToppingCount)),
      }));

    const hasReferencePhoto = Math.random() < 0.72;
    const requestedInscription =
      Math.random() < 0.65
        ? PRESET_INSCRIPTIONS[Math.floor(Math.random() * PRESET_INSCRIPTIONS.length)]
        : undefined;

    const isRepeatCaller = this.save.ordersServed >= 1 && Math.random() < 0.42;
    const urgentNotes = hasReferencePhoto
      ? isRepeatCaller
        ? [
            `Loved your last bake! Sent a photo to your number — could we repeat this treat today?`,
            `Calling back for another Fafa Bakery favorite! Sent a picture for our family gathering!`,
          ]
        : [
            `Just sent a photo to your bakery number! Can you make it look just like this picture?`,
            `Hi Fafa Bakery! Check the picture I sent — need this fresh for our celebration!`,
            `Sent you a reference photo on your number! Please rush it straight to our party!`,
          ]
      : isRepeatCaller
      ? [
          `We couldn't stop talking about your last cake! Can we repeat an express order right now?`,
          `Calling back for more! Please rush another fresh Fafa special straight to our door!`,
        ]
      : [
          'Surprise party starts in 20 minutes — please bake and send express!',
          'VIP family dinner arriving now! Need this dessert delivered super fast!',
          'Anniversary surprise! Please rush this fresh order straight to our door!',
        ];

    const callRecipeDef = RECIPES[recipeId];
    let callDietary: DietaryRequirement = 'standard';
    if (callRecipeDef.isGlutenFreeSpecialty) {
      callDietary = Math.random() < 0.55 ? 'gf_df' : 'gluten_free';
    } else if (Math.random() < 0.28) {
      callDietary = Math.random() < 0.5 ? 'gf_df' : 'gluten_free';
    }

    const ringMaxSec = CALL_RING_DURATION_SEC;
    this.snoozedCall = null;
    this.phoneSnoozeTimer = 0;
    this.lastSnoozeDisplaySec = -1;
    this.incomingCall = {
      id: `call-${Date.now()}`,
      customer,
      recipeId,
      frostingId,
      toppings,
      rewardCoins,
      bonusCoins,
      urgentNote: urgentNotes[Math.floor(Math.random() * urgentNotes.length)],
      stageLevel: targetStage,
      hasReferencePhoto,
      requestedInscription,
      ringTimeLeftSec: ringMaxSec,
      ringMaxSec,
      attemptNumber: 1,
      snoozeCount: 0,
      dietaryRequirement: callDietary,
    };
    this.phoneRingCount = 1;
    this.phoneRingRepeatTimer = 4.6;
    this.lastCallRingDisplaySec = ringMaxSec;
    sound.playPhoneRing();
    triggerHaptic('ring');
    this.spawnSceneBubble(656, 488, 'Express Call ringing!', 'urgent', 2.4);
    this.emitSnapshot(true);
  }

  public snoozePhoneCall(): void {
    if (!this.incomingCall || this.phase !== 'HUB') return;
    const call = this.incomingCall;
    const nextSnoozeCount = (call.snoozeCount ?? 0) + 1;
    sound.stopPhoneRing();
    sound.unlock();
    sound.playClick();
    triggerHaptic('light');

    this.callGraceBufferSec = Math.max(this.callGraceBufferSec, CALL_GRACE_BUFFER_SEC);
    this.lastGraceDisplaySec = Math.ceil(this.callGraceBufferSec);

    if (nextSnoozeCount > CALL_MAX_SNOOZES) {
      this.clearCallTimers(CALL_COOLDOWN_AFTER_DECLINE_SEC);
      this.staffTipNotice = `${call.customer.name} will call back later — lounge & pets paused 8s!`;
      this.staffTipTimer = 3.2;
      this.spawnSceneBubble(656, 488, 'Call deferred', 'warm', 2.0);
      this.emitSnapshot(true);
      return;
    }

    this.incomingCall = null;
    this.phoneRingCount = 0;
    this.phoneRingRepeatTimer = 0;
    this.lastCallRingDisplaySec = -1;
    this.snoozedCall = {
      ...call,
      snoozeCount: nextSnoozeCount,
      ringTimeLeftSec: CALL_RING_DURATION_SEC,
      ringMaxSec: CALL_RING_DURATION_SEC,
    };
    this.phoneSnoozeTimer = CALL_SNOOZE_HOLD_SEC;
    this.lastSnoozeDisplaySec = CALL_SNOOZE_HOLD_SEC;
    this.staffTipNotice = `Put ${call.customer.name} on Hold for ${CALL_SNOOZE_HOLD_SEC}s · Lounge & Pets paused ${CALL_GRACE_BUFFER_SEC}s.`;
    this.staffTipTimer = 3.2;
    this.spawnSceneBubble(656, 488, `On hold · ${CALL_SNOOZE_HOLD_SEC}s`, 'warm', 2.2);
    this.emitSnapshot(true);
  }

  public resumeSnoozedPhoneCall(): void {
    if (!this.snoozedCall || this.incomingCall || this.phase !== 'HUB' || this.isPaused) return;
    const held = this.snoozedCall;
    this.snoozedCall = null;
    this.phoneSnoozeTimer = 0;
    this.lastSnoozeDisplaySec = -1;
    this.incomingCall = {
      ...held,
      id: `call-${Date.now()}`,
      attemptNumber: (held.attemptNumber ?? 1) + 1,
      ringTimeLeftSec: CALL_RING_DURATION_SEC,
      ringMaxSec: CALL_RING_DURATION_SEC,
    };
    this.phoneRingCount = 1;
    this.phoneRingRepeatTimer = 4.6;
    this.lastCallRingDisplaySec = CALL_RING_DURATION_SEC;
    sound.unlock();
    sound.playPhoneRing();
    triggerHaptic('ring');
    this.spawnSceneBubble(656, 488, `${held.customer.name} back on line!`, 'urgent', 2.2);
    this.emitSnapshot(true);
  }

  public cancelSnoozedPhoneCall(): void {
    if (!this.snoozedCall) return;
    const held = this.snoozedCall;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_DECLINE_SEC);
    sound.playClick();
    triggerHaptic('light');
    this.staffTipNotice = `Dismissed held call from ${held.customer.name}.`;
    this.staffTipTimer = 2.6;
    this.emitSnapshot(true);
  }

  public answerPhoneCall(): void {
    if (!this.incomingCall || this.phase !== 'HUB') return;
    const call = this.incomingCall;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_ANSWER_SEC);
    this.lastOrderWasPhoneDelivery = true;
    this.callGraceBufferSec = Math.max(this.callGraceBufferSec, CALL_GRACE_BUFFER_SEC);
    this.lastGraceDisplaySec = Math.ceil(this.callGraceBufferSec);
    triggerHaptic('medium');
    sound.unlock();
    voice.unlock();
    sound.playClick();

    this.save = this.withUpdatedDailyReport(this.save, (r) => ({
      callsAnswered: r.callsAnswered + 1,
    }));
    this.onSaveChange(this.save);

    this.gameMode = 'career';
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;
    this.grabMiniGamePending = false;
    this.grabBonusCoins = 0;
    this.goldenCrustEarned = false;
    this.ovenPullFeedback = 'none';
    this.activeOops = null;
    this.oopsTriggeredThisOrder = false;
    this.oopsRecoveryCoins = 0;
    this.selectedStageLevel = call.stageLevel;

    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      call.recipeId,
      this.save.upgrades.ovenLevel,
      call.stageLevel,
      call.customer,
      this.save.upgrades.patienceLevel ?? 1,
      {
        isPhoneDelivery: true,
        frostingOverride: call.frostingId,
        toppingsOverride: call.toppings,
        hasReferencePhotoOverride: call.hasReferencePhoto,
        requestedInscriptionOverride: call.requestedInscription,
        excludeNames: this.getActiveCustomerNames(),
        dietaryOverride: call.dietaryRequirement,
      }
    );
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    // Instant Chef Fafa greeting ("Hello, Fafa Bakery here!") followed seamlessly by customer!
    this.speakPhoneCallConversation(this.order);
    this.emitSnapshot(true);
  }

  public replyBusyToPhoneCall(preset: 'call_back_soon' | 'please_call_later'): void {
    if (!this.incomingCall) return;
    const call = this.incomingCall;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_BUSY_REPLY_SEC);
    this.callGraceBufferSec = Math.max(this.callGraceBufferSec, CALL_GRACE_BUFFER_SEC);
    this.lastGraceDisplaySec = Math.ceil(this.callGraceBufferSec);
    sound.unlock();
    voice.unlock();
    sound.playClick();

    this.save = this.withUpdatedDailyReport(this.save, (r) => ({
      callsRepliedBusy: r.callsRepliedBusy + 1,
    }));
    this.onSaveChange(this.save);

    const chefMsg =
      preset === 'call_back_soon'
        ? `Hi ${call.customer.name}! Fafa Bakery is busy right now — we'll call you back very soon!`
        : `Hi ${call.customer.name}, we're handling a big rush right now! Please call us back in a few minutes!`;

    this.sayDialogue('Chef Fafa (Message Sent)', 'chef', chefMsg, 'happy', 4.6);
    this.spawnSceneBubble(690, 294, 'Polite message sent!', 'happy', 2.4);
    triggerHaptic('light');
    this.staffTipNotice =
      preset === 'call_back_soon'
        ? `Quick reply sent to ${call.customer.name}: "Busy now, we'll call back soon!"`
        : `Quick reply sent to ${call.customer.name}: "Please call back in a few minutes!"`;
    this.staffTipTimer = 3.8;
    this.emitSnapshot(true);
  }

  public declinePhoneCall(): void {
    if (!this.incomingCall) return;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_DECLINE_SEC);
    this.callGraceBufferSec = Math.max(this.callGraceBufferSec, CALL_GRACE_BUFFER_SEC);
    this.lastGraceDisplaySec = Math.ceil(this.callGraceBufferSec);
    triggerHaptic('light');
    this.spawnSceneBubble(656, 488, 'Call declined', 'warm', 2.0);
    sound.playClick();
    this.emitSnapshot(true);
  }

  public talkToStaffMember(roleId: StaffRoleId): void {
    const def = STAFF_ROSTER[roleId];
    if (!def) return;
    sound.unlock();
    voice.unlock();
    sound.playClick();

    const { chefLine, staffLine } = getStaffChatDialogue(roleId, this.save);
    voice.speakChefThenStaff(
      chefLine,
      def.gender,
      staffLine,
      def.voicePitchOffset,
      () => {
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: 'Chef Fafa',
          role: 'chef',
          text: chefLine,
          mood: 'happy',
        };
        this.dialogueTimer = 4.2;
        this.emitSnapshot(true);
      },
      () => {
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: `${def.name} · ${def.roleTitle}`,
          role: 'staff',
          text: staffLine,
          mood: 'happy',
        };
        this.dialogueTimer = 6.5;
        this.emitSnapshot(true);
      }
    );
  }

  public requestDailyStaffBriefing(): void {
    sound.unlock();
    voice.unlock();
    sound.playClick();

    const { chefLine, spokesperson, teamLine } = getDailyTeamBriefing(this.save);
    voice.speakChefThenStaff(
      chefLine,
      spokesperson.gender,
      teamLine,
      spokesperson.voicePitchOffset,
      () => {
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: 'Chef Fafa',
          role: 'chef',
          text: chefLine,
          mood: 'happy',
        };
        this.dialogueTimer = 4.0;
        this.emitSnapshot(true);
      },
      () => {
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: `${spokesperson.name} (Daily Report)`,
          role: 'staff',
          text: teamLine,
          mood: 'happy',
        };
        this.dialogueTimer = 7.2;
        this.emitSnapshot(true);
      }
    );
  }

  public requestStaffHelp(): void {
    if (this.isPaused || this.grabMiniGamePending) return;
    const activeRoles = this.getActiveStaffRoles();
    if (activeRoles.length === 0) {
      this.showTempHint('Hire & activate any staff member in Team to get live station help!');
      sound.playClick();
      return;
    }
    if (this.staffAssistCooldownSec > 0) {
      this.showTempHint(`Team is resetting tools — ready in ${Math.ceil(this.staffAssistCooldownSec)}s!`);
      sound.playClick();
      return;
    }

    // Pick best matching active staff member for the current phase (all hired staff are cross-trained!)
    const preferenceByPhase: Record<string, StaffRoleId[]> = {
      PREP_MIX: ['assistant_baker', 'shift_manager', 'salesman', 'pet_attendant'],
      POUR: ['assistant_baker', 'shift_manager', 'pet_attendant', 'salesman'],
      BAKE: ['assistant_baker', 'shift_manager', 'salesman', 'pet_attendant'],
      DECORATE: ['shift_manager', 'assistant_baker', 'salesman', 'pet_attendant'],
    };
    const prefs = preferenceByPhase[this.phase] ?? STAFF_ROLE_ORDER;
    const helperRole = prefs.find((r) => activeRoles.includes(r)) ?? activeRoles[0];
    const helperDef = STAFF_ROSTER[helperRole];
    const helperActor = this.kitchenActors.find((a) => a.id === helperRole);

    let helpSummary = '';

    if (this.phase === 'PREP_MIX') {
      const recipe = this.getCurrentRecipe();
      const missing = recipe.ingredients.filter((id) => !this.ingredientsAdded.includes(id));
      if (helperActor) {
        helperActor.targetX = 645;
        helperActor.station = 'bakery';
      }
      if (missing.length > 0) {
        const nextId = missing[0];
        this.tryAddIngredient(nextId, BOWL_CENTER.x, BOWL_CENTER.y - 36);
        helpSummary = `${helperDef.name} added ${INGREDIENTS[nextId].name} to the bowl!`;
      } else if (this.smoothness < 100) {
        this.smoothness = Math.min(100, this.smoothness + 48);
        this.batterSpinVel = 11;
        sound.playWhisk(1.1);
        this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y, 14, '#FDE68A');
        helpSummary = `${helperDef.name} whisked the batter silky smooth (${Math.round(this.smoothness)}%)!`;
      } else {
        helpSummary = `${helperDef.name}: Batter is ready — tap Next: Pour!`;
      }
    } else if (this.phase === 'POUR') {
      if (helperActor) {
        helperActor.targetX = 645;
        helperActor.station = 'bakery';
      }
      if (this.pourProgress < 100) {
        this.pourProgress = Math.min(100, this.pourProgress + 55);
        sound.playBatterPour();
        this.spawnSparkleBurst(POUR_MOLD_CENTER.x, POUR_MOLD_CENTER.y - 16, 12, '#FDE68A');
        helpSummary = `${helperDef.name} poured the batter neatly (${Math.round(this.pourProgress)}%)!`;
      } else {
        helpSummary = `${helperDef.name}: Mold is filled — ready for the oven!`;
      }
    } else if (this.phase === 'BAKE') {
      if (helperActor) {
        helperActor.targetX = 785;
        helperActor.station = 'oven';
      }
      const targetTemp = this.order?.targetTemp ?? this.getCurrentRecipe().targetTemp;
      if (!this.panInOven && !this.bakeFinished) {
        this.panInOven = true;
        this.ovenPan.x = OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2;
        this.ovenPan.y = OVEN_CHAMBER.y + OVEN_CHAMBER.h - 46;
        sound.playRackClink();
        helpSummary = `${helperDef.name} placed the pan neatly inside the oven!`;
      } else if (!this.ovenDoorClosed && !this.bakeFinished) {
        this.ovenDoorClosed = true;
        if (this.ovenTemp === 0) {
          this.ovenTemp = targetTemp;
          this.lastBakeTemp = targetTemp;
        }
        sound.playOvenDoor(true, true);
        sound.setOvenHum(this.ovenTemp, true);
        helpSummary = `${helperDef.name} latched the oven door at ${this.ovenTemp}°C!`;
      } else if (this.ovenTemp !== targetTemp && !this.bakeFinished) {
        this.setOvenTemperature(targetTemp);
        helpSummary = `${helperDef.name} calibrated the oven dial to ${targetTemp}°C!`;
      } else if (this.panInOven && this.ovenDoorClosed && !this.bakeFinished) {
        const perfectMin = this.order?.perfectMin ?? 0.55;
        const perfectMax = this.order?.perfectMax ?? 0.8;
        if (this.bakeProgress < perfectMin) {
          this.bakeProgress = Math.min(perfectMin + 0.08, this.bakeProgress + 0.28);
          this.ovenMeterPos = 0.5;
          sound.playOvenPerfectChime();
          helpSummary = `${helperDef.name} boosted oven airflow — almost Golden!`;
        } else if (this.bakeProgress <= perfectMax + 0.05) {
          this.ovenMeterPos = 0.5;
          this.pullCakeOutOfOven();
          helpSummary = `${helperDef.name} pulled it right on the Golden Crust mark!`;
        } else {
          this.pullCakeOutOfOven();
          helpSummary = `${helperDef.name} pulled the pan out before it burned!`;
        }
      } else {
        helpSummary = `${helperDef.name}: Baked and resting — tap Decorate!`;
      }
    } else if (this.phase === 'DECORATE' && this.order) {
      if (helperActor) {
        helperActor.targetX = 645;
        helperActor.station = 'bakery';
      }
      const { coveragePct } = this.computeFrostingCoverage();
      const placedCounts = this.getPlacedToppingsCounts();
      const neededTopping = this.order.toppings.find((req) => (placedCounts[req.id] ?? 0) < req.count);
      const needsInscription =
        Boolean(this.order.requestedInscription) &&
        (!this.inscription ||
          this.inscription.text.trim().toLowerCase() !==
            this.order.requestedInscription!.trim().toLowerCase());

      if (coveragePct < 65) {
        this.selectedFrosting = this.order.frostingId;
        this.applyBaseFrosting();
        helpSummary = `${helperDef.name} smoothed on the ${FROSTINGS[this.order.frostingId].name} coat!`;
      } else if (neededTopping) {
        const recipe = this.getCurrentRecipe();
        const zones = getPastryDecorZones(recipe);
        const deficit = Math.min(2, neededTopping.count - (placedCounts[neededTopping.id] ?? 0));
        for (let i = 0; i < deficit; i++) {
          const z = zones[(this.placedToppings.length + i) % zones.length];
          const angle = (this.placedToppings.length + i) * 2.1;
          const dist = Math.min(z.rx, z.ry) * (zones.length > 1 ? 0.26 : 0.44);
          const lx = z.lx + Math.cos(angle) * dist;
          const ly = z.ly + Math.sin(angle) * dist;
          const cos = Math.cos(this.isTrayDecorItem() ? 0 : this.turntableAngle);
          const sin = Math.sin(this.isTrayDecorItem() ? 0 : this.turntableAngle);
          const sx = TURNTABLE_CENTER.x + lx * cos - ly * sin;
          const sy = TURNTABLE_CENTER.y + lx * sin + ly * cos;
          this.placeToppingAtScreenPoint(neededTopping.id, sx, sy);
        }
        helpSummary = `${helperDef.name} arranged ${deficit} ${TOPPINGS[neededTopping.id].name} neatly!`;
      } else if (needsInscription && this.order.requestedInscription) {
        this.selectedInkId =
          this.selectedFrosting === 'chocolate' ? 'white_icing' : 'chocolate';
        this.setCakeInscription(this.order.requestedInscription);
        helpSummary = `${helperDef.name} piped "${this.order.requestedInscription}" cleanly!`;
      } else {
        this.spawnSparkleBurst(TURNTABLE_CENTER.x, TURNTABLE_CENTER.y, 16, '#FCD34D');
        sound.playOvenPerfectChime();
        helpSummary = `${helperDef.name}: Looks five-star ready — tap Serve!`;
      }
    } else {
      return;
    }

    const totalLevels = activeRoles.reduce((sum, r) => sum + this.getStaffLevel(r), 0);
    this.staffAssistCooldownSec = Math.max(3.5, 9 - totalLevels * 0.65);
    this.lastAssistDisplaySec = Math.ceil(this.staffAssistCooldownSec);
    this.staffTipNotice = helpSummary;
    this.staffTipTimer = 3.5;
    this.showTempHint(helpSummary);

    this.save = this.withUpdatedDailyReport(this.save, (r) => ({
      staffAssistsUsed: r.staffAssistsUsed + 1,
    }));
    this.onSaveChange(this.save);
    voice.speakStaff(helperDef.gender, `Got it, Chef! ${helpSummary.replace(helperDef.name + ' ', 'I ')}`, helperDef.voicePitchOffset);
    this.emitSnapshot(true);
  }

  public replayActiveDialogue(): void {
    if (!this.activeDialogue) return;
    sound.unlock();
    voice.unlock();
    if (this.activeDialogue.role === 'chef') {
      voice.speakChef(this.activeDialogue.text);
    } else if (this.activeDialogue.role === 'staff') {
      const matched = STAFF_ROLE_ORDER.find((r) =>
        this.activeDialogue?.speaker.startsWith(STAFF_ROSTER[r].name)
      );
      const def = matched ? STAFF_ROSTER[matched] : STAFF_ROSTER.salesman;
      voice.speakStaff(def.gender, this.activeDialogue.text, def.voicePitchOffset);
    } else if (this.order) {
      voice.speakCustomer(this.order.customer, this.activeDialogue.text, this.activeDialogue.mood === 'urgent');
    }
  }

  public setPaused(paused: boolean): void {
    const canPause =
      this.phase === 'PREP_MIX' ||
      this.phase === 'POUR' ||
      this.phase === 'BAKE' ||
      this.phase === 'DECORATE';
    if (!canPause && paused) return;
    this.isPaused = paused;
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    if (paused) {
      sound.setOvenHum(0, false);
      sound.stopPhoneRing();
      voice.stop();
    } else {
      this.lastTimestamp = performance.now();
      if (
        this.phase === 'BAKE' &&
        this.panInOven &&
        this.ovenDoorClosed &&
        this.ovenTemp > 0 &&
        !this.bakeFinished
      ) {
        sound.setOvenHum(this.ovenTemp, true);
      }
    }
    this.emitSnapshot(true);
  }

  public restartCurrentOrder(): void {
    const stage = this.order?.stageLevel ?? this.selectedStageLevel;
    sound.setOvenHum(0, true);
    sound.stopPhoneRing();
    voice.stop();
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.grabMiniGamePending = false;
    this.rushTimeLeftSec = null;
    this.chefAutoPetBusy = false;
    this.particles = [];
    this.activeDialogue = null;
    this.dialogueTimer = 0;
    this.queuedChefReply = null;
    this.activeOops = null;
    this.staffTipNotice = null;
    this.staffTipTimer = 0;
    this.clearCallTimers(CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC);
    if (this.gameMode === 'endless') {
      this.startEndlessRush();
    } else {
      this.startNewOrder(true, stage);
    }
  }

  public returnToHub(): void {
    sound.setOvenHum(0, true);
    voice.stop();
    sound.playClick();
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.gameMode = 'career';
    this.phase = 'HUB';
    const wasPhoneOrder = Boolean(this.order?.isPhoneDelivery || this.lastOrderWasPhoneDelivery);
    this.lastOrderWasPhoneDelivery = false;
    this.order = null;
    this.score = null;
    this.rushTimeLeftSec = null;
    this.grabMiniGamePending = false;
    this.chefAutoPetBusy = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.pointerDown = false;
    this.eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
    this.pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };
    this.particles = [];
    this.propBounce = {
      cake: 0,
      phone: 0,
      petStall: 0,
      shelf: 0,
      window: 0,
      booth: 0,
      boothSeatIdx: -1,
    };
    this.actorBounce = {};
    this.sceneBubbles = [];
    this.activeDialogue = null;
    this.dialogueTimer = 0;
    this.queuedChefReply = null;
    this.activeOops = null;
    this.staffTipNotice = null;
    this.staffTipTimer = 0;
    this.clearCallTimers(
      wasPhoneOrder ? CALL_COOLDOWN_AFTER_ANSWER_SEC : CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC
    );
    this.updateViewportCamera();
    this.emitSnapshot(true);
  }

  public acceptOrderAndStartPrep(): void {
    if (!this.order || this.phase !== 'ORDER') return;
    sound.playClick();
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.phase = 'PREP_MIX';
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.updateViewportCamera();
    this.resetIngredients();
    this.smoothness = 0;
    this.batterAngle = 0;
    this.batterSpinVel = 0;
    this.prevWhiskAngle = null;
    this.whiskDockedInBowl = false;
    this.whiskAutoMixSoundTimer = 0;
    this.eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
    this.pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };
    this.customHint = '';
    this.grabMiniGamePending = true;
    this.grabBonusCoins = 0;
    this.activeOops = null;
    this.oopsTriggeredThisOrder = false;
    this.oopsRecoveryCoins = 0;

    const headChef = this.kitchenActors.find((a) => a.id === 'head_chef');
    if (headChef) {
      headChef.targetX = 690;
      headChef.station = 'bakery';
      headChef.carryingPetTreat = false;
    }

    const recipe = RECIPES[this.order.recipeId];
    const savedPrefs = this.save.dietaryPrefs ?? {
      glutenFree: false,
      dairyFree: false,
      safeFlour: 'almond' as SafeFlourId,
      dairyFreeBase: 'oat_milk' as DairyFreeBaseId,
      chocolateOption: 'pure_cocoa' as ChocolateOptionId,
    };
    this.prepGlutenFree = Boolean(savedPrefs.glutenFree || recipe.isGlutenFreeSpecialty);
    this.prepDairyFree = Boolean(savedPrefs.dairyFree);
    this.prepSafeFlour = savedPrefs.safeFlour ?? 'almond';
    this.prepDairyFreeBase = savedPrefs.dairyFreeBase ?? 'oat_milk';
    this.prepChocolateOption = savedPrefs.chocolateOption ?? 'pure_cocoa';
    const gfKitLv = this.save.upgrades.gfKitLevel ?? 1;
    // Lv.3+ Gluten-Free Safe Kit auto-sanitizes the dedicated GF bowl & pan on GF/GF+DF prep
    this.cleanPanVerified = Boolean(this.prepGlutenFree && gfKitLv >= 3);
    const dietaryReq = this.order.dietaryRequirement ?? 'standard';
    const dietaryTag =
      dietaryReq !== 'standard' ? ` (${getDietaryRequirementLabel(dietaryReq)})` : '';
    const reply = this.order.isPhoneDelivery
      ? `Right away, ${this.order.customer.name}! Your express ${recipe.name}${dietaryTag} delivery is going straight into our kitchen!`
      : `Welcome, ${this.order.customer.name}! I'll bake your ${recipe.name}${dietaryTag} fresh and golden right away!`;
    this.sayDialogue('Head Chef', 'chef', reply, 'happy', 4.6);
    this.emitSnapshot(true);
  }

  public setPrepGlutenFree(enabled: boolean): void {
    sound.playClick();
    this.prepGlutenFree = enabled;
    const gfKitLv = this.save.upgrades.gfKitLevel ?? 1;
    if (!enabled) {
      this.cleanPanVerified = false;
    } else if (gfKitLv >= 3) {
      this.cleanPanVerified = true;
    }
    this.save = {
      ...this.save,
      dietaryPrefs: {
        ...(this.save.dietaryPrefs ?? {}),
        glutenFree: enabled,
        dairyFree: this.prepDairyFree,
        safeFlour: this.prepSafeFlour,
        dairyFreeBase: this.prepDairyFreeBase,
        chocolateOption: this.prepChocolateOption,
      },
    };
    this.onSaveChange(this.save);
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 20, 10, enabled ? '#3B6D5F' : '#D99B26');
    this.emitSnapshot(true);
  }

  public setPrepDairyFree(enabled: boolean): void {
    sound.playClick();
    this.prepDairyFree = enabled;
    this.save = {
      ...this.save,
      dietaryPrefs: {
        ...(this.save.dietaryPrefs ?? {}),
        glutenFree: this.prepGlutenFree,
        dairyFree: enabled,
        safeFlour: this.prepSafeFlour,
        dairyFreeBase: this.prepDairyFreeBase,
        chocolateOption: this.prepChocolateOption,
      },
    };
    this.onSaveChange(this.save);
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 20, 10, enabled ? '#52795F' : '#D99B26');
    this.emitSnapshot(true);
  }

  public setPrepSafeFlour(flour: SafeFlourId): void {
    sound.playClick();
    this.prepSafeFlour = flour;
    this.prepGlutenFree = true;
    this.save = {
      ...this.save,
      dietaryPrefs: {
        ...(this.save.dietaryPrefs ?? {}),
        glutenFree: true,
        dairyFree: this.prepDairyFree,
        safeFlour: flour,
        dairyFreeBase: this.prepDairyFreeBase,
        chocolateOption: this.prepChocolateOption,
      },
    };
    this.onSaveChange(this.save);
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 20, 8, '#3B6D5F');
    this.emitSnapshot(true);
  }

  public setPrepDairyFreeBase(base: DairyFreeBaseId): void {
    sound.playClick();
    this.prepDairyFreeBase = base;
    this.prepDairyFree = true;
    this.save = {
      ...this.save,
      dietaryPrefs: {
        ...(this.save.dietaryPrefs ?? {}),
        glutenFree: this.prepGlutenFree,
        dairyFree: true,
        safeFlour: this.prepSafeFlour,
        dairyFreeBase: base,
        chocolateOption: this.prepChocolateOption,
      },
    };
    this.onSaveChange(this.save);
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 20, 8, '#52795F');
    this.emitSnapshot(true);
  }

  public setPrepChocolateOption(option: ChocolateOptionId): void {
    sound.playClick();
    this.prepChocolateOption = option;
    this.save = {
      ...this.save,
      dietaryPrefs: {
        ...(this.save.dietaryPrefs ?? {}),
        glutenFree: this.prepGlutenFree,
        dairyFree: this.prepDairyFree,
        safeFlour: this.prepSafeFlour,
        dairyFreeBase: this.prepDairyFreeBase,
        chocolateOption: option,
      },
    };
    this.onSaveChange(this.save);
    const isSafe = option === 'pure_cocoa' || option === 'cert_gf_dark';
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 20, 8, isSafe ? '#3B6D5F' : '#D97706');
    this.emitSnapshot(true);
  }

  public verifyCleanPanStation(): void {
    if (this.cleanPanVerified) return;
    sound.playCatchGood();
    triggerHaptic('light');
    this.cleanPanVerified = true;
    this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y, 18, '#6DA38D');
    this.spawnSceneBubble(BOWL_CENTER.x, BOWL_CENTER.y - 96, 'Clean Pan Verified ✓', 'happy', 2.0);
    this.emitSnapshot(true);
  }

  public advanceToPour(): void {
    if (this.phase !== 'PREP_MIX') return;
    sound.playClick();
    this.phase = 'POUR';
    this.updateViewportCamera();
    this.pourProgress = 0;
    this.isPouringBatter = false;
    this.whiskDockedInBowl = false;
    this.activeDrag = null;
    const bowlStart = this.isPortrait ? { x: 565, y: 300 } : { x: 340, y: 380 };
    this.pourBowl = {
      kind: 'bowl',
      id: 'bowl',
      x: bowlStart.x,
      y: bowlStart.y,
      homeX: bowlStart.x,
      homeY: bowlStart.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.emitSnapshot(true);
  }

  public advanceToBake(): void {
    if (this.phase !== 'POUR') return;
    sound.playClick();
    sound.setOvenHum(0, false);
    this.phase = 'BAKE';
    this.updateViewportCamera();
    this.activeDrag = null;
    this.panInOven = false;
    this.ovenDoorClosed = false;
    this.ovenDoorAnim = 0;
    this.ovenTemp = 0;
    this.lastBakeTemp = this.order?.targetTemp ?? 180;
    this.bakeProgress = 0;
    this.bakeFinished = false;
    this.bakeTimerSec = 0;
    this.lastTickSecond = -1;
    this.perfectChimePlayed = false;
    this.ovenMeterPos = 0.2;
    this.ovenMeterDir = 1;
    this.goldenCrustEarned = false;
    this.ovenPullFeedback = 'none';
    const headChef = this.kitchenActors.find((a) => a.id === 'head_chef');
    if (headChef) {
      headChef.targetX = 780;
      headChef.station = 'oven';
    }
    const panHome = this.isPortrait ? { x: 650, y: 632 } : { x: 215, y: 525 };
    this.ovenPan = {
      kind: 'pan',
      id: 'pan',
      x: panHome.x,
      y: panHome.y,
      homeX: panHome.x,
      homeY: panHome.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.emitSnapshot(true);
  }

  public setOvenTemperature(temp: 0 | 160 | 180 | 200): void {
    if (this.phase !== 'BAKE') return;
    if (this.bakeFinished) {
      // Clicking a temperature while resting on the rack sets that temp and slides pan back in (door stays open until closed!)
      if (temp > 0) {
        this.lastBakeTemp = temp;
        this.putCakeBackInOven();
      }
      return;
    }
    this.ovenTemp = temp;
    if (temp > 0) {
      this.lastBakeTemp = temp;
    }
    sound.playDialClick();
    // Safety interlock: oven NEVER hums or starts heating until the oven door is physically closed!
    if (this.ovenDoorClosed && this.panInOven && this.ovenTemp > 0) {
      sound.setOvenHum(this.ovenTemp, true);
    } else {
      sound.setOvenHum(0, false);
      if (temp > 0 && !this.ovenDoorClosed) {
        this.showTempHint(
          this.panInOven
            ? `Dial set to ${temp}°C — close the oven door to start baking!`
            : `Dial set to ${temp}°C — slide the pan inside & close the oven door to start!`
        );
      }
    }
    this.emitSnapshot(true);
  }

  public toggleOvenDoor(): void {
    if (this.phase !== 'BAKE') return;
    if (this.panInOven && this.ovenDoorClosed && this.bakeProgress > 0.05) {
      // Pull pastry out of the oven!
      this.pullCakeOutOfOven();
      return;
    }
    if (!this.panInOven && !this.ovenDoorClosed) {
      this.showTempHint('Drag the baking pan onto the oven rack first!');
      sound.playClick();
      return;
    }
    const nextClosed = !this.ovenDoorClosed;
    this.ovenDoorClosed = nextClosed;
    const isNowHeating = nextClosed && this.panInOven && this.ovenTemp > 0;
    sound.playOvenDoor(nextClosed, isNowHeating);
    sound.setOvenHum(isNowHeating ? this.ovenTemp : 0, nextClosed);
    if (nextClosed && this.panInOven) {
      if (this.ovenTemp === 0) {
        const target = this.order?.targetTemp ?? this.getCurrentRecipe().targetTemp;
        this.showTempHint(`Door latched! Now set the oven dial to ${target}°C to start baking.`);
      } else {
        this.showTempHint(`Door closed — baking started at ${this.ovenTemp}°C!`);
      }
    }
    this.emitSnapshot(true);
  }

  public pullCakeOutOfOven(): void {
    if (this.phase !== 'BAKE' || !this.panInOven || this.bakeFinished) return;
    if (this.ovenTemp > 0) {
      this.lastBakeTemp = this.ovenTemp;
    }
    this.ovenDoorClosed = false;
    this.panInOven = false;
    this.bakeFinished = true;
    this.ovenTemp = 0;
    sound.setOvenHum(0, false);
    const rackPos = this.isPortrait ? { x: 650, y: 632 } : { x: 1060, y: 535 };
    this.ovenPan.x = rackPos.x;
    this.ovenPan.y = rackPos.y;
    this.ovenPan.homeX = rackPos.x;
    this.ovenPan.homeY = rackPos.y;
    sound.playOvenDoor(false, true);
    sound.playOvenDing();

    const status = this.getBakeStatus();
    const halfW = this.getOvenSweetHalfWidth();
    const inGreenMeter =
      this.ovenMeterPos >= 0.5 - halfW && this.ovenMeterPos <= 0.5 + halfW;

    if (inGreenMeter && this.bakeProgress >= 0.42 && this.bakeProgress <= 0.96) {
      this.goldenCrustEarned = true;
      this.ovenPullFeedback = 'golden_crust';
      sound.playGoldenCrustFanfare();
      this.spawnSparkleBurst(rackPos.x, rackPos.y - 24, 28, '#FCD34D');
      this.showTempHint('GOLDEN CRUST! Stopped right in the green timing zone (+12 bonus coins)!');
    } else if (status === 'Burnt' || this.bakeProgress > 0.96) {
      this.goldenCrustEarned = false;
      this.ovenPullFeedback = 'slightly_burnt';
      this.spawnSmoke(rackPos.x, rackPos.y - 30, 14);
      this.showTempHint('Slightly charred! Toss & Bake Fresh or watch the green sweet-spot meter!');
    } else if (status === 'Raw' || status === 'Underbaked' || this.ovenMeterPos < 0.5 - halfW) {
      this.goldenCrustEarned = false;
      this.ovenPullFeedback = 'slightly_raw';
      this.showTempHint('Slightly raw! Tap Bake More to pop it back in & hit the green zone.');
    } else {
      this.goldenCrustEarned = false;
      this.ovenPullFeedback = 'slightly_burnt';
      if (status === 'Perfect') {
        this.spawnSparkleBurst(rackPos.x, rackPos.y - 20, 18, '#FCD34D');
      }
    }
    this.emitSnapshot(true);
  }

  public putCakeBackInOven(): void {
    if (this.phase !== 'BAKE' || !this.bakeFinished) return;
    // Slide pan back onto the oven rack with door OPEN — player must close door to resume baking!
    this.bakeFinished = false;
    this.panInOven = true;
    this.ovenDoorClosed = false;
    this.ovenTemp = this.lastBakeTemp || this.order?.targetTemp || 180;
    this.ovenPan.x = OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2;
    this.ovenPan.y = OVEN_CHAMBER.y + OVEN_CHAMBER.h - 46;
    sound.playRackClink();
    sound.setOvenHum(0, false);
    this.showTempHint('Pan back on rack! Close the oven door to resume baking.');
    this.emitSnapshot(true);
  }

  public rebakeFreshCake(): void {
    if (this.phase !== 'BAKE') return;
    // Toss the burnt cake and start a brand-new raw batter pan immediately!
    const smokeX = this.panInOven ? OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 : this.ovenPan.x;
    const smokeY = this.panInOven ? OVEN_CHAMBER.y + 110 : this.ovenPan.y - 24;
    this.spawnSmoke(smokeX, smokeY, 16);

    sound.setOvenHum(0, false);
    sound.playTossBurnt();

    this.panInOven = false;
    this.ovenDoorClosed = false;
    this.ovenTemp = 0;
    this.bakeProgress = 0;
    this.bakeFinished = false;
    this.bakeTimerSec = 0;
    this.lastTickSecond = -1;
    this.perfectChimePlayed = false;
    this.burntWarned = false;

    const panHome = this.isPortrait ? { x: 650, y: 632 } : { x: 215, y: 525 };
    this.ovenPan = {
      kind: 'pan',
      id: 'pan',
      x: panHome.x,
      y: panHome.y,
      homeX: panHome.x,
      homeY: panHome.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.spawnSparkleBurst(panHome.x, panHome.y - 16, 16, '#FCD34D');
    this.showTempHint('Fresh batter pan ready! Slide it into the oven and pull out in the green Perfect zone.');
    this.sayDialogue(
      'Head Chef',
      'chef',
      "No worries at all! I tossed the burnt pan and poured fresh batter — let's bake it golden!",
      'happy',
      4.5
    );
    this.emitSnapshot(true);
  }

  public advanceToDecorate(): void {
    if (this.phase !== 'BAKE') return;
    sound.setOvenHum(0, true);
    sound.playClick();
    this.phase = 'DECORATE';
    this.updateViewportCamera();
    this.activeDrag = null;
    this.draggingTopping = null;
    this.turntableAngle = 0;
    this.turntableSpinning = false;
    this.turntableSpeed = 0.45;
    this.activeTool = 'pipe';
    this.selectedFrosting = this.order?.frostingId ?? 'strawberry';
    this.selectedTopping = null;
    this.pipeBrushSize = 'wide';
    this.frostingDots = [];
    this.frostingStrokeSizes = [];
    this.placedToppings = [];
    this.inscription = null;
    this.selectedInkId = this.selectedFrosting === 'chocolate' ? 'white_icing' : 'chocolate';
    this.decorUndoStack = [];
    this.lastPipeLocal = null;
    this.emitSnapshot(true);
  }

  private isTrayDecorItem(): boolean {
    const kind = getPastryVisualKind(this.getCurrentRecipe());
    return (
      kind === 'cookies' ||
      kind === 'croissants' ||
      kind === 'cupcakes' ||
      kind === 'tea_cake'
    );
  }

  private screenToDecorLocal(sx: number, sy: number): { lx: number; ly: number } {
    const dx = sx - TURNTABLE_CENTER.x;
    const dy = sy - TURNTABLE_CENTER.y;
    const angle = this.isTrayDecorItem() ? 0 : -this.turntableAngle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      lx: dx * cos - dy * sin,
      ly: dx * sin + dy * cos,
    };
  }

  public setSelectedFrosting(id: FrostingId): void {
    this.selectedFrosting = id;
    this.activeTool = 'pipe';
    this.selectedTopping = null;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public selectToppingTool(id: ToppingId): void {
    this.activeTool = 'topping';
    this.selectedTopping = id;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public selectWriteTool(): void {
    this.activeTool = 'write';
    this.selectedTopping = null;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setInscriptionInk(inkId: InscriptionInkId): void {
    this.selectedInkId = inkId;
    this.activeTool = 'write';
    if (this.inscription) {
      const ink = INSCRIPTION_INKS[inkId];
      this.inscription = {
        ...this.inscription,
        inkId,
        color: ink.color,
        highlight: ink.highlight,
        shadow: ink.shadow,
      };
    }
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setCakeInscription(rawText: string): void {
    if (this.phase !== 'DECORATE') return;
    const clean = rawText.trim().slice(0, 26);
    if (!clean) {
      this.clearCakeInscription();
      return;
    }
    const ink = INSCRIPTION_INKS[this.selectedInkId] ?? INSCRIPTION_INKS.chocolate;
    const wasEmpty = !this.inscription;
    this.inscription = {
      text: clean,
      inkId: ink.id,
      color: ink.color,
      highlight: ink.highlight,
      shadow: ink.shadow,
    };
    if (wasEmpty) {
      this.decorUndoStack.push('inscription');
    }
    sound.playPipeFrosting();
    this.spawnSparkleBurst(TURNTABLE_CENTER.x, TURNTABLE_CENTER.y, 12, ink.highlight);
    this.emitSnapshot(true);
  }

  public clearCakeInscription(): void {
    if (!this.inscription) return;
    this.inscription = null;
    for (let i = this.decorUndoStack.length - 1; i >= 0; i--) {
      if (this.decorUndoStack[i] === 'inscription') {
        this.decorUndoStack.splice(i, 1);
        break;
      }
    }
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setPipeBrushSize(size: 'wide' | 'fine'): void {
    this.pipeBrushSize = size;
    this.activeTool = 'pipe';
    this.selectedTopping = null;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public applyBaseFrosting(): void {
    if (this.phase !== 'DECORATE') return;
    const f = FROSTINGS[this.selectedFrosting];
    const recipe = this.getCurrentRecipe();
    const kind = getPastryVisualKind(recipe);
    const zones = getPastryDecorZones(recipe);
    let added = 0;

    if (kind === 'croissants') {
      // Pipe realistic diagonal pastry glaze ribbons across each of the 4 croissants!
      for (const z of zones) {
        const steps = 18;
        const rot = z.rot ?? 0;
        for (let i = 0; i < steps; i++) {
          const u = i / (steps - 1) - 0.5;
          const bx = u * (z.rx * 1.42);
          const by = Math.sin(i * 1.5) * (z.ry * 0.44);
          const lx = z.lx + bx * Math.cos(rot) - by * Math.sin(rot);
          const ly = z.ly + bx * Math.sin(rot) + by * Math.cos(rot);
          this.frostingDots.push({
            lx,
            ly,
            color: f.color,
            highlight: f.highlight,
            shadow: f.shadow,
            radius: 10,
            frostingId: f.id,
          });
          added++;
        }
      }
    } else if (kind === 'cookies' || kind === 'cupcakes') {
      // Pipe a neat spiral royal-icing coat or whipped buttercream rosette on EACH cookie / cupcake!
      for (const z of zones) {
        const maxR = Math.max(12, z.rx - 13);
        const totalPoints = 22;
        for (let i = 0; i < totalPoints; i++) {
          const t = i / (totalPoints - 1);
          const r = t * maxR;
          const a = t * Math.PI * 5.6;
          this.frostingDots.push({
            lx: z.lx + Math.cos(a) * r,
            ly: z.ly + Math.sin(a) * r,
            color: f.color,
            highlight: f.highlight,
            shadow: f.shadow,
            radius: kind === 'cookies' ? 14 : 15.5,
            frostingId: f.id,
          });
          added++;
        }
      }
    } else if (kind === 'tea_cake') {
      // Pipe a graceful patisserie zig-zag glaze back and forth along the rectangular Dry Tea Cake loaf!
      const steps = 46;
      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1) - 0.5;
        this.frostingDots.push({
          lx: u * 256,
          ly: Math.sin(i * 1.12) * 48,
          color: f.color,
          highlight: f.highlight,
          shadow: f.shadow,
          radius: 14,
          frostingId: f.id,
        });
        added++;
      }
    } else {
      // Lush buttercream / glaze spiral across single Cake, Tart, or Pudding
      const z = zones[0];
      const maxR = Math.max(58, z.rx - 20);
      const totalPoints = 115;
      for (let i = 0; i < totalPoints; i++) {
        const t = i / (totalPoints - 1);
        const r = t * maxR;
        const a = t * Math.PI * 11;
        this.frostingDots.push({
          lx: z.lx + Math.cos(a) * r,
          ly: z.ly + Math.sin(a) * r,
          color: f.color,
          highlight: f.highlight,
          shadow: f.shadow,
          radius: kind === 'pudding' ? 19 : 23,
          frostingId: f.id,
        });
        added++;
      }
    }

    this.frostingStrokeSizes.push(added);
    this.decorUndoStack.push('stroke');
    sound.playAutoFrost();
    this.spawnSparkleBurst(TURNTABLE_CENTER.x, TURNTABLE_CENTER.y, 16, f.highlight);
    this.emitSnapshot(true);
  }

  public toggleTurntableSpin(): void {
    if (this.isTrayDecorItem()) {
      this.turntableSpinning = false;
      this.turntableAngle = 0;
      this.emitSnapshot(true);
      return;
    }
    this.turntableSpinning = !this.turntableSpinning;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setTurntableSpeed(speed: number): void {
    if (this.isTrayDecorItem()) {
      this.turntableSpinning = false;
      this.turntableAngle = 0;
      this.emitSnapshot(true);
      return;
    }
    this.turntableSpeed = speed;
    this.turntableSpinning = speed > 0;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public undoDecoration(): void {
    const last = this.decorUndoStack.pop();
    if (!last) return;
    sound.playClick();
    if (last === 'topping') {
      this.placedToppings.pop();
    } else if (last === 'inscription') {
      this.inscription = null;
    } else if (last === 'stroke') {
      const count = this.frostingStrokeSizes.pop() ?? 0;
      if (count > 0) {
        this.frostingDots.splice(Math.max(0, this.frostingDots.length - count), count);
      }
    }
    this.emitSnapshot(true);
  }

  public undoLastTopping(): void {
    if (this.placedToppings.length === 0) return;
    sound.playClick();
    this.placedToppings.pop();
    for (let i = this.decorUndoStack.length - 1; i >= 0; i--) {
      if (this.decorUndoStack[i] === 'topping') {
        this.decorUndoStack.splice(i, 1);
        break;
      }
    }
    this.emitSnapshot(true);
  }

  public clearDecorations(): void {
    sound.playClick();
    this.frostingDots = [];
    this.frostingStrokeSizes = [];
    this.placedToppings = [];
    this.inscription = null;
    this.decorUndoStack = [];
    this.emitSnapshot(true);
  }

  public serveCake(): void {
    if (!this.order || this.phase !== 'DECORATE') return;
    sound.setOvenHum(0, true);
    this.clearCallTimers(
      this.order.isPhoneDelivery
        ? CALL_COOLDOWN_AFTER_ANSWER_SEC
        : CALL_COOLDOWN_AFTER_SHOP_ORDER_SEC
    );
    this.phase = 'SERVE';
    this.isPaused = false;
    this.updateViewportCamera();
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.lastScatterPt = null;
    this.activeOops = null;
    this.grabMiniGamePending = false;
    this.eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
    this.pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };

    const score = this.evaluateOrder();
    this.score = score;
    this.rushTimeLeftSec = null;
    triggerHaptic(score.stars >= 3 && score.bakingStatus !== 'Burnt' ? 'success' : 'oops');
    this.spawnSceneBubble(
      585,
      292,
      score.stars >= 4 && score.bakingStatus !== 'Burnt'
        ? `${score.stars}★ Delicious!`
        : score.stars === 3
        ? 'Warm & tasty!'
        : 'Next batch will shine!',
      score.stars >= 4 && score.bakingStatus !== 'Burnt'
        ? 'happy'
        : score.stars === 3
        ? 'warm'
        : 'urgent',
      2.8
    );

    // Combo / Fever Mode tracking (3 consecutive perfect = x2, 5+ = x3 Fever Mode!)
    const isPerfectOrder = score.stars >= 4 && score.bakingStatus !== 'Burnt';
    const prevCombo = this.comboStreak;
    if (isPerfectOrder) {
      this.comboStreak += 1;
    } else {
      this.comboStreak = 0;
    }
    const comboMult = this.comboStreak >= 5 ? 3 : this.comboStreak >= 3 ? 2 : 1;
    const feverActive = this.comboStreak >= 5;
    const justEnteredComboOrFever =
      (prevCombo < 3 && this.comboStreak >= 3) || (prevCombo < 5 && this.comboStreak >= 5);
    const feverActivatedNow = prevCombo < 5 && this.comboStreak >= 5;

    if (comboMult > 1) {
      score.comboMultiplier = comboMult;
      score.feverActive = feverActive;
      score.coinsEarned = Math.round(score.coinsEarned * comboMult);
    }

    // No-burn streak tracking
    const nextNoBurnStreak =
      score.bakingStatus === 'Burnt' ? 0 : isPerfectOrder ? (this.save.noBurnStreak ?? 0) + 1 : this.save.noBurnStreak ?? 0;

    // Endless Rush Mode scoring & heart loss
    let nextEndlessHigh = this.save.endlessHighScore ?? 0;
    let nextEndlessBestOrders = this.save.endlessBestOrders ?? 0;
    if (this.gameMode === 'endless') {
      const passedEndless = score.stars >= 3 && score.bakingStatus !== 'Burnt';
      if (passedEndless) {
        this.endlessOrdersServed += 1;
        const pointsGained =
          Math.round(score.totalPct * comboMult) +
          (score.vipDoubleCoins ? 160 : 0) +
          (score.beatRushTimer ? 40 : 0);
        this.endlessScore += pointsGained;
        score.endlessPointsEarned = pointsGained;
      } else {
        this.endlessHearts = Math.max(0, this.endlessHearts - 1);
        score.endlessHeartLost = true;
      }
      score.endlessGameOver = this.endlessHearts <= 0;
      score.endlessRunScore = this.endlessScore;
      score.endlessOrdersTotal = this.endlessOrdersServed;
      score.endlessHeartsLeft = this.endlessHearts;
      if (this.endlessScore > nextEndlessHigh) {
        nextEndlessHigh = this.endlessScore;
        score.isNewHighScore = true;
      }
      nextEndlessBestOrders = Math.max(nextEndlessBestOrders, this.endlessOrdersServed);
    }

    // Update persistent save data
    let nextXp = this.save.xp + score.xpEarned;
    let nextLevel = this.save.level;
    let leveledUp = false;
    while (nextXp >= xpForNextLevel(nextLevel)) {
      nextXp -= xpForNextLevel(nextLevel);
      nextLevel++;
      leveledUp = true;
    }
    score.leveledUp = leveledUp;

    const nextStreak = score.stars >= 4 ? this.save.currentStreak + 1 : 0;
    const prevBestStars = this.save.recipeStars[this.order.recipeId] ?? 0;
    const prevRecipeHigh = this.save.recipeHighScores?.[this.order.recipeId] ?? 0;
    const prevStageStars = this.save.stageStars[this.order.stageLevel] ?? 0;
    const prevHighScore = this.save.highScores[this.order.stageLevel] ?? 0;
    if (this.gameMode !== 'endless') {
      score.isNewHighScore = score.totalPct > prevHighScore;
    }

    let nextHighestStage = this.save.highestStageUnlocked;
    let unlockedNextStage: number | null = null;
    let unlockedVenue: VenueId | null = null;
    let unlockedRecipeName: string | null = null;
    let nextUnlockedRecipes = [...this.save.unlockedRecipes];
    let nextVenueId = this.save.venueId;

    if (
      this.gameMode === 'career' &&
      score.stars >= 3 &&
      this.order.stageLevel >= this.save.highestStageUnlocked
    ) {
      nextHighestStage = Math.min(45, this.order.stageLevel + 1);
      if (nextHighestStage > this.save.highestStageUnlocked) {
        unlockedNextStage = nextHighestStage;
        this.selectedStageLevel = nextHighestStage;

        // Level-by-level automatic recipe unlock!
        const nextLevelDef = getLevelDef(nextHighestStage);
        if (nextLevelDef.unlockRecipeId && !nextUnlockedRecipes.includes(nextLevelDef.unlockRecipeId)) {
          nextUnlockedRecipes = [...nextUnlockedRecipes, nextLevelDef.unlockRecipeId];
          unlockedRecipeName = RECIPES[nextLevelDef.unlockRecipeId].name;
        }

        // Progressive venue map transformation (Shop -> Grand Restaurant -> Luxury Mall)!
        if (nextHighestStage === 16) {
          unlockedVenue = 'grand_restaurant';
          nextVenueId = 'grand_restaurant';
        } else if (nextHighestStage === 31) {
          unlockedVenue = 'luxury_mall';
          nextVenueId = 'luxury_mall';
        }
      }
    }
    score.unlockedNextStage = unlockedNextStage;
    score.unlockedVenue = unlockedVenue;
    score.unlockedRecipeName = unlockedRecipeName;

    const dailyProgress = applyOrderToDailyProgress(
      this.save,
      this.order,
      score,
      this.placedToppings.length
    );

    const completedVip = Boolean(this.order.isVip && score.stars >= 3 && score.bakingStatus !== 'Burnt');

    // Secret Recipe discovery tracking
    const nextSecrets = [...(this.save.discoveredSecretRecipes ?? [])];
    if (
      score.secretRecipeDiscovered &&
      !nextSecrets.includes(score.secretRecipeDiscovered.id)
    ) {
      nextSecrets.push(score.secretRecipeDiscovered.id);
      score.secretRecipeDiscovered.isFirstDiscovery = true;
    }

    // Build & store funny Customer Review on the Reviews Wall (keep latest 30)
    const recipeDef = RECIPES[this.order.recipeId];
    const now = new Date();
    const dateLabel = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const newReview: CustomerReviewEntry = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      customerName: this.order.customer.name,
      customerTitle: this.order.customer.title,
      recipeId: this.order.recipeId,
      recipeName: recipeDef.name,
      stars: score.stars,
      comment: buildShortReviewComment(
        score.stars,
        recipeDef.name,
        this.placedToppings.length,
        Boolean(score.goldenCrustBonus),
        score.secretRecipeDiscovered?.title
      ),
      dateLabel,
      goldenCrust: Boolean(score.goldenCrustBonus),
      secretRecipeTitle: score.secretRecipeDiscovered?.title,
    };
    const nextReviews = [newReview, ...(this.save.customerReviews ?? [])].slice(0, 30);

    const prevRecipeBakes = this.save.recipeBakeCounts?.[this.order.recipeId] ?? 0;

    const updatedSave: SaveData = {
      ...this.save,
      ...dailyProgress,
      coins: this.save.coins + score.coinsEarned,
      totalCoinsEarned: (this.save.totalCoinsEarned ?? this.save.coins) + score.coinsEarned,
      xp: nextXp,
      level: nextLevel,
      highestStageUnlocked: nextHighestStage,
      venueId: nextVenueId,
      unlockedRecipes: nextUnlockedRecipes,
      unlockedGfRecipes: Array.from(
        new Set<RecipeId>([
          ...(this.save.unlockedGfRecipes ?? []),
          ...nextUnlockedRecipes.filter((id) => GF_SPECIALTY_RECIPE_IDS.includes(id)),
        ])
      ),
      gfOrdersServed:
        (this.save.gfOrdersServed ?? 0) +
        (this.prepGlutenFree || (this.order.dietaryRequirement ?? 'standard') !== 'standard' ? 1 : 0),
      gfDfOrdersServed:
        (this.save.gfDfOrdersServed ?? 0) +
        (this.prepGlutenFree && this.prepDairyFree ? 1 : 0),
      gfPerfectSafeStreak:
        (this.order.dietaryRequirement ?? 'standard') !== 'standard'
          ? score.dietaryMatched
            ? (this.save.gfPerfectSafeStreak ?? 0) + 1
            : 0
          : this.save.gfPerfectSafeStreak ?? 0,
      safeCocoaOrdersServed:
        (this.save.safeCocoaOrdersServed ?? 0) + (score.safeCocoaUsed ? 1 : 0),
      stageStars:
        this.gameMode === 'career'
          ? {
              ...this.save.stageStars,
              [this.order.stageLevel]: Math.max(prevStageStars, score.stars),
            }
          : this.save.stageStars,
      highScores:
        this.gameMode === 'career'
          ? {
              ...this.save.highScores,
              [this.order.stageLevel]: Math.max(prevHighScore, score.totalPct),
            }
          : this.save.highScores,
      recipeHighScores: {
        ...(this.save.recipeHighScores ?? {}),
        [this.order.recipeId]: Math.max(prevRecipeHigh, score.totalPct),
      },
      recipeBakeCounts: {
        ...(this.save.recipeBakeCounts ?? {}),
        [this.order.recipeId]: prevRecipeBakes + 1,
      },
      ordersServed: this.save.ordersServed + 1,
      currentStreak: nextStreak,
      bestStreak: Math.max(this.save.bestStreak, nextStreak),
      noBurnStreak: nextNoBurnStreak,
      bestNoBurnStreak: Math.max(this.save.bestNoBurnStreak ?? 0, nextNoBurnStreak),
      vipOrdersCompleted: (this.save.vipOrdersCompleted ?? 0) + (completedVip ? 1 : 0),
      feverActivations: (this.save.feverActivations ?? 0) + (feverActivatedNow ? 1 : 0),
      endlessHighScore: nextEndlessHigh,
      endlessBestOrders: nextEndlessBestOrders,
      recipeStars: {
        ...this.save.recipeStars,
        [this.order.recipeId]: Math.max(prevBestStars, score.stars),
      },
      tutorialCompleted: this.save.tutorialCompleted || this.order.stageLevel === 1,
      customerReviews: nextReviews,
      discoveredSecretRecipes: nextSecrets,
      goldenCrustCount:
        (this.save.goldenCrustCount ?? 0) + (score.goldenCrustBonus ? 1 : 0),
    };
    const finalUpdatedSave = this.withUpdatedDailyReport(updatedSave, (r) => ({
      ordersServed: r.ordersServed + 1,
      perfectOrders: r.perfectOrders + (isPerfectOrder ? 1 : 0),
      vipOrders: r.vipOrders + (completedVip ? 1 : 0),
      coinsEarned: r.coinsEarned + score.coinsEarned,
    }));
    this.isPaused = false;
    this.save = finalUpdatedSave;
    this.onSaveChange(finalUpdatedSave);

    if (score.secretRecipeDiscovered) {
      sound.playSecretUnlock();
      triggerHaptic('success');
      this.spawnServeCelebration();
      this.spawnSparkleBurst(325, 320, 32, '#A78BFA');
    } else if (score.vipDoubleCoins) {
      sound.playVipFanfare();
      triggerHaptic('success');
      this.spawnServeCelebration();
      this.spawnSparkleBurst(325, 340, 28, '#FCD34D');
    } else if (justEnteredComboOrFever) {
      sound.playFeverActivate();
      triggerHaptic('success');
      this.spawnServeCelebration();
      this.spawnSparkleBurst(325, 360, 18, '#FCD34D');
    } else {
      sound.playServeFanfare(score.stars);
      if (score.stars >= 4) {
        triggerHaptic('success');
        this.spawnServeCelebration();
        this.spawnSparkleBurst(325, 370, 16, '#FDE68A');
      } else if (score.stars === 3) {
        triggerHaptic('light');
        this.spawnSparkleBurst(325, 380, 12, '#FDE68A');
      } else {
        triggerHaptic('oops');
        if (score.bakingStatus === 'Burnt') {
          this.spawnSmoke(325, 510, 18);
        }
      }
    }

    // Customer speaks their tasting reaction aloud, followed by a warm polite Chef reply!
    const mood: DialogueMessage['mood'] =
      score.stars >= 4 ? 'happy' : score.stars === 3 ? 'neutral' : 'upset';
    this.sayDialogue(
      this.order.customer.name,
      this.order.isPhoneDelivery ? 'phone' : 'customer',
      score.customerReaction,
      mood,
      4.5
    );
    const chefServeReply =
      score.stars >= 4
        ? `Thank you so much, ${this.order.customer.name}! It was our pleasure baking for you — please visit us again soon!`
        : score.stars === 3
        ? `Thank you for your kind feedback, ${this.order.customer.name}! Next time we'll make it pure five-star perfection!`
        : `I am so sorry about that, ${this.order.customer.name}! Let me bake a fresh golden batch on the house next time!`;
    this.queuedChefReply = { text: chefServeReply, delaySec: 3.4, mood: 'happy' };

    this.emitSnapshot(true);
  }

  private handleEndlessTimeout(): void {
    if (
      !this.order ||
      this.gameMode !== 'endless' ||
      this.phase === 'SERVE' ||
      this.phase === 'HUB' ||
      this.phase === 'ORDER'
    ) {
      return;
    }
    sound.setOvenHum(0, true);
    this.phase = 'SERVE';
    this.isPaused = false;
    this.updateViewportCamera();
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.activeOops = null;
    this.grabMiniGamePending = false;
    this.rushTimeLeftSec = null;
    this.queuedChefReply = null;
    this.comboStreak = 0;
    this.endlessHearts = Math.max(0, this.endlessHearts - 1);

    const isGameOver = this.endlessHearts <= 0;
    const nextEndlessHigh = Math.max(this.save.endlessHighScore ?? 0, this.endlessScore);
    const nextEndlessBestOrders = Math.max(this.save.endlessBestOrders ?? 0, this.endlessOrdersServed);

    this.score = {
      mixingPct: Math.round(this.smoothness),
      bakingPct: 0,
      bakingStatus: 'Raw',
      frostingPct: 0,
      frostingColorMatch: false,
      toppingsPct: 0,
      wrongToppingsPenalty: 0,
      totalPct: 0,
      stars: 1,
      passedLevel: false,
      isNewHighScore: this.endlessScore > (this.save.endlessHighScore ?? 0),
      coinsEarned: 0,
      speedBonusCoins: 0,
      festivalBonusCoins: 0,
      expressBonusCoins: 0,
      beatRushTimer: false,
      xpEarned: 5,
      leveledUp: false,
      unlockedNextStage: null,
      unlockedVenue: null,
      unlockedRecipeName: null,
      qualityTier: 'bad',
      customerReaction: `Oh no! I ran out of time waiting for my order and had to dash!`,
      chefComment: isGameOver
        ? 'All 3 hearts used! What a thrilling Endless Rush — try again to top your best score!'
        : `Time ran out! You lost 1 heart (${this.endlessHearts} left). Keep moving fast!`,
      betterLuckMessage: 'Tip: Use your Spin Wheel +20s Patience Boosts whenever the rush gets intense!',
      comboMultiplier: 1,
      feverActive: false,
      endlessGameOver: isGameOver,
      endlessHeartLost: true,
      endlessPointsEarned: 0,
      endlessRunScore: this.endlessScore,
      endlessOrdersTotal: this.endlessOrdersServed,
      endlessHeartsLeft: this.endlessHearts,
    };

    const updatedSave: SaveData = {
      ...this.save,
      endlessHighScore: nextEndlessHigh,
      endlessBestOrders: nextEndlessBestOrders,
      currentStreak: 0,
    };
    this.save = updatedSave;
    this.onSaveChange(updatedSave);
    sound.playServeFanfare(1);
    this.emitSnapshot(true);
  }

  // ===========================================================================
  // INTERNAL LOGIC & PHYSICS
  // ===========================================================================
  private sayDialogue(
    speaker: string,
    role: DialogueMessage['role'],
    text: string,
    mood: DialogueMessage['mood'],
    durationSec = 4.6
  ): void {
    const cleanText = cleanQuoteRedundancy(speaker, text);
    this.activeDialogue = {
      id: this.dialogueIdCounter++,
      speaker,
      role,
      text: cleanText,
      mood,
    };
    this.dialogueTimer = durationSec;
    this.forceEmit = true;

    if (role === 'chef') {
      voice.speakChef(text);
    } else if (this.order) {
      voice.speakCustomer(this.order.customer, text, mood === 'urgent');
    }
  }

  private buildCustomerOrderLine(order: CustomerOrder): string {
    const recipe = RECIPES[order.recipeId];
    const frosting = FROSTINGS[order.frostingId];
    const toppingsText = order.toppings
      .map((t) => `${t.count} ${TOPPINGS[t.id].name.toLowerCase()}`)
      .join(' and ');

    const photoNote = order.hasReferencePhoto
      ? order.isPhoneDelivery
        ? ' I just sent a reference photo to your number — please make it just like the picture.'
        : ' Look at this photo on my phone — can you make it just like this?'
      : '';
    const writeNote = order.requestedInscription
      ? ` And please write "${order.requestedInscription}" on top!`
      : '';

    if (order.isPhoneDelivery) {
      return `Hi! This is ${order.customer.name}. I'd like to order ${recipe.name} with ${frosting.name} frosting and ${toppingsText}.${photoNote}${writeNote}`;
    }
    return `Hello! I'd love ${recipe.name} with ${frosting.name} frosting and ${toppingsText}, please.${photoNote}${writeNote}`;
  }

  private speakPhoneCallConversation(order: CustomerOrder): void {
    const chefGreeting = 'Hello! Fafa Bakery here, how can I help you?';
    const customerReply = this.buildCustomerOrderLine(order);

    voice.speakChefThenCustomer(
      chefGreeting,
      order.customer,
      customerReply,
      true,
      () => {
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: 'Chef Fafa (Phone)',
          role: 'chef',
          text: chefGreeting,
          mood: 'happy',
        };
        this.dialogueTimer = 3.5;
        this.forceEmit = true;
      },
      () => {
        if (this.order?.id !== order.id) return;
        this.activeDialogue = {
          id: this.dialogueIdCounter++,
          speaker: `${order.customer.name} (Phone)`,
          role: 'phone',
          text: customerReply,
          mood: 'urgent',
        };
        this.dialogueTimer = 6.2;
        this.forceEmit = true;
      }
    );
  }

  private speakCustomerOrder(order: CustomerOrder): void {
    voice.unlock();
    const text = this.buildCustomerOrderLine(order);
    this.sayDialogue(
      order.isPhoneDelivery ? `${order.customer.name} (Phone)` : order.customer.name,
      order.isPhoneDelivery ? 'phone' : 'customer',
      text,
      order.isPhoneDelivery ? 'urgent' : 'neutral',
      5.8
    );
  }

  private initWaitingCustomers(): void {
    const shuffled = [...CUSTOMERS].sort(() => Math.random() - 0.5);
    const pool = this.save.unlockedRecipes;
    const vipSeat = this.save.highestStageUnlocked >= 2 ? 1 : 2;
    const usedNames = this.getActiveCustomerNames();
    this.waitingCustomers = [0, 1, 2, 3, 4, 5].map((seatIndex) => {
      const isVip = seatIndex === vipSeat;
      const template = shuffled[seatIndex % shuffled.length];
      const assigned = assignUniqueCustomerIdentity(template, {
        isVip,
        excludeNames: usedNames,
      });
      usedNames.add(assigned.name);
      return {
        customer: assigned,
        seatIndex,
        queueNumber: seatIndex + 1,
        cravingRecipeId: pool[seatIndex % pool.length] ?? 'vanilla_cupcake',
        seed: Math.random(),
        waitSec: (5 - seatIndex) * 10,
        isVip,
      };
    });
  }

  private popNextWaitingCustomer(): WaitingCustomer | undefined {
    if (this.waitingCustomers.length === 0) {
      this.initWaitingCustomers();
    }
    const nextUp = this.waitingCustomers.shift();
    const excludeNames = this.getActiveCustomerNames();
    if (nextUp?.customer?.name) excludeNames.add(nextUp.customer.name);
    const pool = this.save.unlockedRecipes;
    const hasVipAlready = this.waitingCustomers.some((w) => w.isVip);
    const newcomerIsVip = !hasVipAlready && Math.random() < 0.35;
    const template = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const newcomer = assignUniqueCustomerIdentity(template, {
      isVip: newcomerIsVip,
      excludeNames,
    });
    this.waitingCustomers.push({
      customer: newcomer,
      seatIndex: 5,
      queueNumber: 6,
      cravingRecipeId: pool[Math.floor(Math.random() * pool.length)] ?? 'vanilla_cupcake',
      seed: Math.random(),
      waitSec: 0,
      isVip: newcomerIsVip,
    });
    this.waitingCustomers.forEach((w, i) => {
      w.seatIndex = i;
      w.queueNumber = i + 1;
    });
    // Keep any in-flight staff lounge deliveries aligned when seat #0 steps up to order
    for (const task of Object.values(this.staffLoungeTasks)) {
      if (!task || task.seatIndex === null) continue;
      if (task.seatIndex === 0) {
        task.seatIndex = null;
        if (task.stage !== 'cooldown') {
          task.stage = 'cooldown';
          task.cooldownSec = 0.8;
          task.progress = 0;
        }
      } else {
        task.seatIndex -= 1;
      }
    }
    return nextUp;
  }

  private replaceSeatedCustomerAt(seatIndex: number): void {
    if (seatIndex < 0 || seatIndex >= this.waitingCustomers.length) return;
    const prev = this.waitingCustomers[seatIndex];
    const excludeNames = this.getActiveCustomerNames();
    if (prev?.customer?.name) excludeNames.add(prev.customer.name);
    const pool = this.save.unlockedRecipes;
    const hasVipAlready = this.waitingCustomers.some((w, idx) => idx !== seatIndex && w.isVip);
    const newcomerIsVip = !hasVipAlready && Math.random() < 0.3;
    const template = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const newcomer = assignUniqueCustomerIdentity(template, {
      isVip: newcomerIsVip,
      excludeNames,
    });
    this.waitingCustomers[seatIndex] = {
      customer: newcomer,
      seatIndex,
      queueNumber: seatIndex + 1,
      cravingRecipeId: pool[Math.floor(Math.random() * pool.length)] ?? 'vanilla_cupcake',
      seed: Math.random(),
      waitSec: 0,
      isVip: newcomerIsVip,
      claimedByStaff: null,
    };
  }

  private isWhiskInsideBowl(x = this.whisk.x, y = this.whisk.y): boolean {
    return Math.hypot(x - BOWL_CENTER.x, y - (BOWL_CENTER.y - 24)) < 178;
  }

  private getMixerSpeedMultiplier(): number {
    const mixerLv = this.save.upgrades.mixerLevel ?? 1;
    const mixerMult =
      mixerLv >= 5
        ? 2.35
        : mixerLv === 4
        ? 1.92
        : mixerLv === 3
        ? 1.58
        : mixerLv === 2
        ? 1.28
        : 1.0;
    const assistantLv = this.getStaffLevel('assistant_baker');
    const staffMixMult =
      assistantLv >= 4
        ? 2.15
        : assistantLv === 3
        ? 1.8
        : assistantLv === 2
        ? 1.5
        : assistantLv === 1
        ? 1.25
        : 1.0;
    const levelMixMult = this.order?.mixEffortMult ?? 1.0;
    return mixerMult * staffMixMult * levelMixMult;
  }

  private isWhiskPowering(): boolean {
    if (this.phase !== 'PREP_MIX' || this.smoothness >= 100) return false;
    const recipe = this.getCurrentRecipe();
    const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
    if (!allAdded) return false;
    return (
      this.whiskDockedInBowl ||
      (this.activeDrag === this.whisk && this.isWhiskInsideBowl(this.whisk.x, this.whisk.y))
    );
  }

  private applyMixEffort(
    effort: number,
    swirlDelta: number,
    playAudio: boolean,
    audioIntensity: number,
    splashX: number,
    splashY: number
  ): void {
    if (effort <= 0 || this.smoothness >= 100) return;
    const mixerLv = this.save.upgrades.mixerLevel ?? 1;
    const wasComplete = this.smoothness >= 100;
    this.smoothness = Math.min(100, this.smoothness + effort);
    if (swirlDelta !== 0) {
      const swirlGain = 6 + (mixerLv - 1) * 1.1;
      this.batterSpinVel = Math.max(-13, Math.min(13, this.batterSpinVel + swirlDelta * swirlGain));
    }
    if (playAudio) {
      sound.playWhisk(Math.max(0.45, Math.min(1, audioIntensity)), mixerLv);
    }

    // Occasional funny recoverable Whisk Splash Oops moment!
    if (
      !this.oopsTriggeredThisOrder &&
      !this.activeOops &&
      this.smoothness > 34 &&
      this.smoothness < 82 &&
      Math.random() < (playAudio ? 0.01 : 0.004)
    ) {
      this.oopsTriggeredThisOrder = true;
      this.activeOops = {
        id: 'whisk_splash',
        title: 'Oops! Whisk Splash!',
        subtitle: 'A giggle-worthy blob of batter hopped onto the counter!',
        buttonLabel: 'Quick Wipe (+8c)',
      };
      sound.playOopsSplash();
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y - 30, '#FFF6D8', 18);
      this.forceEmit = true;
    }

    // Tactile batter splash droplets + subtle whisk sparkles (capped for 60fps mobile)
    if (Math.random() < (playAudio ? 0.55 : 0.25) && this.particles.length < 130) {
      const recipe = this.getCurrentRecipe();
      this.particles.push({
        x: splashX + (Math.random() - 0.5) * 26,
        y: splashY + 14,
        vx: (Math.random() - 0.5) * 140,
        vy: -70 - Math.random() * 90,
        size: 3.5 + Math.random() * 3.5,
        color: recipe.batterColorMixed,
        alpha: 0.9,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        gravity: 420,
        shape: 'circle',
        rot: 0,
        vrot: 0,
      });
      if (this.smoothness > 30 && Math.random() < 0.35) {
        this.particles.push({
          x: BOWL_CENTER.x + (Math.random() - 0.5) * 90,
          y: BOWL_CENTER.y - 24 + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 45,
          vy: -40 - Math.random() * 45,
          size: 4 + Math.random() * 3,
          color: '#FDE68A',
          alpha: 0.9,
          life: 0,
          maxLife: 0.45,
          gravity: -15,
          shape: 'sparkle',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 5,
        });
      }
    }

    if (!wasComplete && this.smoothness >= 100) {
      this.whiskDockedInBowl = false;
      sound.playOvenPerfectChime();
      this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 10, 20, '#FCD34D');
      this.forceEmit = true;
    }
  }

  private completeStaffLoungeOrder(
    role: StaffRoleId,
    actor: KitchenActorState,
    seatIndex: number,
    recipeId: RecipeId,
    pastryColor: string
  ): void {
    const occupant = this.waitingCustomers[seatIndex];
    if (!occupant || (occupant.servedTimer && occupant.servedTimer > 0)) return;

    const recipe = RECIPES[recipeId] ?? RECIPES.vanilla_cupcake;
    const roleLv = Math.max(1, this.getStaffLevel(role));
    const managerLv = this.getStaffLevel('shift_manager');
    const vipMult = occupant.isVip ? 1.5 : 1.0;
    const staffTipMult = 1 + (roleLv - 1) * 0.22;
    const managerMult = 1 + managerLv * 0.1;
    const baseReward = 10 + Math.round(recipe.baseCoins * 0.24);
    const totalCoins = Math.max(10, Math.round(baseReward * vipMult * staffTipMult * managerMult));

    occupant.servedPastryColor = pastryColor;
    occupant.servedTimer = 3.2;
    occupant.waitSec = 0;
    occupant.claimedByStaff = null;

    const updated = this.withUpdatedDailyReport(
      {
        ...this.save,
        coins: this.save.coins + totalCoins,
        totalCoinsEarned: (this.save.totalCoinsEarned ?? this.save.coins) + totalCoins,
      },
      (r) => ({
        ordersServed: r.ordersServed + 1,
        coinsEarned: r.coinsEarned + totalCoins,
      })
    );
    this.save = updated;
    this.onSaveChange(updated);

    const seatCenterX = 532 + seatIndex * 132;
    this.propBounce.booth = 1;
    this.propBounce.boothSeatIdx = seatIndex;
    this.actorBounce[role] = 1;
    this.spawnSparkleBurst(seatCenterX, 344, 10, occupant.isVip ? '#FACC15' : '#86EFAC');
    this.particles.push({
      x: seatCenterX,
      y: 332,
      vx: 0,
      vy: -48,
      size: 11,
      color: occupant.isVip ? '#F59E0B' : '#F43F5E',
      alpha: 1,
      life: 0,
      maxLife: 1.0,
      gravity: -10,
      shape: 'heart',
      rot: 0,
      vrot: 0,
    });

    if (this.phase === 'HUB') {
      sound.playCoin();
      this.spawnSceneBubble(
        seatCenterX,
        246,
        occupant.isVip ? `VIP +${totalCoins}c ★` : `Yum! +${totalCoins}c`,
        'happy',
        2.3
      );
    }

    this.staffTipNotice = `${actor.name} served ${occupant.customer.name} · +${totalCoins}c`;
    this.staffTipTimer = 2.6;
    this.emitSnapshot(true);
  }

  private updateStaffLoungeService(dt: number, patrolSlot: number): void {
    const loungeRoles: StaffRoleId[] = ['salesman', 'assistant_baker', 'shift_manager'];
    const prepStations: Record<
      'salesman' | 'assistant_baker' | 'shift_manager',
      { x: number; station: KitchenActorState['station']; initDelay: number }
    > = {
      salesman: { x: 468, station: 'front_counter', initDelay: 0.9 },
      assistant_baker: { x: 948, station: 'oven', initDelay: 2.1 },
      shift_manager: { x: 632, station: 'bakery', initDelay: 3.3 },
    };

    for (const role of loungeRoles) {
      const actor = this.kitchenActors.find((a) => a.id === role);
      const lv = this.getStaffLevel(role);
      if (!actor || lv <= 0) {
        const old = this.staffLoungeTasks[role];
        if (old && old.seatIndex !== null && this.waitingCustomers[old.seatIndex]?.claimedByStaff === role) {
          this.waitingCustomers[old.seatIndex].claimedByStaff = null;
        }
        delete this.staffLoungeTasks[role];
        continue;
      }

      const prepCfg = prepStations[role as 'salesman' | 'assistant_baker' | 'shift_manager'];
      let task = this.staffLoungeTasks[role];
      if (!task) {
        task = {
          stage: 'cooldown',
          seatIndex: null,
          recipeId: 'vanilla_cupcake',
          pastryColor: '#F6C2D4',
          progress: 0,
          cooldownSec: prepCfg.initDelay,
        };
        this.staffLoungeTasks[role] = task;
      }

      if (task.stage === 'cooldown') {
        actor.serviceTask = 'idle';
        actor.serviceProgress = 0;
        actor.carryingPastryColor = undefined;
        actor.servingSeatIndex = null;

        // Gentle home-station stance while between orders
        if (role === 'salesman') {
          actor.targetX = patrolSlot === 0 ? 454 : patrolSlot === 1 ? 484 : 468;
          actor.station = 'front_counter';
        } else if (role === 'assistant_baker') {
          actor.targetX = patrolSlot === 1 ? 960 : 936;
          actor.station = patrolSlot === 1 ? 'oven' : 'bakery';
        } else {
          const frontCounterActive = this.phase === 'ORDER' || this.phase === 'SERVE';
          actor.targetX = frontCounterActive ? 560 : patrolSlot === 0 ? 596 : 624;
          actor.station = patrolSlot === 0 ? 'front_counter' : 'bakery';
        }

        task.cooldownSec -= dt;
        if (task.cooldownSec <= 0 && this.waitingCustomers.length > 0) {
          // Pick an unclaimed seated customer (prioritize urgent guests, then chairs #2..#6 so Seat #1 stays ready for player!)
          const candidates = this.waitingCustomers
            .map((w, idx) => ({ w, idx }))
            .filter(({ w }) => !(w.servedTimer && w.servedTimer > 0) && !w.claimedByStaff);

          if (candidates.length > 0) {
            candidates.sort((a, b) => {
              const aUrgent = a.w.waitSec >= 34 ? 1 : 0;
              const bUrgent = b.w.waitSec >= 34 ? 1 : 0;
              if (aUrgent !== bUrgent) return bUrgent - aUrgent;
              // Keep Seat #0 (Next Up) for the player unless urgent or it's the last free seat
              const aFront = a.idx === 0 ? 1 : 0;
              const bFront = b.idx === 0 ? 1 : 0;
              if (aFront !== bFront) return aFront - bFront;
              return b.w.waitSec - a.w.waitSec;
            });
            const picked = candidates[0];
            picked.w.claimedByStaff = role;
            const recipe = RECIPES[picked.w.cravingRecipeId] ?? RECIPES.vanilla_cupcake;
            const frostColor = FROSTINGS[recipe.defaultFrosting]?.color ?? recipe.batterColorMixed;
            task.seatIndex = picked.idx;
            task.recipeId = recipe.id;
            task.pastryColor = frostColor;
            task.progress = 0;
            task.stage = 'prepping';
          } else {
            task.cooldownSec = 1.2;
          }
        }
      } else if (task.stage === 'prepping') {
        const seatIdx = task.seatIndex;
        const occupant = seatIdx !== null ? this.waitingCustomers[seatIdx] : undefined;
        if (!occupant || (occupant.servedTimer && occupant.servedTimer > 0)) {
          task.stage = 'cooldown';
          task.seatIndex = null;
          task.progress = 0;
          task.cooldownSec = 0.9;
          continue;
        }
        actor.targetX = prepCfg.x;
        actor.targetY = 446;
        actor.station = prepCfg.station;
        actor.serviceTask = 'prepping';
        actor.servingSeatIndex = seatIdx;
        actor.carryingPastryColor = undefined;

        if (Math.abs(actor.x - prepCfg.x) < 30) {
          const prepRate = lv >= 4 ? 38 : lv === 3 ? 30 : lv === 2 ? 22 : 16;
          task.progress = Math.min(100, task.progress + prepRate * dt);
          actor.serviceProgress = Math.round(task.progress);
          if (task.progress >= 100) {
            task.stage = 'delivering';
            actor.serviceTask = 'delivering';
            actor.carryingPastryColor = task.pastryColor;
          }
        }
      } else if (task.stage === 'delivering') {
        const seatIdx = task.seatIndex;
        const occupant = seatIdx !== null ? this.waitingCustomers[seatIdx] : undefined;
        if (seatIdx === null || !occupant || (occupant.servedTimer && occupant.servedTimer > 0)) {
          task.stage = 'cooldown';
          task.seatIndex = null;
          task.progress = 0;
          task.cooldownSec = 0.8;
          actor.carryingPastryColor = undefined;
          actor.serviceTask = 'idle';
          continue;
        }
        const seatCenterX = 532 + seatIdx * 132;
        actor.targetX = Math.max(430, Math.min(1195, seatCenterX));
        actor.targetY = 446;
        actor.station = 'front_counter';
        actor.serviceTask = 'delivering';
        actor.serviceProgress = 100;
        actor.carryingPastryColor = task.pastryColor;
        actor.servingSeatIndex = seatIdx;

        if (Math.abs(actor.x - actor.targetX) < 18) {
          this.completeStaffLoungeOrder(role, actor, seatIdx, task.recipeId, task.pastryColor);
          actor.carryingPastryColor = undefined;
          actor.serviceTask = 'idle';
          actor.serviceProgress = 0;
          actor.servingSeatIndex = null;
          task.stage = 'cooldown';
          task.seatIndex = null;
          task.progress = 0;
          task.cooldownSec = lv >= 4 ? 2.6 : lv === 3 ? 3.4 : lv === 2 ? 4.2 : 5.0;
        }
      }
    }
  }

  private computeIngredientSlots(ids: IngredientId[]): Record<string, { x: number; y: number }> {
    const result: Record<string, { x: number; y: number }> = {};
    if (this.isPortrait) {
      ids.forEach((id, idx) => {
        result[id] = PORTRAIT_SLOTS[idx % PORTRAIT_SLOTS.length];
      });
      return result;
    }

    // Neatly format Dry Pantry ingredients onto the Left Tray and Fresh & Wet onto the Right Tray!
    const dry: IngredientId[] = [];
    const wet: IngredientId[] = [];
    for (const id of ids) {
      if (DRY_INGREDIENTS.includes(id)) {
        dry.push(id);
      } else {
        wet.push(id);
      }
    }
    // Rebalance if one side exceeds 4 items so every slot stays crisp & uncrowded
    while (wet.length > 4 && dry.length < 4) {
      const moved = wet.pop();
      if (moved) dry.push(moved);
    }
    while (dry.length > 4 && wet.length < 4) {
      const moved = dry.pop();
      if (moved) wet.push(moved);
    }

    dry.forEach((id, idx) => {
      result[id] = DESKTOP_LEFT_TRAY_SLOTS[idx % DESKTOP_LEFT_TRAY_SLOTS.length];
    });
    wet.forEach((id, idx) => {
      result[id] = DESKTOP_RIGHT_TRAY_SLOTS[idx % DESKTOP_RIGHT_TRAY_SLOTS.length];
    });
    return result;
  }

  private resetIngredients(): void {
    const recipe = this.getCurrentRecipe();
    // Show ONLY the active recipe's real baking ingredients neatly organized on the prep trays!
    // At Level 8+, include 1 extra pantry decoy so skilled bakers check the checklist!
    const ids: IngredientId[] = [...recipe.ingredients];
    const stage = this.order?.stageLevel ?? this.selectedStageLevel;
    if (stage >= 8 && ids.length < 8) {
      const allPool: IngredientId[] = [
        'flour',
        'eggs',
        'sugar',
        'milk',
        'butter',
        'cocoa',
        'vanilla',
        'baking_powder',
        'cream',
        'berries',
      ];
      const extras = allPool.filter((x) => !ids.includes(x));
      if (extras.length > 0) {
        ids.push(extras[Math.floor(Math.random() * extras.length)]);
      }
    }

    const posMap = this.computeIngredientSlots(ids);
    const whiskHome = this.isPortrait ? PORTRAIT_WHISK_HOME : WHISK_HOME;
    this.ingredientsAdded = [];
    this.ingredients = ids.map((id) => {
      const pos = posMap[id] ?? { x: 155, y: 462 };
      return {
        kind: 'ingredient',
        id,
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        vx: 0,
        vy: 0,
        tilt: 0,
        added: false,
      };
    });
    this.whiskDockedInBowl = false;
    this.whiskAutoMixSoundTimer = 0;
    this.whisk = {
      kind: 'whisk',
      id: 'whisk',
      x: whiskHome.x,
      y: whiskHome.y,
      homeX: whiskHome.x,
      homeY: whiskHome.y,
      vx: 0,
      vy: 0,
      tilt: 0.25,
    };
  }

  private syncIngredientHomesForOrientation(): void {
    const ids = this.ingredients.map((item) => item.id as IngredientId);
    const posMap = this.computeIngredientSlots(ids);
    const whiskHome = this.isPortrait ? PORTRAIT_WHISK_HOME : WHISK_HOME;
    for (const item of this.ingredients) {
      const pos = posMap[item.id] ?? { x: 155, y: 462 };
      item.homeX = pos.x;
      item.homeY = pos.y;
    }
    this.whisk.homeX = whiskHome.x;
    this.whisk.homeY = whiskHome.y;

    const panHome = this.isPortrait
      ? { x: 650, y: 632 }
      : this.bakeFinished
      ? { x: 1060, y: 535 }
      : { x: 215, y: 525 };
    this.ovenPan.homeX = panHome.x;
    this.ovenPan.homeY = panHome.y;
    if (!this.panInOven && this.activeDrag !== this.ovenPan) {
      this.ovenPan.x = panHome.x;
      this.ovenPan.y = panHome.y;
    }

    const bowlStart = this.isPortrait ? { x: 565, y: 300 } : { x: 340, y: 380 };
    this.pourBowl.homeX = bowlStart.x;
    this.pourBowl.homeY = bowlStart.y;
  }

  private getCurrentRecipe() {
    return RECIPES[this.order?.recipeId ?? this.selectedRecipeId];
  }

  private showTempHint(msg: string): void {
    this.customHint = msg;
    this.customHintTimer = 2.4;
    this.forceEmit = true;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private updateViewportCamera(): void {
    const cssW = this.cssW;
    const cssH = this.cssH;
    const prevPortrait = this.isPortrait;
    this.isPortrait = cssH > cssW * 1.05 || cssW < 680;

    if (!this.isPortrait) {
      // Laptop / Desktop Smart Safe-Area Framing:
      // Guarantees the cake/pastry, oven, bowl, and topping rack stay large, centered,
      // and 100% unobstructed between the top HUD bar and bottom workbench even on 1280x600 laptops!
      if (this.phase === 'DECORATE') {
        const topInset = 66;
        const bottomInset = 118;
        const leftInset = cssW >= 1040 ? 204 : 16;
        const rightInset = 18;
        const availW = Math.max(480, cssW - leftInset - rightInset);
        const availH = Math.max(250, cssH - topInset - bottomInset);
        this.viewScale = Math.min(availW / 890, availH / 508, 1.32);
        this.viewOffsetX = leftInset + availW * 0.5 - 781 * this.viewScale;
        this.viewOffsetY = topInset + availH * 0.5 - 368 * this.viewScale;
      } else if (this.phase === 'PREP_MIX' || this.phase === 'POUR' || this.phase === 'BAKE') {
        const topInset = 66;
        const bottomInset = this.phase === 'BAKE' ? 124 : 76;
        const availW = Math.max(480, cssW - 24);
        const availH = Math.max(250, cssH - topInset - bottomInset);
        this.viewScale = Math.min(availW / 1160, availH / 545, 1.25);
        this.viewOffsetX = cssW * 0.5 - 640 * this.viewScale;
        this.viewOffsetY = topInset + availH * 0.5 - 378 * this.viewScale;
      } else if (this.phase === 'ORDER' || this.phase === 'SERVE') {
        // Right-hand order/score card is ~460px wide; frame customer + served pastry cleanly on the left
        const rightCardW = Math.min(470, cssW * 0.44);
        const availW = Math.max(360, cssW - rightCardW - 24);
        const availH = Math.max(300, cssH - 72);
        this.viewScale = Math.min(availW / 560, availH / 560, cssW / VIRTUAL_W, cssH / VIRTUAL_H) * 1.06;
        this.viewScale = Math.min(this.viewScale, 1.28);
        this.viewOffsetX = 16 + availW * 0.5 - 345 * this.viewScale;
        this.viewOffsetY = 44 + availH * 0.5 - 415 * this.viewScale;
      } else {
        // HUB (Desktop): frame full cozy bakery floor, Waiting Lounge, chef, hero cake stand & Paw & Pet Patisserie cleanly with comfortable side breathing room
        const topInset = 44;
        const sidePad = 16;
        const availW = Math.max(480, cssW - sidePad * 2);
        const availH = Math.max(320, cssH - topInset);
        const scale = Math.min(availW / VIRTUAL_W, availH / (VIRTUAL_H - 36));
        this.viewScale = scale;
        this.viewOffsetX = (cssW - VIRTUAL_W * scale) * 0.5;
        this.viewOffsetY = topInset + (availH - (VIRTUAL_H - 36) * scale) * 0.5 - 18 * scale;
      }
    } else {
      // Mobile Portrait (360px–430px): dedicated portrait framing per zone (Pet Bar / Counter / Lounge)
      // synced two-way with swipe gestures & bottom segmented switcher, plus hero cooking station zoom
      if (this.phase === 'HUB') {
        const scaleByWidth = cssW / 415;
        const scaleByHeight = (cssH * 0.72) / VIRTUAL_H;
        this.viewScale = Math.min(cssW / 385, Math.max(scaleByWidth, scaleByHeight));
        const visibleW = cssW / this.viewScale;
        const minFocus = Math.min(VIRTUAL_W * 0.5, visibleW * 0.5);
        const maxFocus = Math.max(VIRTUAL_W * 0.5, VIRTUAL_W - visibleW * 0.5);
        this.hubFocusX = Math.max(minFocus, Math.min(maxFocus, this.hubFocusX));
        this.hubTargetFocusX = Math.max(minFocus, Math.min(maxFocus, this.hubTargetFocusX));
        this.viewOffsetX = cssW * 0.5 - this.hubFocusX * this.viewScale;
        // Anchor virtual y=0 (café awning) cleanly beneath the slim top HUD bar; seamless floor fills below
        this.viewOffsetY = Math.max(52, Math.min(72, cssH * 0.082));
      } else {
        let cx = 640;
        let cy = 420;
        let spanW = 490;
        let spanH = 490;
        let screenCenterY = cssH * 0.45;
        let usableRatio = 0.74;

        switch (this.phase) {
          case 'ORDER':
            cx = 325;
            cy = 345;
            spanW = 445;
            spanH = 430;
            screenCenterY = cssH * 0.255;
            usableRatio = 0.45;
            break;
          case 'PREP_MIX':
            cx = 640;
            cy = 436;
            spanW = 488;
            spanH = 492;
            screenCenterY = cssH * 0.455;
            usableRatio = 0.75;
            break;
          case 'POUR':
            cx = 650;
            cy = 418;
            spanW = 482;
            spanH = 458;
            screenCenterY = cssH * 0.455;
            usableRatio = 0.75;
            break;
          case 'BAKE':
            cx = 650;
            cy = 410;
            spanW = 492;
            spanH = 540;
            screenCenterY = cssH * 0.42;
            usableRatio = 0.70;
            break;
          case 'DECORATE':
            cx = TURNTABLE_CENTER.x;
            cy = TURNTABLE_CENTER.y;
            spanW = 418;
            spanH = 428;
            screenCenterY = cssH * 0.43;
            usableRatio = 0.71;
            break;
          case 'SERVE':
            cx = 345;
            cy = 435;
            spanW = 460;
            spanH = 475;
            screenCenterY = cssH * 0.265;
            usableRatio = 0.45;
            break;
        }

        const usableH = cssH * usableRatio;
        this.viewScale = Math.min((cssW * 0.95) / spanW, usableH / spanH);
        this.viewOffsetX = cssW * 0.5 - cx * this.viewScale;
        this.viewOffsetY = screenCenterY - cy * this.viewScale;
      }
    }

    if (prevPortrait !== this.isPortrait) {
      this.syncIngredientHomesForOrientation();
    }
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    this.updateViewportCamera();
  };

  private clientToVirtual(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: (localX - this.viewOffsetX) / this.viewScale,
      y: (localY - this.viewOffsetY) / this.viewScale,
    };
  }

  private getHubZoneFocusX(zone: HubZoneId): number {
    const targets: Record<HubZoneId, number> = {
      pets: 220,
      counter: 640,
      lounge: 1042,
    };
    return targets[zone];
  }

  private resolveNearestHubZone(focusX: number): HubZoneId {
    if (focusX < 430) return 'pets';
    if (focusX > 840) return 'lounge';
    return 'counter';
  }

  public setHubCameraZone(zone: HubZoneId): void {
    const changed = this.activeHubZone !== zone;
    this.activeHubZone = zone;
    this.hubTargetFocusX = this.getHubZoneFocusX(zone);
    if (this.isPortrait && this.phase === 'HUB') {
      const visibleW = this.cssW / Math.max(0.01, this.viewScale);
      const minFocus = Math.min(VIRTUAL_W * 0.5, visibleW * 0.5);
      const maxFocus = Math.max(VIRTUAL_W * 0.5, VIRTUAL_W - visibleW * 0.5);
      this.hubTargetFocusX = Math.max(minFocus, Math.min(maxFocus, this.hubTargetFocusX));
    }
    if (changed) {
      this.emitSnapshot(true);
    }
  }

  private handleHubTap(pt: { x: number; y: number }): void {
    // 1. Hero Showcase Cake Stand (anchored on the right-side Oak & Marble Pastry Display Table)
    if (Math.hypot(pt.x - 1018, pt.y - 498) < 88) {
      const combo = this.tryAcquirePropTap();
      if (combo === 0) return;
      this.propBounce.cake = 1;
      if (combo >= 2) sound.playComboChime(combo);
      else sound.playToppingPop();
      triggerHaptic('light');
      this.spawnSparkleBurst(1018, 456, 10, '#FCD34D');
      this.spawnSceneBubble(
        1018,
        396,
        combo >= 3 ? `Sweet combo ×${combo}!` : 'Freshly frosted!',
        'happy',
        2.2
      );
      return;
    }
    // (Call Order phone UI stays strictly in the HUD/toast layer — never projected onto the floor canvas)
    // 3. Interactive Staff Sprites (Chef Fafa, Nora, Leo, Henri, Maya — checked before stall body so Maya responds to taps!)
    for (let i = this.kitchenActors.length - 1; i >= 0; i--) {
      const actor = this.kitchenActors[i];
      if (Math.abs(pt.x - actor.x) <= 42 && pt.y >= 306 && pt.y <= 446) {
        const combo = this.tryAcquirePropTap();
        if (combo === 0) return;
        this.actorBounce[actor.id] = 1;
        if (combo >= 2) sound.playComboChime(combo);
        else sound.playToppingPop();
        triggerHaptic('light');
        this.spawnSparkleBurst(
          actor.x,
          355,
          8,
          actor.id === 'pet_attendant' ? '#D4A853' : '#FDE68A'
        );
        const greetings: Record<string, string[]> = {
          head_chef: ['Ready to bake!', 'Fresh out of the oven!', 'Chef Fafa at your service!'],
          assistant_baker: ['Whisking smoothly!', 'Oven temp is cozy!', 'Batter is silky!'],
          salesman: ['Welcome to Fafa Bakery!', 'Warm smiles all day!', 'Fresh pastries ahead!'],
          shift_manager: ['5★ service today!', 'Team is running great!', 'Tips are climbing!'],
          pet_attendant: ['Good boy treats ready!', 'Paws & whiskers welcome!', 'Fresh pet biscuits!'],
        };
        const lines = greetings[actor.id] ?? ['Welcome in!'];
        const pick = lines[Math.floor(Math.random() * lines.length)];
        this.spawnSceneBubble(
          actor.x,
          290,
          pick,
          actor.id === 'pet_attendant' ? 'pet' : 'happy',
          2.4
        );
        return;
      }
    }
    // 4. Paw & Pet Patisserie Stall (left side under arched window)
    if (pt.x >= 96 && pt.x <= 340 && pt.y >= 306 && pt.y <= 602) {
      const combo = this.tryAcquirePropTap();
      if (combo === 0) return;
      this.propBounce.petStall = 1;
      if (combo >= 2) sound.playComboChime(combo);
      else sound.playCatchGood();
      triggerHaptic('light');
      this.spawnSparkleBurst(220, 434, 10, '#D4A853');
      this.spawnSceneBubble(
        220,
        316,
        this.petOrders.length > 0
          ? `${this.petOrders[0].petName} wants a treat!`
          : '100% Pet-Safe Treats!',
        'pet',
        2.4
      );
      return;
    }
    // 5. Wooden Wall Shelf & Ceramic Canisters / Glass Cloche
    if (pt.x >= 870 && pt.x <= 1212 && pt.y >= 92 && pt.y <= 216) {
      const combo = this.tryAcquirePropTap();
      if (combo === 0) return;
      this.propBounce.shelf = 1;
      if (combo >= 2) sound.playComboChime(combo);
      else sound.playGlassPop();
      triggerHaptic('light');
      this.spawnSparkleBurst(Math.max(915, Math.min(1170, pt.x)), 152, 9, '#FDE68A');
      this.spawnSceneBubble(1040, 102, 'Sugar, vanilla & spice!', 'warm', 2.2);
      return;
    }
    // 6. Arched Bakery Window — Cycles Live Weather & Time of Day!
    if (pt.x >= 112 && pt.x <= 368 && pt.y >= 58 && pt.y <= 304) {
      const combo = this.tryAcquirePropTap();
      if (combo === 0) return;
      this.propBounce.window = 1;
      const curMood = this.save.moodTime ?? 'sunny_morning';
      const nextIdx = (MOOD_TIME_ORDER.indexOf(curMood) + 1) % MOOD_TIME_ORDER.length;
      const nextMood = MOOD_TIME_ORDER[nextIdx];
      this.save = { ...this.save, moodTime: nextMood };
      this.onSaveChange(this.save);
      sound.playWindowChime();
      triggerHaptic('light');
      const moodMeta: Record<string, { label: string; color: string }> = {
        sunny_morning: { label: 'Sunny Morning!', color: '#FCD34D' },
        golden_evening: { label: 'Golden Evening!', color: '#FB923C' },
        cozy_rainy: { label: 'Cozy Rainy Day!', color: '#93C5FD' },
      };
      const info = moodMeta[nextMood] ?? { label: 'Fresh Breeze!', color: '#FCD34D' };
      this.spawnSparkleBurst(240, 175, 11, info.color);
      this.spawnSceneBubble(240, 96, info.label, 'warm', 2.4);
      this.emitSnapshot(true);
      return;
    }
    // 7. Waiting Lounge Booths & Seated Customers
    if (pt.x >= 466 && pt.x <= 1258 && pt.y >= 264 && pt.y <= 388) {
      const combo = this.tryAcquirePropTap();
      if (combo === 0) return;
      const seatIdx = Math.max(0, Math.min(5, Math.floor((pt.x - 466) / 132)));
      const seatCenterX = 532 + seatIdx * 132;
      const occupant = this.waitingCustomers[seatIdx];
      this.propBounce.booth = 1;
      this.propBounce.boothSeatIdx = seatIdx;
      if (combo >= 2) sound.playComboChime(combo);
      else sound.playBoothPop();
      triggerHaptic('light');
      this.spawnSparkleBurst(seatCenterX, 326, 8, occupant?.isVip ? '#FACC15' : '#F9A8D4');
      if (occupant) {
        const isUrgent = occupant.waitSec >= 42;
        const line = isUrgent
          ? 'In a little hurry!'
          : occupant.isVip
          ? 'VIP dessert please! ★'
          : seatIdx === 0
          ? 'Ready to order next!'
          : 'Smells so good here!';
        this.spawnSceneBubble(
          seatCenterX,
          262,
          line,
          isUrgent ? 'urgent' : occupant.isVip ? 'happy' : 'warm',
          2.4
        );
      } else {
        this.spawnSceneBubble(seatCenterX, 272, 'Cozy booth ready!', 'warm', 1.9);
      }
      return;
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    sound.unlock();
    voice.unlock();
    if (this.isPaused || this.grabMiniGamePending) return;
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.pointerDown = true;

    if (this.phase === 'HUB') {
      this.hubPanning = true;
      this.hubPanMoved = false;
      this.hubPanLockedAxis = 'none';
      this.hubPanStartClientX = e.clientX;
      this.hubPanStartClientY = e.clientY;
      this.hubPanStartFocusX = this.hubFocusX;
      this.hubPanLastClientX = e.clientX;
      this.hubPanLastTime = performance.now();
      this.hubPanVelocityX = 0;
      this.hubPendingTapPt = pt;
      return;
    }

    if (this.phase === 'PREP_MIX') {
      const recipe = this.getCurrentRecipe();
      const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));

      // Check whisk hit first if all ingredients are added
      if (allAdded && Math.hypot(pt.x - this.whisk.x, pt.y - this.whisk.y) < 75) {
        this.activeDrag = this.whisk;
        this.prevWhiskAngle = Math.atan2(pt.y - BOWL_CENTER.y, pt.x - BOWL_CENTER.x);
        sound.playPickup();
        return;
      }

      // Check ingredients
      for (const item of this.ingredients) {
        const id = item.id as IngredientId;
        if (this.ingredientsAdded.includes(id)) continue;
        if (Math.hypot(pt.x - item.x, pt.y - item.y) < 58) {
          this.activeDrag = item;
          sound.playPickup();
          return;
        }
      }

      // Also allow grabbing electric mixer directly if clicked near it even before all added (show friendly hint)
      if (!allAdded && Math.hypot(pt.x - this.whisk.x, pt.y - this.whisk.y) < 72) {
        this.showTempHint('Add all highlighted ingredients to the bowl before mixing!');
        sound.playClick();
      }
    } else if (this.phase === 'POUR') {
      if (Math.hypot(pt.x - this.pourBowl.x, pt.y - this.pourBowl.y) < 115) {
        this.activeDrag = this.pourBowl;
        sound.playPickup();
      }
    } else if (this.phase === 'BAKE') {
      // 1. Check Temperature Dial click
      if (Math.hypot(pt.x - OVEN_DIAL.x, pt.y - OVEN_DIAL.y) < OVEN_DIAL.r + 24) {
        if (!this.bakeFinished) {
          const cycle: Array<0 | 160 | 180 | 200> = [0, 160, 180, 200];
          const nextIdx = (cycle.indexOf(this.ovenTemp) + 1) % cycle.length;
          this.setOvenTemperature(cycle[nextIdx]);
        }
        return;
      }

      // 2. Check Oven Door / Handle click
      const inClosedDoor =
        this.ovenDoorClosed &&
        pt.x >= OVEN_CHAMBER.x - 10 &&
        pt.x <= OVEN_CHAMBER.x + OVEN_CHAMBER.w + 10 &&
        pt.y >= OVEN_CHAMBER.y &&
        pt.y <= OVEN_CHAMBER.y + OVEN_CHAMBER.h;
      const inOpenDoorHandle =
        !this.ovenDoorClosed &&
        pt.x >= OVEN_CHAMBER.x - 20 &&
        pt.x <= OVEN_CHAMBER.x + OVEN_CHAMBER.w + 20 &&
        pt.y >= OVEN_CHAMBER.y + OVEN_CHAMBER.h - 5 &&
        pt.y <= OVEN_CHAMBER.y + OVEN_CHAMBER.h + 80;

      if (inClosedDoor || inOpenDoorHandle) {
        this.toggleOvenDoor();
        return;
      }

      // 3. Check Pan drag (allowed even after pull-out so you can put it back in the oven anytime!)
      if (!this.panInOven) {
        if (Math.hypot(pt.x - this.ovenPan.x, pt.y - this.ovenPan.y) < 120) {
          this.activeDrag = this.ovenPan;
          sound.playClick();
        }
      }
    } else if (this.phase === 'DECORATE') {
      // 1. Check topping ramekins on right tray (supports BOTH tap-to-select AND drag-and-drop!)
      for (let i = 0; i < TOPPING_ORDER.length; i++) {
        const pos = getToppingTrayPos(i);
        if (Math.hypot(pt.x - pos.x, pt.y - pos.y) < 46) {
          const picked = TOPPING_ORDER[i];
          this.activeTool = 'topping';
          this.selectedTopping = picked;
          this.draggingTopping = {
            id: picked,
            x: pt.x,
            y: pt.y,
          };
          sound.playClick();
          this.emitSnapshot(true);
          return;
        }
      }

      // 2. Tap on pastry: either place selected topping OR pipe frosting!
      const recipe = this.getCurrentRecipe();
      const { lx, ly } = this.screenToDecorLocal(pt.x, pt.y);
      if (isLocalPointOnPastry(recipe, lx, ly, 8)) {
        if (this.activeTool === 'topping' && this.selectedTopping) {
          this.placeToppingAtScreenPoint(this.selectedTopping, pt.x, pt.y);
          this.lastScatterPt = { x: pt.x, y: pt.y };
        } else if (this.activeTool === 'pipe') {
          this.currentStrokeCount = 0;
          this.lastPipeLocal = null;
          this.pipeAtScreenPoint(pt.x, pt.y);
        }
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isPaused || this.grabMiniGamePending) return;
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    const dx = pt.x - this.pointerX;
    const dy = pt.y - this.pointerY;
    this.pointerX = pt.x;
    this.pointerY = pt.y;

    if (!this.pointerDown) return;

    if (this.phase === 'HUB' && this.hubPanning) {
      const deltaClientX = e.clientX - this.hubPanStartClientX;
      const deltaClientY = e.clientY - this.hubPanStartClientY;

      // Disambiguate horizontal swipe vs vertical gesture cleanly to prevent accidental scroll/tap conflicts
      if (this.hubPanLockedAxis === 'none') {
        if (Math.abs(deltaClientX) > 10 && Math.abs(deltaClientX) > Math.abs(deltaClientY) * 1.2) {
          this.hubPanLockedAxis = 'x';
          this.hubPanMoved = true;
        } else if (Math.abs(deltaClientY) > 14 && Math.abs(deltaClientY) > Math.abs(deltaClientX) * 1.2) {
          this.hubPanLockedAxis = 'y';
          this.hubPanMoved = true;
        }
      }

      if (this.hubPanLockedAxis === 'x') {
        const now = performance.now();
        const dtMs = Math.max(8, now - this.hubPanLastTime);
        this.hubPanVelocityX = (e.clientX - this.hubPanLastClientX) / dtMs; // px/ms
        this.hubPanLastClientX = e.clientX;
        this.hubPanLastTime = now;

        if (this.isPortrait) {
          const visibleW = this.cssW / Math.max(0.01, this.viewScale);
          const minFocus = Math.min(VIRTUAL_W * 0.5, visibleW * 0.5);
          const maxFocus = Math.max(VIRTUAL_W * 0.5, VIRTUAL_W - visibleW * 0.5);
          const nextFocus =
            this.hubPanStartFocusX - deltaClientX / Math.max(0.01, this.viewScale);
          const clamped = Math.max(minFocus, Math.min(maxFocus, nextFocus));
          this.hubFocusX = clamped;
          this.hubTargetFocusX = clamped;
          this.viewOffsetX = this.cssW * 0.5 - this.hubFocusX * this.viewScale;

          const liveZone = this.resolveNearestHubZone(clamped);
          if (liveZone !== this.activeHubZone) {
            this.activeHubZone = liveZone;
            this.emitSnapshot(true);
          }
        }
      }
      return;
    }

    if (this.phase === 'PREP_MIX' && this.activeDrag) {
      if (this.activeDrag.kind === 'ingredient') {
        this.activeDrag.x = pt.x;
        this.activeDrag.y = pt.y;
        this.activeDrag.tilt = Math.max(-0.55, Math.min(0.55, dx * 0.025));

        // Tilt gently toward bowl when hovering over it
        const distToBowl = Math.hypot(pt.x - BOWL_CENTER.x, pt.y - (BOWL_CENTER.y - 35));
        if (distToBowl < 155) {
          this.activeDrag.tilt = pt.x < BOWL_CENTER.x ? 0.58 : -0.58;
        }
      } else if (this.activeDrag.kind === 'whisk') {
        // Clamp whisk comfortably around the bowl workspace
        this.activeDrag.x = pt.x;
        this.activeDrag.y = pt.y;
        this.activeDrag.tilt = Math.max(-0.45, Math.min(0.45, -dx * 0.02));

        // Automatic electric mixing runs continuously in update(dt) while inside bowl;
        // swirling manually adds an extra responsive boost on top!
        if (this.isWhiskInsideBowl(pt.x, pt.y)) {
          const angle = Math.atan2(pt.y - BOWL_CENTER.y, pt.x - BOWL_CENTER.x);
          let deltaA = 0;
          if (this.prevWhiskAngle !== null) {
            deltaA = angle - this.prevWhiskAngle;
            if (deltaA > Math.PI) deltaA -= Math.PI * 2;
            if (deltaA < -Math.PI) deltaA += Math.PI * 2;
          }
          this.prevWhiskAngle = angle;

          const linearMove = Math.hypot(dx, dy);
          const circularBoost = Math.abs(deltaA) * 20;
          const linearFallback = linearMove * 0.08;
          const speedMult = this.getMixerSpeedMultiplier();
          const bonusEffort = (circularBoost + linearFallback) * 0.09 * speedMult;
          if (bonusEffort > 0.06 && this.smoothness < 100) {
            this.applyMixEffort(
              bonusEffort,
              deltaA,
              false,
              Math.min(1, linearMove / 22),
              pt.x,
              pt.y + 18
            );
          }
        }
      }
    } else if (this.phase === 'POUR' && this.activeDrag?.kind === 'bowl') {
      this.pourBowl.x = Math.max(180, Math.min(920, pt.x));
      this.pourBowl.y = Math.max(145, Math.min(520, pt.y));
    } else if (this.phase === 'BAKE' && this.activeDrag?.kind === 'pan') {
      this.ovenPan.x = pt.x;
      this.ovenPan.y = pt.y;
    } else if (this.phase === 'DECORATE') {
      if (this.draggingTopping) {
        this.draggingTopping.x = pt.x;
        this.draggingTopping.y = pt.y;
      } else if (this.activeTool === 'pipe') {
        this.pipeAtScreenPoint(pt.x, pt.y);
      } else if (
        this.activeTool === 'topping' &&
        (this.selectedTopping === 'sprinkles' || this.selectedTopping === 'choco_chips')
      ) {
        // Smooth drag-to-scatter sprinkles & chocolate chips across exact pastry silhouettes!
        const recipe = this.getCurrentRecipe();
        const { lx, ly } = this.screenToDecorLocal(pt.x, pt.y);
        if (isLocalPointOnPastry(recipe, lx, ly, 4)) {
          const moved = this.lastScatterPt
            ? Math.hypot(pt.x - this.lastScatterPt.x, pt.y - this.lastScatterPt.y)
            : 999;
          if (moved >= 38) {
            this.placeToppingAtScreenPoint(this.selectedTopping, pt.x, pt.y);
            this.lastScatterPt = { x: pt.x, y: pt.y };
          }
        }
      }
    }
  };

  private handlePointerUp = (): void => {
    this.pointerDown = false;

    if (this.phase === 'HUB' && this.hubPanning) {
      const shouldTap = !this.hubPanMoved && this.hubPendingTapPt;
      const tapPt = this.hubPendingTapPt;
      const wasHorizontal = this.hubPanLockedAxis === 'x';
      const totalSwipeDx = this.hubPanLastClientX - this.hubPanStartClientX;
      const velocityX = this.hubPanVelocityX;

      this.hubPanning = false;
      this.hubPanMoved = false;
      this.hubPanLockedAxis = 'none';
      this.hubPendingTapPt = null;

      if (wasHorizontal) {
        // Two-way velocity + threshold snap across the 3 zones: ['pets', 'counter', 'lounge']
        const order: HubZoneId[] = ['pets', 'counter', 'lounge'];
        const startZone = this.resolveNearestHubZone(this.hubPanStartFocusX);
        const startIdx = order.indexOf(startZone);
        let snappedZone: HubZoneId = this.resolveNearestHubZone(this.hubFocusX);

        if (totalSwipeDx > 48 || velocityX > 0.35) {
          // Swiped right -> reveal left zone (Lounge -> Counter -> Pet Bar)
          snappedZone = order[Math.max(0, startIdx - 1)];
        } else if (totalSwipeDx < -48 || velocityX < -0.35) {
          // Swiped left -> reveal right zone (Pet Bar -> Counter -> Lounge)
          snappedZone = order[Math.min(order.length - 1, startIdx + 1)];
        }
        this.setHubCameraZone(snappedZone);
        return;
      }

      if (shouldTap && tapPt) {
        this.handleHubTap(tapPt);
      }
      return;
    }

    if (this.phase === 'PREP_MIX' && this.activeDrag) {
      if (this.activeDrag.kind === 'ingredient') {
        const id = this.activeDrag.id as IngredientId;
        const dist = Math.hypot(
          this.activeDrag.x - BOWL_CENTER.x,
          this.activeDrag.y - (BOWL_CENTER.y - 25)
        );
        if (dist < 170) {
          this.tryAddIngredient(id, this.activeDrag.x, this.activeDrag.y);
        }
      } else if (this.activeDrag.kind === 'whisk') {
        const recipe = this.getCurrentRecipe();
        const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
        if (allAdded && this.smoothness < 100 && this.isWhiskInsideBowl(this.whisk.x, this.whisk.y)) {
          // Stay docked in the bowl & auto-mix like a real electric egg beater!
          this.whiskDockedInBowl = true;
        } else {
          this.whiskDockedInBowl = false;
        }
      }
      this.activeDrag = null;
      this.prevWhiskAngle = null;
    } else if (this.phase === 'POUR' && this.activeDrag) {
      this.activeDrag = null;
      this.isPouringBatter = false;
    } else if (this.phase === 'BAKE' && this.activeDrag?.kind === 'pan') {
      const inOvenZone =
        this.ovenPan.x > OVEN_CHAMBER.x - 20 &&
        this.ovenPan.x < OVEN_CHAMBER.x + OVEN_CHAMBER.w + 20 &&
        this.ovenPan.y > OVEN_CHAMBER.y - 10 &&
        this.ovenPan.y < OVEN_CHAMBER.y + OVEN_CHAMBER.h + 45;

      if (inOvenZone && !this.ovenDoorClosed) {
        this.panInOven = true;
        this.bakeFinished = false;
        sound.playRackClink();
        this.spawnSparkleBurst(OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2, OVEN_CHAMBER.y + 150, 10, '#FDE68A');
        this.showTempHint('Pan is inside! Now close the oven door to start baking.');
        this.emitSnapshot(true);
      }
      this.activeDrag = null;
    } else if (this.phase === 'DECORATE') {
      if (this.draggingTopping) {
        const recipe = this.getCurrentRecipe();
        const { lx, ly } = this.screenToDecorLocal(this.draggingTopping.x, this.draggingTopping.y);
        if (isLocalPointOnPastry(recipe, lx, ly, 10)) {
          this.placeToppingAtScreenPoint(
            this.draggingTopping.id,
            this.draggingTopping.x,
            this.draggingTopping.y
          );
        }
        this.draggingTopping = null;
      } else if (this.currentStrokeCount > 0) {
        this.frostingStrokeSizes.push(this.currentStrokeCount);
        this.decorUndoStack.push('stroke');
        this.currentStrokeCount = 0;
        this.lastPipeLocal = null;
        this.emitSnapshot(true);
      }
      this.lastScatterPt = null;
    }
  };

  private placeToppingAtScreenPoint(id: ToppingId, sx: number, sy: number): void {
    const { lx, ly } = this.screenToDecorLocal(sx, sy);

    this.placedToppings.push({
      id,
      lx,
      ly,
      rot: (Math.random() - 0.5) * 0.42,
      scale: 1.08,
      seed: Math.random(),
    });
    this.decorUndoStack.push('topping');
    if (id === 'sprinkles' || id === 'choco_chips') {
      sound.playSprinkleBurst();
      const palette =
        id === 'sprinkles'
          ? ['#F43F5E', '#F59E0B', '#10B981', '#3B82F6', '#EC4899']
          : ['#5D3525', '#84503B', '#D9A066'];
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 95;
        this.particles.push({
          x: sx + (Math.random() - 0.5) * 18,
          y: sy + (Math.random() - 0.5) * 18,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          size: 4 + Math.random() * 4,
          color: palette[i % palette.length],
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          gravity: 160,
          shape: i % 2 === 0 ? 'confetti' : 'sparkle',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else {
      sound.playToppingPop();
      this.spawnSparkleBurst(sx, sy, 9, '#FFF8EE');
    }
    this.emitSnapshot(true);
  }

  private tryAddIngredient(id: IngredientId, dropX: number, dropY: number): void {
    const recipe = this.getCurrentRecipe();
    if (!recipe.ingredients.includes(id)) {
      this.showTempHint(`${INGREDIENTS[id].name} is not in the ${recipe.name} recipe.`);
      sound.playClick();
      return;
    }
    if (this.ingredientsAdded.includes(id)) return;

    this.ingredientsAdded.push(id);

    if (id === 'eggs') {
      sound.playEggCrack();
      this.eggCrackEffect = {
        active: true,
        progress: 0,
        x: BOWL_CENTER.x,
        y: BOWL_CENTER.y - 82,
      };
      // Crisp eggshell shards
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: BOWL_CENTER.x + (Math.random() - 0.5) * 30,
          y: BOWL_CENTER.y - 75,
          vx: (Math.random() - 0.5) * 180,
          vy: -40 - Math.random() * 110,
          size: 5 + Math.random() * 4,
          color: '#F5D5AE',
          alpha: 1,
          life: 0,
          maxLife: 0.55,
          gravity: 420,
          shape: 'shell',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else if (id === 'milk') {
      sound.playMilkPour();
      this.pourStreamEffect = {
        active: true,
        color: '#F7FBFF',
        x: dropX,
        y: dropY,
        timer: 0.45,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FFFFFF', 14);
    } else if (id === 'flour') {
      sound.playFlourPoof();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#FFFDF8', 20);
    } else if (id === 'cocoa') {
      sound.playCocoaScoop();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#6B402C', 20);
    } else if (id === 'sugar') {
      sound.playSugarPour();
      this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 10, 16, '#FFFFFF');
    } else if (id === 'butter') {
      sound.playButterPlop();
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FCE38A', 12);
    } else if (id === 'vanilla') {
      sound.playVanillaDrop();
      this.pourStreamEffect = {
        active: true,
        color: '#7A3E18',
        x: dropX,
        y: dropY,
        timer: 0.38,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#B4692B', 10);
    } else if (id === 'baking_powder') {
      sound.playPowderScoop();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#FFFFFF', 18);
    } else if (id === 'cream') {
      sound.playCreamPour();
      this.pourStreamEffect = {
        active: true,
        color: '#FFF9EC',
        x: dropX,
        y: dropY,
        timer: 0.48,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FFF8E6', 14);
    } else if (id === 'berries') {
      sound.playBerryDrop();
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#D62849', 10);
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#3B4F9E', 8);
    }

    const allNowAdded = recipe.ingredients.every((req) => this.ingredientsAdded.includes(req));
    if (allNowAdded) {
      this.spawnSparkleBurst(this.whisk.homeX, this.whisk.homeY, 14, '#F472B6');
    }
    this.emitSnapshot(true);
  }

  private pipeAtScreenPoint(px: number, py: number): void {
    const recipe = this.getCurrentRecipe();
    const { lx, ly } = this.screenToDecorLocal(px, py);
    if (!isLocalPointOnPastry(recipe, lx, ly, 6)) {
      this.lastPipeLocal = null;
      return;
    }

    const f = FROSTINGS[this.selectedFrosting];
    const spacing = this.pipeBrushSize === 'wide' ? 7 : 5.5;

    if (!this.lastPipeLocal) {
      this.addFrostingDot(lx, ly, f);
      this.lastPipeLocal = { lx, ly };
      sound.playPipeFrosting();
      return;
    }

    const d = Math.hypot(lx - this.lastPipeLocal.lx, ly - this.lastPipeLocal.ly);
    if (d < spacing) return;

    const steps = Math.min(24, Math.floor(d / spacing));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const nx = this.lastPipeLocal.lx + (lx - this.lastPipeLocal.lx) * t;
      const ny = this.lastPipeLocal.ly + (ly - this.lastPipeLocal.ly) * t;
      if (isLocalPointOnPastry(recipe, nx, ny, 4)) {
        this.addFrostingDot(nx, ny, f);
      }
    }
    this.lastPipeLocal = { lx, ly };
    if (this.currentStrokeCount % 5 === 0) {
      this.spawnSparkleBurst(px, py, 3, f.highlight);
    }
    // Occasional funny recoverable Icing Slip Oops moment!
    if (
      !this.oopsTriggeredThisOrder &&
      !this.activeOops &&
      this.frostingDots.length > 26 &&
      Math.random() < 0.012
    ) {
      this.oopsTriggeredThisOrder = true;
      this.activeOops = {
        id: 'icing_slip',
        title: 'Oops! Icing Slip!',
        subtitle: 'Your piping bag hiccuped a silly frosting wobble—easy fix!',
        buttonLabel: 'Smooth It Out (+8c)',
      };
      sound.playOopsSplash();
      this.spawnSplash(px, py, f.color, 14);
      this.forceEmit = true;
    }
    sound.playPipeFrosting();
  }

  private addFrostingDot(lx: number, ly: number, f: (typeof FROSTINGS)[FrostingId]): void {
    if (this.frostingDots.length > 1800) {
      this.frostingDots.shift();
    }
    const kind = getPastryVisualKind(this.getCurrentRecipe());
    const baseRadius =
      kind === 'croissants'
        ? this.pipeBrushSize === 'wide'
          ? 12
          : 8
        : kind === 'cookies' || kind === 'cupcakes'
        ? this.pipeBrushSize === 'wide'
          ? 16
          : 10
        : this.pipeBrushSize === 'wide'
        ? 22
        : 13;
    const turntableLv = this.save.upgrades.turntableLevel ?? 1;
    const glideMult = turntableLv >= 3 ? 1.18 : 1.0;
    this.frostingDots.push({
      lx,
      ly,
      color: f.color,
      highlight: f.highlight,
      shadow: f.shadow,
      radius: Math.round(baseRadius * glideMult),
      frostingId: f.id,
    });
    this.currentStrokeCount++;
  }

  // ===========================================================================
  // 60FPS MAIN LOOP
  // ===========================================================================
  private startLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTimestamp = performance.now();
    const step = (now: number) => {
      if (this.destroyed) {
        this.rafId = null;
        return;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      const dt = Number.isFinite(rawDt) ? Math.max(0, Math.min(0.05, rawDt)) : 0;
      this.lastTimestamp = now;
      this.update(dt);
      this.draw();
      if (!this.destroyed) {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    if (this.isPaused) {
      if (this.forceEmit) {
        this.emitSnapshot(false);
      }
      return;
    }
    this.time += dt;

    if (this.customHintTimer > 0) {
      this.customHintTimer -= dt;
      if (this.customHintTimer <= 0) {
        this.customHint = '';
        this.forceEmit = true;
      }
    }

    // Smoothly drain post-call grace buffer (pauses lounge/pet patience briefly for fairness)
    if (this.callGraceBufferSec > 0 && this.phase !== 'SERVE') {
      this.callGraceBufferSec = Math.max(0, this.callGraceBufferSec - dt);
      const wholeGrace = Math.ceil(this.callGraceBufferSec);
      if (wholeGrace !== this.lastGraceDisplaySec) {
        this.lastGraceDisplaySec = wholeGrace;
        this.forceEmit = true;
      }
    }

    const loungePatienceMult = this.getLoungePatienceRate();

    // Tick down happy served-table timers & increment waiting lounge timers
    let hadUrgentChange = false;
    let spawnedUrgentBubble = false;
    for (let i = 0; i < this.waitingCustomers.length; i++) {
      const w = this.waitingCustomers[i];
      if (w.servedTimer && w.servedTimer > 0) {
        w.servedTimer = Math.max(0, w.servedTimer - dt);
        if (w.servedTimer <= 0) {
          this.replaceSeatedCustomerAt(i);
          hadUrgentChange = true;
        }
        continue;
      }
      if (this.phase !== 'SERVE' && loungePatienceMult > 0) {
        const wasUrgent = w.waitSec >= 42;
        w.waitSec += dt * loungePatienceMult;
        if (!wasUrgent && w.waitSec >= 42) {
          hadUrgentChange = true;
          const alreadyHasUrgentBubble = this.sceneBubbles.some((b) => b.tone === 'urgent');
          if (this.phase === 'HUB' && !spawnedUrgentBubble && !alreadyHasUrgentBubble) {
            spawnedUrgentBubble = true;
            this.spawnSceneBubble(532 + i * 132, 224, 'Waiting a while! ⏱', 'urgent', 2.6);
          }
        }
      }
    }
    if (hadUrgentChange) {
      this.forceEmit = true;
    }

    // Smoothly decay interactive prop & character tap bounce springs + speech bubbles
    if (this.propBounce.cake > 0) this.propBounce.cake = Math.max(0, this.propBounce.cake - dt * 3.6);
    if (this.propBounce.phone > 0) this.propBounce.phone = Math.max(0, this.propBounce.phone - dt * 4.2);
    if (this.propBounce.petStall > 0) {
      this.propBounce.petStall = Math.max(0, this.propBounce.petStall - dt * 3.8);
    }
    if (this.propBounce.shelf > 0) this.propBounce.shelf = Math.max(0, this.propBounce.shelf - dt * 3.4);
    if (this.propBounce.window > 0) this.propBounce.window = Math.max(0, this.propBounce.window - dt * 2.6);
    if (this.propBounce.booth > 0) {
      this.propBounce.booth = Math.max(0, this.propBounce.booth - dt * 3.6);
      if (this.propBounce.booth === 0) this.propBounce.boothSeatIdx = -1;
    }
    for (const key of Object.keys(this.actorBounce)) {
      const next = Math.max(0, this.actorBounce[key] - dt * 3.8);
      if (next <= 0) {
        delete this.actorBounce[key];
      } else {
        this.actorBounce[key] = next;
      }
    }
    for (let i = this.sceneBubbles.length - 1; i >= 0; i--) {
      this.sceneBubbles[i].life += dt;
      if (this.sceneBubbles[i].life >= this.sceneBubbles[i].maxLife) {
        this.sceneBubbles.splice(i, 1);
      }
    }

    // Periodic idle team cheer & seated customer lounge life bubbles in HUB
    if (this.phase === 'HUB' && !this.incomingCall && !this.isPaused) {
      this.idleCheerTimer -= dt;
      if (this.idleCheerTimer <= 0) {
        this.idleCheerTimer = 7.5 + Math.random() * 4.0;
        if (this.sceneBubbles.length === 0) {
          const pickCustomer =
            this.waitingCustomers.length > 0 && Math.random() < 0.42;
          if (pickCustomer) {
            const seatIdx = Math.floor(Math.random() * Math.min(6, this.waitingCustomers.length));
            const guest = this.waitingCustomers[seatIdx];
            const seatCenterX = 532 + seatIdx * 132;
            const isUrgent = guest.waitSec >= 42;
            const loungeLines = isUrgent
              ? ['Getting hungry!', 'Hope it is my turn soon!']
              : guest.isVip
              ? ['Love this bakery! ★', 'Save a golden slice!']
              : ['Mmm, smells heavenly!', 'Such a cozy bakery!', 'Fresh tea & cake time!'];
            this.propBounce.booth = 0.65;
            this.propBounce.boothSeatIdx = seatIdx;
            this.spawnSceneBubble(
              seatCenterX,
              224,
              loungeLines[Math.floor(Math.random() * loungeLines.length)],
              isUrgent ? 'urgent' : guest.isVip ? 'happy' : 'warm',
              2.6
            );
          } else if (this.kitchenActors.length > 0) {
            const actor =
              this.kitchenActors[Math.floor(Math.random() * this.kitchenActors.length)];
            const cheers: Record<string, string[]> = {
              head_chef: ['Oven is warm & ready!', 'Let’s bake magic!', 'Fresh bakes all day!'],
              assistant_baker: ['Whisks ready!', 'Dough is rising nicely!'],
              salesman: ['Welcome to Fafa Bakery!', 'Service with a smile!'],
              shift_manager: ['Great rhythm team!', 'Keep those 5★ coming!'],
              pet_attendant: ['Paws & treats ready!', 'Pet snacks fresh!'],
            };
            const pool = cheers[actor.id] ?? ['Let’s bake!'];
            this.actorBounce[actor.id] = 0.65;
            this.spawnSceneBubble(
              actor.x,
              290,
              pool[Math.floor(Math.random() * pool.length)],
              actor.id === 'pet_attendant' ? 'pet' : 'happy',
              2.6
            );
          }
        }
      }
    }

    // Dialogue auto-fade timer & queued polite Chef replies
    if (this.dialogueTimer > 0) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0 && this.activeDialogue) {
        this.activeDialogue = null;
        this.forceEmit = true;
      }
    }
    if (this.queuedChefReply) {
      this.queuedChefReply.delaySec -= dt;
      if (this.queuedChefReply.delaySec <= 0) {
        const queued = this.queuedChefReply;
        this.queuedChefReply = null;
        this.sayDialogue('Head Chef', 'chef', queued.text, queued.mood, 4.8);
      }
    }

    // Balanced Express Phone Call scheduler: max 1 call, enforced cooldowns, clean snooze/hold
    if (this.phase === 'HUB' && !this.isPaused) {
      if (this.incomingCall) {
        this.incomingCall.ringTimeLeftSec = Math.max(0, this.incomingCall.ringTimeLeftSec - dt);
        const wholeSec = Math.ceil(this.incomingCall.ringTimeLeftSec);
        if (wholeSec !== this.lastCallRingDisplaySec) {
          this.lastCallRingDisplaySec = wholeSec;
          this.forceEmit = true;
        }
        if (this.incomingCall.ringTimeLeftSec <= 0) {
          const missed = this.incomingCall;
          this.clearCallTimers(CALL_COOLDOWN_AFTER_MISS_SEC);
          this.callGraceBufferSec = Math.max(this.callGraceBufferSec, CALL_GRACE_BUFFER_SEC);
          this.lastGraceDisplaySec = Math.ceil(this.callGraceBufferSec);
          sound.playClick();
          this.staffTipNotice = `Missed call from ${missed.customer.name} (went to voicemail).`;
          this.staffTipTimer = 3.2;
          this.emitSnapshot(true);
        } else if (this.phoneRingCount < 3) {
          this.phoneRingRepeatTimer -= dt;
          if (this.phoneRingRepeatTimer <= 0) {
            this.phoneRingCount++;
            this.phoneRingRepeatTimer = 4.6;
            sound.playPhoneRing();
          }
        }
      } else if (this.snoozedCall) {
        this.phoneSnoozeTimer = Math.max(0, this.phoneSnoozeTimer - dt);
        const wholeSnooze = Math.ceil(this.phoneSnoozeTimer);
        if (wholeSnooze !== this.lastSnoozeDisplaySec) {
          this.lastSnoozeDisplaySec = wholeSnooze;
          this.forceEmit = true;
        }
        if (this.phoneSnoozeTimer <= 0) {
          this.resumeSnoozedPhoneCall();
        }
      } else {
        if (this.phoneCallCooldownSec > 0) {
          this.phoneCallCooldownSec = Math.max(0, this.phoneCallCooldownSec - dt);
          const wholeCd = Math.ceil(this.phoneCallCooldownSec);
          if (wholeCd !== this.lastCooldownDisplaySec) {
            this.lastCooldownDisplaySec = wholeCd;
            this.forceEmit = true;
          }
        }
        if (this.phoneCallCooldownSec <= 0) {
          this.triggerIncomingPhoneCall(false);
          this.phoneCallCooldownSec = CALL_MIN_COOLDOWN_SEC;
          this.lastCooldownDisplaySec = CALL_MIN_COOLDOWN_SEC;
        }
      }
    }

    // All-rounder staff assist cooldown
    if (this.staffAssistCooldownSec > 0) {
      this.staffAssistCooldownSec = Math.max(0, this.staffAssistCooldownSec - dt);
      const assistSec = Math.ceil(this.staffAssistCooldownSec);
      if (assistSec !== this.lastAssistDisplaySec) {
        this.lastAssistDisplaySec = assistSec;
        this.forceEmit = true;
      }
    }

    // Staff tip notification auto-clear
    if (this.staffTipTimer > 0) {
      this.staffTipTimer -= dt;
      if (this.staffTipTimer <= 0) {
        this.staffTipNotice = null;
        this.forceEmit = true;
      }
    }

    // Separate Pet Treats Counter: spawn cute pet customers & drain patience gently
    const salesmanLv = this.getStaffLevel('salesman');
    const salesmanPatienceMult =
      salesmanLv >= 4
        ? 0.5
        : salesmanLv === 3
        ? 0.6
        : salesmanLv === 2
        ? 0.72
        : salesmanLv === 1
        ? 0.85
        : 1.0;
    const warmLampLv = this.save.upgrades.patienceLevel ?? 1;
    const warmLampPatienceMult =
      warmLampLv >= 4 ? 0.68 : warmLampLv === 3 ? 0.78 : warmLampLv === 2 ? 0.88 : 1.0;

    if (!this.grabMiniGamePending) {
      let petQueueChanged = false;
      if (this.phase !== 'SERVE') {
        this.petSpawnTimer -= dt;
        if (this.petSpawnTimer <= 0) {
          if (this.petOrders.length < 3) {
            this.petOrders.push(
              generatePetOrder(this.save.unlockedPetRecipes ?? [], this.getActivePetNames())
            );
            petQueueChanged = true;
          }
          this.petSpawnTimer = this.shiftEvent === 'rush_hour' ? 10 : 14;
        }

        for (let i = this.petOrders.length - 1; i >= 0; i--) {
          const p = this.petOrders[i];
          if (loungePatienceMult > 0) {
            p.patienceSec -=
              dt * 0.65 * salesmanPatienceMult * warmLampPatienceMult * loungePatienceMult;
          }
          if (p.patienceSec <= 0) {
            this.petOrders.splice(i, 1);
            petQueueChanged = true;
          }
        }
      }

      // Hired Pet Counter Attendant auto-preps & serves waiting pet orders behind the left-side Paw & Pet Patisserie!
      const petAttLv = this.getStaffLevel('pet_attendant');
      const petBarLv = this.save.upgrades.petCounterLevel ?? 1;
      const petBarAutoMult =
        petBarLv >= 4 ? 1.55 : petBarLv === 3 ? 1.36 : petBarLv === 2 ? 1.18 : 1.0;
      const petAttActor = this.kitchenActors.find((a) => a.id === 'pet_attendant');
      if (petAttLv > 0 && this.petOrders.length > 0) {
        const frontPet = this.petOrders[0];
        const autoRate =
          (petAttLv >= 4 ? 52 : petAttLv === 3 ? 38 : petAttLv === 2 ? 25 : 15) * petBarAutoMult;
        frontPet.prepProgress = Math.min(100, frontPet.prepProgress + autoRate * dt);
        if (petAttActor) {
          petAttActor.targetX = 222;
          petAttActor.targetY = 448;
          petAttActor.station = 'pet_counter';
          petAttActor.carryingPetTreat = frontPet.prepProgress > 30;
        }
        if (frontPet.prepProgress >= 100) {
          this.completePetOrder(frontPet.id, 'pet_attendant');
          petQueueChanged = false; // completePetOrder already emitted immediately
        }
      } else if (petAttActor) {
        petAttActor.targetX = 220;
        petAttActor.carryingPetTreat = false;
      }

      // Chef Auto-Helps Pets toggle + cross-trained backup staff assist at the Pet Counter!
      const headChef = this.kitchenActors.find((a) => a.id === 'head_chef');
      const otherActiveStaff = this.getActiveStaffRoles().filter((r) => r !== 'pet_attendant');
      if (
        petAttLv === 0 &&
        this.petOrders.length > 0 &&
        (this.save.chefAutoHelpPets || otherActiveStaff.length > 0)
      ) {
        const frontPet = this.petOrders[0];
        if (headChef && this.save.chefAutoHelpPets) {
          this.chefAutoPetBusy = true;
          headChef.targetX = 342;
          headChef.targetY = 448;
          headChef.station = 'pet_counter';
          const isFrontOfHouse =
            this.phase === 'HUB' || this.phase === 'ORDER' || this.phase === 'SERVE';
          if (Math.abs(headChef.x - headChef.targetX) < 28) {
            headChef.carryingPetTreat = true;
            const teamBoost = otherActiveStaff.length > 0 ? 7 : 0;
            const assistRate = (isFrontOfHouse ? 22 : 11) + teamBoost;
            frontPet.prepProgress = Math.min(100, frontPet.prepProgress + assistRate * dt);
            if (frontPet.prepProgress >= 100) {
              this.completePetOrder(frontPet.id, 'chef');
              this.chefAutoPetBusy = false;
              petQueueChanged = false;
            }
          }
        } else if (otherActiveStaff.length > 0) {
          // Cross-trained staff gently chip in even while Chef stays on Manual Focus
          frontPet.prepProgress = Math.min(100, frontPet.prepProgress + 9 * dt);
          if (frontPet.prepProgress >= 100) {
            this.completePetOrder(frontPet.id, 'pet_attendant');
            petQueueChanged = false;
          }
        }
      } else if (headChef && this.chefAutoPetBusy) {
        this.chefAutoPetBusy = false;
        headChef.carryingPetTreat = false;
        headChef.targetX = this.phase === 'BAKE' ? 790 : 760;
        headChef.station = this.phase === 'BAKE' ? 'oven' : 'bakery';
      } else if (headChef && !this.chefAutoPetBusy) {
        // Keep Head Chef smoothly positioned at the current active station
        if (this.phase === 'BAKE') {
          headChef.targetX = 790;
          headChef.station = 'oven';
        } else if (this.phase === 'ORDER' || this.phase === 'SERVE') {
          headChef.targetX = 660;
          headChef.station = 'front_counter';
        } else {
          headChef.targetX = 760;
          headChef.station = 'bakery';
        }
      }

      if (petQueueChanged) {
        this.emitSnapshot(true);
      }

      // Hired bakery staff autonomously prepare & carry orders to seated Lounge customers on chairs!
      const patrolSlot = Math.floor(this.time / 5.5) % 3;
      this.updateStaffLoungeService(dt, patrolSlot);
    }

    // Smooth animated walking for Head Chef & all hired Staff between stations!
    for (const actor of this.kitchenActors) {
      const dx = actor.targetX - actor.x;
      const dy = actor.targetY - actor.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const spd = actor.id === 'head_chef' ? 230 : 185;
        const step = Math.min(dist, spd * dt);
        actor.x += (dx / dist) * step;
        actor.y += (dy / dist) * step;
        actor.facing = dx >= 0 ? 1 : -1;
        actor.walking = true;
      } else {
        actor.x = actor.targetX;
        actor.y = actor.targetY;
        actor.walking = false;
      }
    }

    // Smooth camera pan easing on portrait HUB when switching zones
    if (this.phase === 'HUB' && this.isPortrait && !this.hubPanning) {
      const panDiff = this.hubTargetFocusX - this.hubFocusX;
      if (Math.abs(panDiff) > 0.4) {
        this.hubFocusX += panDiff * Math.min(1, dt * 8.5);
        this.viewOffsetX = this.cssW * 0.5 - this.hubFocusX * this.viewScale;
      } else if (panDiff !== 0) {
        this.hubFocusX = this.hubTargetFocusX;
        this.viewOffsetX = this.cssW * 0.5 - this.hubFocusX * this.viewScale;
      }
    }

    // Active Rush Timer countdown on Level 4+ & Urgent Delivery orders + impatient voice callouts
    const inActiveCookingPhase =
      (this.phase === 'PREP_MIX' ||
        this.phase === 'POUR' ||
        this.phase === 'BAKE' ||
        this.phase === 'DECORATE') &&
      !this.grabMiniGamePending;
    if (inActiveCookingPhase && this.rushTimeLeftSec !== null && this.rushTimeLeftSec > 0) {
      const rushSpeedMult = this.shiftEvent === 'rush_hour' ? 1.24 : 1.0;
      this.rushTimeLeftSec = Math.max(
        0,
        this.rushTimeLeftSec - dt * rushSpeedMult * salesmanPatienceMult * warmLampPatienceMult
      );
      if (this.rushTimeLeftSec === 0 && this.gameMode === 'endless') {
        this.handleEndlessTimeout();
        return;
      }
      const total = this.order?.rushTimerSec ?? 60;
      const ratio = this.rushTimeLeftSec / total;
      if (this.order && ratio < 0.45 && !this.impatientWarnedHalf) {
        this.impatientWarnedHalf = true;
        sound.playCustomerImpatient();
        const rName = RECIPES[this.order.recipeId].name;
        this.sayDialogue(
          this.order.customer.name,
          this.order.isPhoneDelivery ? 'phone' : 'customer',
          `Excuse me Chef, I'm in a bit of a hurry — is my ${rName} almost ready?`,
          'urgent',
          3.8
        );
        this.queuedChefReply = {
          text: `Almost ready, ${this.order.customer.name}! Just giving it our finest golden finish!`,
          delaySec: 2.6,
          mood: 'happy',
        };
      } else if (this.order && ratio < 0.2 && !this.impatientWarnedLow) {
        this.impatientWarnedLow = true;
        sound.playCustomerImpatient();
        this.sayDialogue(
          this.order.customer.name,
          this.order.isPhoneDelivery ? 'phone' : 'customer',
          `Please hurry Chef! I've been waiting quite a while and need my order soon!`,
          'urgent',
          3.8
        );
        this.queuedChefReply = {
          text: `Coming right out! Thank you so much for your patience, ${this.order.customer.name}!`,
          delaySec: 2.6,
          mood: 'happy',
        };
      }
    }

    // Fever Mode warm golden floating sparkles
    if (this.comboStreak >= 5 && Math.random() < dt * 7) {
      this.particles.push({
        x: 120 + Math.random() * (VIRTUAL_W - 240),
        y: VIRTUAL_H - 30,
        vx: (Math.random() - 0.5) * 40,
        vy: -70 - Math.random() * 65,
        size: 5 + Math.random() * 5,
        color: Math.random() < 0.5 ? '#FCD34D' : '#F59E0B',
        alpha: 0.9,
        life: 0,
        maxLife: 1.5,
        gravity: -10,
        shape: 'sparkle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 4,
      });
    }

    // Update Prep & Mix animations
    if (this.phase === 'PREP_MIX') {
      // Spring ingredients back home when not held
      for (const item of this.ingredients) {
        if (this.activeDrag !== item) {
          item.x += (item.homeX - item.x) * Math.min(1, dt * 12);
          item.y += (item.homeY - item.y) * Math.min(1, dt * 12);
          item.tilt *= 0.85;
        }
      }
      const prepRecipe = this.getCurrentRecipe();
      const allPrepAdded = prepRecipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
      if (this.whiskDockedInBowl && (!allPrepAdded || this.smoothness >= 100)) {
        this.whiskDockedInBowl = false;
      }

      if (this.activeDrag !== this.whisk) {
        if (this.whiskDockedInBowl) {
          // Smooth electric hand-mixer figure-eight orbit inside the bowl while auto-mixing!
          const orbitX = BOWL_CENTER.x + Math.cos(this.time * 2.8) * 34;
          const orbitY = BOWL_CENTER.y - 46 + Math.sin(this.time * 5.6) * 9;
          this.whisk.x += (orbitX - this.whisk.x) * Math.min(1, dt * 8.5);
          this.whisk.y += (orbitY - this.whisk.y) * Math.min(1, dt * 8.5);
          const targetTilt = Math.cos(this.time * 2.8) * 0.14;
          this.whisk.tilt += (targetTilt - this.whisk.tilt) * Math.min(1, dt * 10);
        } else {
          this.whisk.x += (this.whisk.homeX - this.whisk.x) * Math.min(1, dt * 10);
          this.whisk.y += (this.whisk.homeY - this.whisk.y) * Math.min(1, dt * 10);
          this.whisk.tilt += (0.25 - this.whisk.tilt) * Math.min(1, dt * 10);
        }
      }

      // Automatic electric egg-beater motor mixing whenever beaters are inside the bowl!
      if (this.isWhiskPowering()) {
        const mixerLv = this.save.upgrades.mixerLevel ?? 1;
        const speedMult = this.getMixerSpeedMultiplier();
        const autoEffort = 25 * speedMult * dt;
        this.whiskAutoMixSoundTimer -= dt;
        const shouldPlayAudio = this.whiskAutoMixSoundTimer <= 0;
        if (shouldPlayAudio) {
          this.whiskAutoMixSoundTimer = 0.095;
        }
        const targetSpin = 7.5 + (mixerLv - 1) * 1.15;
        this.batterSpinVel += (targetSpin - this.batterSpinVel) * Math.min(1, dt * 7);
        this.applyMixEffort(
          autoEffort,
          0,
          shouldPlayAudio,
          0.78,
          this.whisk.x,
          this.whisk.y + 28
        );
      } else {
        this.whiskAutoMixSoundTimer = 0;
      }

      // Batter vortex spin decay
      this.batterAngle += this.batterSpinVel * dt;
      this.batterSpinVel *= Math.pow(0.08, dt);

      if (this.eggCrackEffect.active) {
        this.eggCrackEffect.progress += dt * 1.9;
        if (this.eggCrackEffect.progress >= 1) {
          this.eggCrackEffect.active = false;
        }
      }
      if (this.pourStreamEffect.active) {
        this.pourStreamEffect.timer -= dt;
        if (this.pourStreamEffect.timer <= 0) {
          this.pourStreamEffect.active = false;
        }
      }
    }

    // Update Pouring physics
    if (this.phase === 'POUR') {
      const overMold =
        Math.abs(this.pourBowl.x - (POUR_MOLD_CENTER.x - 95)) < 175 &&
        this.pourBowl.y < POUR_MOLD_CENTER.y - 35;

      if (this.activeDrag === this.pourBowl && overMold && this.pourProgress < 100) {
        this.isPouringBatter = true;
        this.pourBowl.tilt += (0.68 - this.pourBowl.tilt) * Math.min(1, dt * 9);
        const prev = this.pourProgress;
        this.pourProgress = Math.min(100, this.pourProgress + dt * 42);
        sound.playBatterPour();

        if (Math.random() < 0.35) {
          const recipe = this.getCurrentRecipe();
          this.particles.push({
            x: POUR_MOLD_CENTER.x + (Math.random() - 0.5) * 45,
            y: POUR_MOLD_CENTER.y - 8,
            vx: (Math.random() - 0.5) * 60,
            vy: -35 - Math.random() * 40,
            size: 3 + Math.random() * 3,
            color: recipe.batterColorMixed,
            alpha: 0.85,
            life: 0,
            maxLife: 0.35,
            gravity: 240,
            shape: 'circle',
            rot: 0,
            vrot: 0,
          });
        }
        if (prev < 100 && this.pourProgress >= 100) {
          sound.playOvenPerfectChime();
          this.spawnSparkleBurst(POUR_MOLD_CENTER.x, POUR_MOLD_CENTER.y - 25, 18, '#FCD34D');
          this.forceEmit = true;
        }
      } else {
        this.isPouringBatter = false;
        this.pourBowl.tilt += (0 - this.pourBowl.tilt) * Math.min(1, dt * 8);
        if (this.activeDrag !== this.pourBowl) {
          this.pourBowl.x += (this.pourBowl.homeX - this.pourBowl.x) * Math.min(1, dt * 7);
          this.pourBowl.y += (this.pourBowl.homeY - this.pourBowl.y) * Math.min(1, dt * 7);
        }
      }
    }

    // Update Oven & Baking physics
    if (this.phase === 'BAKE') {
      const targetDoor = this.ovenDoorClosed ? 1 : 0;
      this.ovenDoorAnim += (targetDoor - this.ovenDoorAnim) * Math.min(1, dt * 11);

      if (!this.panInOven && this.activeDrag !== this.ovenPan) {
        this.ovenPan.x += (this.ovenPan.homeX - this.ovenPan.x) * Math.min(1, dt * 10);
        this.ovenPan.y += (this.ovenPan.homeY - this.ovenPan.y) * Math.min(1, dt * 10);
      }

      if (this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished) {
        const recipe = this.getCurrentRecipe();
        const targetTemp = this.order?.targetTemp ?? recipe.targetTemp;
        // Hotter temp bakes faster (harder to time!), cooler bakes slower
        const tempFactor =
          this.ovenTemp === targetTemp
            ? 1.0
            : this.ovenTemp > targetTemp
            ? 1.48
            : 0.65;

        const perfectCenter = 0.68;
        const levelSpeedMult = this.order?.bakeSpeedMult ?? 1.0;
        const warmLampMult = this.shiftEvent === 'warm_lamp' ? 0.72 : 1.0;
        // Convection Oven & Assistant Baker speed up baking up to the perfect zone (never rushes burning!)
        const ovenLv = this.save.upgrades.ovenLevel ?? 1;
        const assistantLv = this.getStaffLevel('assistant_baker');
        const perfMinCheck = this.order?.perfectMin ?? 0.56;
        const ovenSpeedMult =
          this.bakeProgress < perfMinCheck
            ? 1 + (ovenLv - 1) * 0.12
            : 1.0;
        const assistantBakeMult =
          this.bakeProgress < perfMinCheck && assistantLv > 0
            ? 1 + assistantLv * 0.14
            : 1.0;
        const ratePerSec =
          (perfectCenter / recipe.bakeDurationSec) *
          tempFactor *
          levelSpeedMult *
          warmLampMult *
          ovenSpeedMult *
          assistantBakeMult;
        const prevProgress = this.bakeProgress;
        this.bakeProgress = Math.min(1.3, this.bakeProgress + ratePerSec * dt);
        this.bakeTimerSec += dt;

        // Oscillate the Perfect Bake Timing Bar needle inside the oven!
        const meterSpeed =
          this.shiftEvent === 'warm_lamp'
            ? 0.78
            : this.shiftEvent === 'rush_hour'
            ? 1.38
            : 1.12;
        this.ovenMeterPos += this.ovenMeterDir * meterSpeed * dt;
        if (this.ovenMeterPos >= 0.96) {
          this.ovenMeterPos = 0.96;
          this.ovenMeterDir = -1;
        } else if (this.ovenMeterPos <= 0.04) {
          this.ovenMeterPos = 0.04;
          this.ovenMeterDir = 1;
        }

        // Tick sound once per second
        const wholeSec = Math.floor(this.bakeTimerSec);
        if (wholeSec > this.lastTickSecond) {
          this.lastTickSecond = wholeSec;
          sound.playTimerTick();
        }

        // Precision Oven upgrade chime upon entering Perfect zone
        const perfMin = this.order?.perfectMin ?? 0.56;
        const perfMax = this.order?.perfectMax ?? 0.84;
        if (this.bakeProgress < 0.25) {
          this.nearBurnWarned = false;
        }
        if (
          this.save.upgrades.ovenLevel >= 2 &&
          !this.perfectChimePlayed &&
          prevProgress < perfMin &&
          this.bakeProgress >= perfMin
        ) {
          this.perfectChimePlayed = true;
          sound.playOvenPerfectChime();
          this.spawnSparkleBurst(OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2, OVEN_CHAMBER.y + 80, 14, '#86EFAC');
        }

        // Gentle warm oven steam wisps rising from vent while baking cleanly
        if (
          this.bakeProgress > 0.35 &&
          this.bakeProgress <= perfMax &&
          Math.random() < 0.14 &&
          this.particles.length < 120
        ) {
          this.particles.push({
            x: OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 + (Math.random() - 0.5) * 140,
            y: OVEN_CHAMBER.y - 6,
            vx: (Math.random() - 0.5) * 18,
            vy: -32 - Math.random() * 24,
            size: 7 + Math.random() * 5,
            color: 'rgba(255, 248, 236, 0.42)',
            alpha: 0.42,
            life: 0,
            maxLife: 0.85 + Math.random() * 0.3,
            gravity: -12,
            shape: 'smoke',
            rot: 0,
            vrot: 0,
          });
        }

        // Near-burn warning pulse & embers right after Perfect window passes
        if (this.bakeProgress > perfMax && this.bakeProgress <= 1.0) {
          if (!this.nearBurnWarned) {
            this.nearBurnWarned = true;
            sound.playNearBurnBeep();
            triggerHaptic('oops');
            this.spawnSparkleBurst(
              OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2,
              OVEN_CHAMBER.y + 60,
              10,
              '#FB923C'
            );
          }
          if (Math.random() < 0.18 && this.particles.length < 120) {
            this.particles.push({
              x: OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 + (Math.random() - 0.5) * 120,
              y: OVEN_CHAMBER.y + 18,
              vx: (Math.random() - 0.5) * 44,
              vy: -50 - Math.random() * 45,
              size: 4 + Math.random() * 3,
              color: '#F97316',
              alpha: 0.9,
              life: 0,
              maxLife: 0.5,
              gravity: -20,
              shape: 'sparkle',
              rot: Math.random() * Math.PI,
              vrot: 5,
            });
          }
        }

        // Emit dark smoke puffs if burning + Chef politely offers fresh re-bake!
        if (this.bakeProgress > 0.96 && Math.random() < 0.28 && this.particles.length < 130) {
          this.spawnSmoke(
            OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 + (Math.random() - 0.5) * 90,
            OVEN_CHAMBER.y + 95,
            1
          );
        }
        if (this.bakeProgress > 1.0 && !this.burntWarned) {
          this.burntWarned = true;
          this.sayDialogue(
            'Head Chef',
            'chef',
            'Oh no, it burnt black! Tap Bake Fresh to toss it and bake a brand-new golden cake!',
            'upset',
            4.6
          );
        }
      }
    }

    // Update Turntable rotation & continuous piping while holding pointer stationary on spinning stand!
    if (this.phase === 'DECORATE') {
      if (this.turntableSpinning && !this.isTrayDecorItem()) {
        this.turntableAngle = (this.turntableAngle + this.turntableSpeed * dt) % (Math.PI * 2);
        // Holding the piping bag still over a spinning turntable creates effortless smooth circular rings!
        if (this.pointerDown && !this.draggingTopping && this.activeTool === 'pipe') {
          this.pipeAtScreenPoint(this.pointerX, this.pointerY);
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = 1 - p.life / p.maxLife;
      if (p.shape === 'smoke') {
        p.size += dt * 16;
      }
    }

    // Throttled UI state sync (~15fps is plenty smooth for HUD meters while canvas renders at 60fps)
    if (this.forceEmit || this.time - this.lastEmitTime > 0.065) {
      this.emitSnapshot(false);
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Full-bleed edge background matching active rotating theme (or clean kitchen) so ultra-wide/tall screens have zero seams
    const theme = BAKERY_THEMES[this.save.themeId] ?? BAKERY_THEMES.sakura_cafe;
    const isKitchen =
      this.phase === 'PREP_MIX' ||
      this.phase === 'POUR' ||
      this.phase === 'BAKE' ||
      this.phase === 'DECORATE';
    const fullH = h;
    const counterSplitY = (this.viewOffsetY + (isKitchen ? 428 : 435) * this.viewScale) * dpr;
    ctx.fillStyle = isKitchen
      ? theme.isNight
        ? '#282E42'
        : '#F6F2EC'
      : theme.wallBottom;
    ctx.fillRect(0, 0, w, Math.max(0, counterSplitY));
    ctx.fillStyle = isKitchen
      ? theme.isNight
        ? '#B8B0A4'
        : '#E3D9CB'
      : theme.counterDark;
    ctx.fillRect(0, Math.max(0, counterSplitY), w, Math.max(0, fullH - counterSplitY));

    // Seamless full-bleed architectural extensions for portrait / tall viewports in HUB (zero dead bars or cut seams)
    if (!isKitchen && this.phase === 'HUB') {
      const topStageY = this.viewOffsetY * dpr;
      const bottomStageY = (this.viewOffsetY + VIRTUAL_H * this.viewScale) * dpr;

      // 1. Seamless upper striped awning / ceiling valance behind the top HUD bar
      if (topStageY > 1) {
        if (this.save.venueId === 'grand_restaurant') {
          ctx.fillStyle = '#4A2B1D';
          ctx.fillRect(0, 0, w, topStageY + 2);
        } else if (this.save.venueId === 'luxury_mall') {
          const mallTop = ctx.createLinearGradient(0, 0, 0, topStageY + 4);
          mallTop.addColorStop(0, '#D4ECFF');
          mallTop.addColorStop(1, '#E5F4FF');
          ctx.fillStyle = mallTop;
          ctx.fillRect(0, 0, w, topStageY + 2);
        } else {
          const scallopW = (VIRTUAL_W / 16) * this.viewScale * dpr;
          const startX = this.viewOffsetX * dpr;
          for (let i = -2; i < 20; i++) {
            const sx = startX + i * scallopW;
            if (sx + scallopW < 0 || sx > w) continue;
            ctx.fillStyle = ((i % 2) + 2) % 2 === 0 ? theme.awningA : theme.awningB;
            ctx.fillRect(sx, 0, scallopW + 1, topStageY + 2);
          }
          // Soft sunlit depth glaze across top valance so top HUD pills stay super legible
          const topShade = ctx.createLinearGradient(0, 0, 0, topStageY);
          topShade.addColorStop(0, 'rgba(35, 20, 12, 0.22)');
          topShade.addColorStop(1, 'rgba(35, 20, 12, 0.02)');
          ctx.fillStyle = topShade;
          ctx.fillRect(0, 0, w, topStageY + 1);
        }
      }

      // 2. Seamless paneled bakery counter apron & warm wainscoting extending cleanly beneath the bottom dock
      if (bottomStageY < fullH - 1) {
        const apronH = fullH - bottomStageY;
        const cStyle = this.save.counterStyleId ?? 'warm_oak';
        const apronGrad = ctx.createLinearGradient(0, bottomStageY, 0, fullH);
        if (cStyle === 'marble_luxe' || (cStyle === 'warm_oak' && this.save.venueId === 'luxury_mall')) {
          apronGrad.addColorStop(0, '#C5BCB0');
          apronGrad.addColorStop(0.18, '#B6AC9E');
          apronGrad.addColorStop(1, '#8F8476');
        } else if (cStyle === 'royal_velvet') {
          apronGrad.addColorStop(0, '#4A1426');
          apronGrad.addColorStop(1, '#260812');
        } else if (cStyle === 'gingham_rose') {
          apronGrad.addColorStop(0, '#F5D2DF');
          apronGrad.addColorStop(1, '#D9A7BA');
        } else {
          apronGrad.addColorStop(0, theme.counterEdge);
          apronGrad.addColorStop(0.12, theme.counterDark);
          apronGrad.addColorStop(0.82, '#3D2214');
          apronGrad.addColorStop(1, '#29150B');
        }
        ctx.fillStyle = apronGrad;
        ctx.fillRect(0, bottomStageY - 1, w, apronH + 2);

        // Crisp counter lip overhang shadow + brass trim line
        const lipH = Math.max(8, 12 * dpr);
        const lipShadow = ctx.createLinearGradient(0, bottomStageY, 0, bottomStageY + lipH);
        lipShadow.addColorStop(0, 'rgba(20, 10, 5, 0.42)');
        lipShadow.addColorStop(1, 'rgba(20, 10, 5, 0)');
        ctx.fillStyle = lipShadow;
        ctx.fillRect(0, bottomStageY, w, lipH);

        ctx.fillStyle = 'rgba(232, 194, 126, 0.34)';
        ctx.fillRect(0, bottomStageY + 2 * dpr, w, Math.max(1.5, 2 * dpr));

        // Recessed architectural café wainscoting panels across the lower counter front
        const panelTop = bottomStageY + Math.max(16, 18 * dpr);
        const panelBottom = fullH - Math.max(14, 18 * dpr);
        const panelH = panelBottom - panelTop;
        if (panelH > 32 * dpr) {
          const panelCount = 3;
          const padX = 14 * dpr;
          const gapX = 12 * dpr;
          const panelW = (w - padX * 2 - gapX * (panelCount - 1)) / panelCount;
          for (let p = 0; p < panelCount; p++) {
            const px = padX + p * (panelW + gapX);
            ctx.fillStyle = 'rgba(18, 9, 4, 0.16)';
            ctx.fillRect(px, panelTop, panelW, panelH);
            ctx.strokeStyle = 'rgba(244, 210, 152, 0.24)';
            ctx.lineWidth = Math.max(1, 1.4 * dpr);
            ctx.strokeRect(px + 2 * dpr, panelTop + 2 * dpr, panelW - 4 * dpr, panelH - 4 * dpr);
            ctx.strokeStyle = 'rgba(18, 9, 4, 0.32)';
            ctx.strokeRect(px, panelTop, panelW, panelH);
          }
        }
      }
    }

    // Map virtual 1280x720 stage cleanly into canvas
    ctx.setTransform(
      this.viewScale * dpr,
      0,
      0,
      this.viewScale * dpr,
      this.viewOffsetX * dpr,
      this.viewOffsetY * dpr
    );

    const safeScale = Math.max(0.01, this.viewScale);
    const visibleMinX = Math.max(0, -this.viewOffsetX / safeScale);
    const visibleMaxX = Math.min(VIRTUAL_W, (this.cssW - this.viewOffsetX) / safeScale);
    const activePetOrders = this.getActivePetOrders();

    const state: RenderState = {
      time: this.time,
      phase: this.phase,
      themeId: this.save.themeId,
      venueId: this.save.venueId,
      festivalId: this.save.festivalId,
      wallpaperId: this.save.wallpaperId,
      moodTime: this.save.moodTime ?? 'sunny_morning',
      counterStyleId: this.save.counterStyleId ?? 'warm_oak',
      lightingAccentId: this.save.lightingAccentId ?? 'none',
      feverActive: this.comboStreak >= 5,
      shiftEvent: this.shiftEvent,
      petOrders: activePetOrders,
      kitchenActors: this.kitchenActors,
      visibleMinX,
      visibleMaxX,
      incomingCallRinging: Boolean(this.incomingCall),
      propBounce: { ...this.propBounce },
      actorBounce: { ...this.actorBounce },
      sceneBubbles: this.sceneBubbles,
      waitingCustomers: this.waitingCustomers,
      order: this.order,
      recipe: this.getCurrentRecipe(),
      mixerLevel: this.save.upgrades.mixerLevel,
      ovenLevel: this.save.upgrades.ovenLevel,
      patienceLevel: this.save.upgrades.patienceLevel ?? 1,
      gfKitLevel: this.save.upgrades.gfKitLevel ?? 1,
      petCounterLevel: this.save.upgrades.petCounterLevel ?? 1,
      ingredients: this.ingredients,
      ingredientsAdded: this.ingredientsAdded,
      whisk: this.whisk,
      whiskActive: this.isWhiskPowering(),
      smoothness: this.smoothness,
      batterAngle: this.batterAngle,
      eggCrackEffect: this.eggCrackEffect,
      pourStreamEffect: this.pourStreamEffect,
      pourBowl: this.pourBowl,
      pourProgress: this.pourProgress,
      isPouringBatter: this.isPouringBatter,
      ovenPan: this.ovenPan,
      panInOven: this.panInOven,
      ovenDoorClosed: this.ovenDoorClosed,
      ovenDoorAnim: this.ovenDoorAnim,
      ovenTemp: this.ovenTemp,
      bakeProgress: this.bakeProgress,
      bakingActive: this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished,
      bakeFinished: this.bakeFinished,
      bakeTimerSec: this.bakeTimerSec,
      turntableAngle: this.turntableAngle,
      activeTool: this.activeTool,
      selectedFrosting: this.selectedFrosting,
      selectedTopping: this.selectedTopping,
      frostingDots: this.frostingDots,
      placedToppings: this.placedToppings,
      inscription: this.inscription,
      draggingTopping: this.draggingTopping,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      pointerDown: this.pointerDown,
      score: this.score,
      particles: this.particles,
      prepGlutenFree: this.prepGlutenFree,
      prepDairyFree: this.prepDairyFree,
      cleanPanVerified: this.cleanPanVerified,
      prepSafeFlour: this.prepSafeFlour,
      prepDairyFreeBase: this.prepDairyFreeBase,
      prepChocolateOption: this.prepChocolateOption,
    };

    renderGame(ctx, state);
    ctx.restore();
  }

  // ===========================================================================
  // SCORING & METRICS
  // ===========================================================================
  private getBakeStatus(): UISnapshot['bakeStatus'] {
    if (!this.panInOven && !this.bakeFinished && this.bakeProgress === 0) return 'Waiting';
    const perfMin = this.order?.perfectMin ?? 0.56;
    const perfMax = this.order?.perfectMax ?? 0.80;
    if (this.bakeProgress < 0.25) return 'Raw';
    if (this.bakeProgress < perfMin) return 'Underbaked';
    if (this.bakeProgress <= perfMax) return 'Perfect';
    if (this.bakeProgress <= 1.0) return 'Overbaked';
    return 'Burnt';
  }

  private computeFrostingCoverage(): { coveragePct: number; matchingRatio: number } {
    if (this.frostingDots.length === 0) return { coveragePct: 0, matchingRatio: 0 };
    const cellSize = 24;
    const visited = new Set<string>();
    let matchingDots = 0;
    const wanted = this.order?.frostingId;

    for (const d of this.frostingDots) {
      const cx = Math.floor(d.lx / cellSize);
      const cy = Math.floor(d.ly / cellSize);
      visited.add(`${cx},${cy}`);
      if (d.radius >= 15) {
        visited.add(`${cx + 1},${cy}`);
        visited.add(`${cx},${cy + 1}`);
      }
      if (!wanted || d.frostingId === wanted) matchingDots++;
    }

    const kind = getPastryVisualKind(this.getCurrentRecipe());
    const targetCells =
      kind === 'croissants'
        ? 24
        : kind === 'pudding'
        ? 26
        : kind === 'tea_cake'
        ? 28
        : kind === 'cookies'
        ? 30
        : kind === 'cupcakes'
        ? 32
        : kind === 'tart'
        ? 40
        : 46;

    const coveragePct = Math.min(100, Math.round((visited.size / targetCells) * 100));
    const matchingRatio = matchingDots / this.frostingDots.length;
    return { coveragePct, matchingRatio };
  }

  private getPlacedToppingsCounts(): Record<ToppingId, number> {
    const counts: Record<ToppingId, number> = {
      strawberry: 0,
      cherry: 0,
      blueberry: 0,
      sprinkles: 0,
      choco_chips: 0,
      macaron: 0,
      mint_leaf: 0,
      candle: 0,
    };
    for (const t of this.placedToppings) {
      counts[t.id]++;
    }
    return counts;
  }

  private evaluateOrder(): ScoreBreakdown {
    const order = this.order!;
    const recipe = RECIPES[order.recipeId];

    // 1. Mixing Smoothness
    const mixingPct = Math.round(Math.max(0, Math.min(100, this.smoothness)));

    // 2. Baking Precision
    const status = this.getBakeStatus();
    const bakingStatus: ScoreBreakdown['bakingStatus'] =
      status === 'Waiting' ? 'Raw' : status;
    let bakingPct = 0;
    if (this.bakeProgress >= order.perfectMin && this.bakeProgress <= order.perfectMax) {
      bakingPct = 100;
    } else if (this.bakeProgress < order.perfectMin) {
      bakingPct = Math.max(10, Math.round((this.bakeProgress / order.perfectMin) * 85));
    } else {
      const over = this.bakeProgress - order.perfectMax;
      bakingPct = Math.max(5, Math.round(100 - over * 240));
    }

    // Golden Crust Timing Bar bonus (+6% bake accuracy boost & +12 coins)
    if (this.goldenCrustEarned) {
      bakingPct = Math.min(100, bakingPct + 6);
    }

    // 3. Frosting Coverage & Color Match (stricter at higher levels & VIP orders)
    const { coveragePct, matchingRatio } = this.computeFrostingCoverage();
    const frostingColorMatch = matchingRatio >= order.frostingMatchThreshold;
    const frostingPct = Math.round(coveragePct * (frostingColorMatch ? 1.0 : 0.52));

    // Determine dominant frosting placed for Secret Recipe detection
    const frostCounts: Partial<Record<FrostingId, number>> = {};
    for (const d of this.frostingDots) {
      frostCounts[d.frostingId] = (frostCounts[d.frostingId] ?? 0) + 1;
    }
    let dominantFrosting: FrostingId = this.selectedFrosting;
    let bestFCount = -1;
    for (const [fid, cnt] of Object.entries(frostCounts)) {
      if ((cnt ?? 0) > bestFCount) {
        bestFCount = cnt ?? 0;
        dominantFrosting = fid as FrostingId;
      }
    }

    // 4. Toppings Match (Level 5+ enforces Exact Toppings precision)
    const placedCounts = this.getPlacedToppingsCounts();
    const matchedSecret = detectSecretRecipe(order.recipeId, dominantFrosting, placedCounts);
    let totalRequested = 0;
    let totalMatched = 0;
    const requestedMap = new Map<ToppingId, number>();
    for (const req of order.toppings) {
      requestedMap.set(req.id, req.count);
      totalRequested += req.count;
      totalMatched += Math.min(req.count, placedCounts[req.id]);
    }
    let wrongToppingsPenalty = 0;
    if (order.exactToppings) {
      let extraOrWrong = 0;
      for (const tid of TOPPING_ORDER) {
        const reqCount = requestedMap.get(tid) ?? 0;
        const placed = placedCounts[tid] ?? 0;
        if (placed > reqCount) {
          extraOrWrong += placed - reqCount;
        }
      }
      wrongToppingsPenalty = Math.min(45, extraOrWrong * 9);
    }
    const rawToppingsPct =
      totalRequested > 0 ? Math.round((totalMatched / totalRequested) * 100) : 100;
    const toppingsPct = Math.max(0, rawToppingsPct - wrongToppingsPenalty);

    // Custom Written Inscription Match ("Happy Birthday", "Happy Anniversary", etc.) & Reference Photo Match!
    const normalizeMsg = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const inscriptionRequested = order.requestedInscription;
    const playerMsg = this.inscription?.text ?? '';
    const inscriptionMatched = Boolean(
      inscriptionRequested &&
        playerMsg.trim().length > 0 &&
        (normalizeMsg(playerMsg) === normalizeMsg(inscriptionRequested) ||
          normalizeMsg(playerMsg).includes(normalizeMsg(inscriptionRequested)))
    );
    const inscriptionScoreBoost = inscriptionRequested ? (inscriptionMatched ? 5 : -4) : playerMsg ? 2 : 0;

    // Rush Timer bonus (Level 4+)
    const hasRush = order.rushTimerSec !== null;
    const beatRushTimer = hasRush && (this.rushTimeLeftSec ?? 0) > 0;
    const speedScoreBoost = beatRushTimer ? 4 : 0;

    // Gluten-Free / Dairy-Free & Chocolate Safety Evaluation (gentle swap guidance!)
    const dietaryRequested = order.dietaryRequirement ?? 'standard';
    const hasChocolateInBake =
      orderInvolvesChocolate(recipe, order.frostingId, order.toppings) ||
      this.selectedFrosting === 'chocolate' ||
      this.placedToppings.some((t) => t.id === 'choco_chips');
    const dietaryEval = evaluateDietaryPrep(
      dietaryRequested,
      this.prepGlutenFree,
      this.prepDairyFree,
      this.cleanPanVerified,
      order.customer.name,
      {
        hasChocolate: hasChocolateInBake,
        chocolateOption: this.prepChocolateOption,
      }
    );

    // Weighted Total Score
    const rawTotal = Math.round(
      mixingPct * 0.22 + bakingPct * 0.34 + frostingPct * 0.24 + toppingsPct * 0.2
    );
    const totalPct = Math.max(
      0,
      Math.min(100, rawTotal + speedScoreBoost + inscriptionScoreBoost + dietaryEval.scoreDelta)
    );

    const baseStars =
      bakingStatus === 'Burnt'
        ? Math.min(2, Math.max(1, Math.round(totalPct / 30)))
        : totalPct >= 92
        ? 5
        : totalPct >= 78
        ? 4
        : totalPct >= 60
        ? 3
        : totalPct >= 40
        ? 2
        : 1;

    // VIP Mystery Customer completed before patience runs out -> +1 Bonus Star & 2x Coins!
    const vipBonusEarned = Boolean(order.isMysteryVip && beatRushTimer && baseStars >= 3);
    const stars = vipBonusEarned ? Math.min(5, baseStars + 1) : baseStars;

    const streakBonus = stars >= 4 ? Math.min(30, this.save.currentStreak * 5) : 0;
    const speedBonusCoins = beatRushTimer && stars >= 3 ? Math.round(10 + order.stageLevel * 3) : 0;
    const baseEarned = Math.max(8, Math.round(order.rewardCoins * (0.35 + (stars / 5) * 0.85)));
    const festivalPct = FESTIVALS[this.save.festivalId]?.coinBonusPct ?? 0;
    const festivalBonusCoins =
      festivalPct > 0 && stars >= 3 ? Math.max(4, Math.round((baseEarned * festivalPct) / 100)) : 0;
    const expressBonusCoins =
      order.isPhoneDelivery && stars >= 3 ? (order.expressBonusCoins ?? 28) : 0;

    // Add-on Bonuses: Golden Crust, Ingredient Grab, Rush Hour 2x Tips, Oops Recovery, Secret Recipe, Inscription, Photo Match, Dietary Safe, Staff!
    const goldenCrustCoins = this.goldenCrustEarned ? 12 : 0;
    const grabBonusCoins = this.grabBonusCoins;
    const oopsRecoveryCoins = this.oopsRecoveryCoins;
    const secretBonusCoins = matchedSecret ? matchedSecret.bonusCoins : 0;
    const inscriptionBonusCoins = inscriptionMatched ? 15 : 0;
    const gfKitLv = this.save.upgrades.gfKitLevel ?? 1;
    const gfKitBonusCoins =
      stars >= 3 && dietaryEval.matched && dietaryRequested !== 'standard'
        ? gfKitLv >= 4
          ? 24
          : gfKitLv === 3
          ? 14
          : gfKitLv === 2
          ? 6
          : 0
        : 0;
    const dietaryBonusCoins = (stars >= 3 ? dietaryEval.bonusCoins : 0) + gfKitBonusCoins;
    const photoMatchBonusCoins =
      order.hasReferencePhoto &&
      frostingColorMatch &&
      frostingPct >= 70 &&
      toppingsPct >= 80 &&
      (!inscriptionRequested || inscriptionMatched)
        ? 18
        : 0;
    const salesmanLv = this.getStaffLevel('salesman');
    const salesmanAutoTip =
      salesmanLv >= 4
        ? 34
        : salesmanLv === 3
        ? 24
        : salesmanLv === 2
        ? 15
        : salesmanLv === 1
        ? 8
        : 0;
    const rushHourBonusCoins =
      this.shiftEvent === 'rush_hour' && stars >= 3 ? Math.round(baseEarned * 0.55) : 0;
    const managerLv = this.getStaffLevel('shift_manager');
    const managerMult =
      managerLv >= 4
        ? 1.6
        : managerLv === 3
        ? 1.45
        : managerLv === 2
        ? 1.3
        : managerLv === 1
        ? 1.15
        : 1.0;

    const subtotalCoins = Math.round(
      (baseEarned +
        streakBonus +
        speedBonusCoins +
        festivalBonusCoins +
        expressBonusCoins +
        goldenCrustCoins +
        grabBonusCoins +
        oopsRecoveryCoins +
        secretBonusCoins +
        inscriptionBonusCoins +
        dietaryBonusCoins +
        photoMatchBonusCoins +
        salesmanAutoTip +
        rushHourBonusCoins) *
        managerMult
    );
    const coinsEarned = vipBonusEarned ? subtotalCoins * 2 : subtotalCoins;
    const xpEarned = Math.max(
      12,
      Math.round(recipe.baseXp * order.xpMultiplier * (0.5 + stars * 0.18) * (vipBonusEarned ? 1.5 : 1))
    );

    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const qualityTier: ScoreBreakdown['qualityTier'] =
      stars >= 4 ? 'great' : stars === 3 ? 'mid' : 'bad';
    const isChild = order.customer.ageGroup === 'child';
    const isSenior = order.customer.ageGroup === 'senior';
    const isCouple = Boolean(order.customer.partner);
    const frostingName = FROSTINGS[order.frostingId].name;

    let customerReaction: string;
    if (qualityTier === 'great') {
      if (stars === 5) {
        if (order.isVip) {
          customerReaction = pick([
            `Extraordinary! Five Michelin stars — this ${recipe.name} belongs in the finest Paris patisserie!`,
            `Bravissimo! Silky crumb, exact heat, and museum-worthy garnish on this ${recipe.name}!`,
            `Pure culinary artistry! My front-page review tonight will rave about your bakery!`,
            `Impeccable balance from top to bottom — a true master patissier crafted this!`,
          ]);
        } else if (isChild) {
          customerReaction = pick([
            `WHOA!! This ${recipe.name} is the BEST cake in the whole universe!!`,
            `Yummm! Look how pretty and sparkly it is — thank you so much, baker!!`,
            `Can I come back here every single day?! Ten out of ten yummy!!`,
          ]);
        } else if (isCouple) {
          customerReaction = pick([
            `Oh wow, look at it! Best anniversary ${recipe.name} we could have dreamed of!`,
            `We both took one bite and fell in love — thank you for making our date so special!`,
            `Picture-perfect! We are taking a photo together before we finish every crumb!`,
          ]);
        } else if (isSenior) {
          customerReaction = pick([
            `My goodness, dear! This ${recipe.name} takes me straight back to the grand old bakeries!`,
            `Heavenly aroma and melt-in-your-mouth tender — my afternoon tea is complete!`,
            `What wonderful craftsmanship! You have the golden touch of a true baker.`,
          ]);
        } else {
          customerReaction = pick([
            `Magnifique! Every swirl and crumb of this ${recipe.name} is pure patisserie perfection!`,
            `Oh wow, melt-in-your-mouth soft with gorgeous frosting — 10 out of 10!`,
            `Best ${recipe.name} in town! I am bringing all my friends here tomorrow!`,
            `Almost too pretty to eat… almost! Every single bite is heavenly!`,
            `Golden crust, silky cream, spot-on toppings — you absolutely nailed it!`,
          ]);
        }
      } else {
        // 4 Stars — Great bake!
        customerReaction = pick([
          `Delicious! Warm, fragrant ${recipe.name} decorated almost just how I pictured it!`,
          `Yum! Super soft inside and really lovely frosting — I'll definitely be back!`,
          `Ooh, this really hits the spot! You clearly know your way around an oven.`,
          `So tasty and fresh! Just one tiny touch away from absolute 5-star perfection.`,
          `Lovely work! Great flavor and presentation — thank you so much!`,
        ]);
      }
    } else if (qualityTier === 'mid') {
      // 3 Stars — Mid / Average bake
      if (!frostingColorMatch) {
        customerReaction = pick([
          `The sponge is pretty nice, though I asked for ${frostingName} frosting — still decent!`,
          `Not bad at all! Different frosting than I ordered, so it's a middle score from me.`,
        ]);
      } else if (bakingStatus === 'Underbaked' || bakingStatus === 'Overbaked') {
        customerReaction = pick([
          `Pretty decent ${recipe.name}! The bake was a touch off, but still enjoyable with tea.`,
          `Not bad, middle of the road — a tiny bit closer to golden and it would shine!`,
        ]);
      } else if (toppingsPct < 75) {
        customerReaction = pick([
          `Tastes okay! The toppings didn't quite match my order, so I'll give it an average score.`,
          `Pretty mid honestly — yummy base, just missing the garnish details I asked for.`,
        ]);
      } else {
        customerReaction = pick([
          `It's alright! Decent homemade taste, though a little extra polish would elevate it.`,
          `Not bad at all — nice enough for a snack, just missing that real wow factor.`,
          `Pretty average honestly — sweet and edible, but I know you can bake even better!`,
          `Middle of the road! Good effort, just tighten up the details next time.`,
        ]);
      }
    } else {
      // 1-2 Stars — Bad / Messy / Burnt / Raw bake
      if (bakingStatus === 'Burnt') {
        customerReaction = pick([
          `Whoa, it's burnt black! It tastes like campfire charcoal — yikes!`,
          `Ugh, way too overdone! My espresso is less roasted than this ${recipe.name}...`,
          `Ouch, this went straight past golden into smoky charcoal territory!`,
          `Sorry, I can't eat a burnt cake — the crust is bitter and crunchy!`,
        ]);
      } else if (bakingStatus === 'Raw' || bakingStatus === 'Underbaked') {
        customerReaction = pick([
          `Wait… the center is still raw gooey batter! Did the oven even get hot?!`,
          `Oof, totally underbaked — it's doughy and soggy in the middle!`,
          `I can still taste raw flour and egg! Definitely needed more time in the oven.`,
          `Yikes, this collapsed right in the middle — way too raw to serve!`,
        ]);
      } else if (frostingPct < 30 || !frostingColorMatch) {
        customerReaction = pick([
          `Hmm, this looks super rushed — barely frosted and completely off my order.`,
          `Sorry, this didn't turn out well at all. The frosting and toppings are all wrong!`,
          `Oof, rough day in the kitchen? This ${recipe.name} is a total miss for me.`,
        ]);
      } else {
        customerReaction = pick([
          `I hate to say it, but this tastes lumpy and looks nothing like what I ordered.`,
          `Not good at all — please check the order ticket and oven timing next time!`,
          `Oof, sorry! That did not come out right — definitely needs another try.`,
        ]);
      }
    }

    // Better Luck Next Time message for bad bakes
    const betterLuckMessage =
      qualityTier === 'bad'
        ? pick([
            'Better luck next time! Watch the green Perfect oven zone and match the order slip.',
            'Better luck next time! Even master bakers ruin a batch now and then — you got this!',
            'Better luck next time! Remember you can put the cake back in the oven anytime if pulled early.',
          ])
        : null;

    // Head Chef's Kitchen Comment — specific, practical mentorship based on exact metrics!
    const metrics = [
      { key: 'baking', pct: bakingPct },
      { key: 'frosting', pct: frostingPct },
      { key: 'toppings', pct: toppingsPct },
      { key: 'mixing', pct: mixingPct },
    ].sort((a, b) => a.pct - b.pct);
    const weakest = metrics[0];

    let chefComment: string;
    if (stars === 5) {
      chefComment = pick([
        'Textbook patisserie craft! Silky batter, spot-on Maillard golden crust, and crisp piping.',
        'Standing ovation from the kitchen! Your oven timing and garnish precision are pro-tier.',
        'Flawless execution! That tender crumb and clean frosting finish deserve a gold ribbon.',
        'Masterful bake! Keep this rhythm going and every VIP critic will adore our bakery.',
      ]);
    } else if (stars === 4) {
      if (weakest.key === 'baking' && bakingPct < 95) {
        chefComment =
          'Great work! Pull the pan right near the center of the green Perfect zone for a full 5-star shine.';
      } else if (weakest.key === 'frosting' && frostingPct < 92) {
        chefComment =
          'Lovely bake! Add a touch more even frosting coverage around the edges to clinch 5 stars.';
      } else if (weakest.key === 'toppings' && toppingsPct < 95) {
        chefComment =
          'Almost spotless! Match every single garnish count on the ticket for a flawless 5-star plate.';
      } else {
        chefComment =
          'Super solid patisserie work! Whisk all the way to 100% smoothness and you will sweep 5 stars.';
      }
    } else if (qualityTier === 'mid') {
      if (bakingStatus === 'Underbaked' || bakingStatus === 'Overbaked') {
        chefComment = `Good effort! Keep an eye on the oven dial (${order.targetTemp}°C) — if you pull it early, tap "Bake More" to pop it right back in.`;
      } else if (!frostingColorMatch) {
        chefComment = `Careful on the flavor! Look for the ★ star on ${frostingName} in the frosting tray before coating the cake.`;
      } else if (weakest.key === 'frosting') {
        chefComment =
          'Decent sponge! Tap Base Coat or spin the turntable while piping so the whole top looks lush and even.';
      } else if (weakest.key === 'toppings') {
        chefComment = order.exactToppings
          ? 'Close! Exact Toppings mode is active — place the exact number requested and skip extra garnishes.'
          : 'Tasty start! Open the Order Slip on top-left to check off every topping count before serving.';
      } else {
        chefComment =
          'Nice try! Spend two extra seconds whisking in wide circles until the batter reaches 95%+ silky smoothness.';
      }
    } else {
      // Bad bake — direct, helpful Chef rescue coaching!
      if (bakingStatus === 'Burnt') {
        chefComment = `Ouch, scorched! Set the oven to ${order.targetTemp}°C, watch the gauge closely, and hit Pull Out the moment it hits green Perfect.`;
      } else if (bakingStatus === 'Raw' || bakingStatus === 'Underbaked') {
        chefComment =
          'Way too raw inside! Close the oven door, turn on the heat, and if you accidentally pull it out early just press "Bake More"!';
      } else if (!frostingColorMatch || frostingPct < 40) {
        chefComment = `Let's fix that finish! Pick the ★ ${frostingName} frosting, tap Coat for a smooth base, then add the requested toppings.`;
      } else if (weakest.key === 'toppings') {
        chefComment =
          'Double-check the Order Slip! Matching the right topping types and exact counts boosts your score huge.';
      } else {
        chefComment =
          'Chin up, chef! Whisk until smooth, bake to the green Perfect mark, coat in the starred frosting, and you will crush the retry.';
      }
    }

    return {
      mixingPct,
      bakingPct,
      bakingStatus,
      frostingPct,
      frostingColorMatch,
      toppingsPct,
      wrongToppingsPenalty,
      totalPct,
      stars,
      passedLevel: stars >= 3,
      isNewHighScore: false,
      coinsEarned,
      speedBonusCoins,
      festivalBonusCoins,
      expressBonusCoins,
      beatRushTimer,
      xpEarned,
      leveledUp: false,
      unlockedNextStage: null,
      unlockedVenue: null,
      unlockedRecipeName: null,
      qualityTier,
      customerReaction,
      chefComment,
      betterLuckMessage,
      inscriptionRequested,
      inscriptionMatched,
      inscriptionBonusCoins,
      photoMatchBonusCoins,
      dietaryRequested,
      dietaryMatched: dietaryEval.matched,
      dietaryBonusCoins,
      dietarySummaryLabel: dietaryEval.summaryLabel,
      dietaryFeedback: dietaryEval.gentleFeedback,
      safeCocoaUsed: dietaryEval.usedSafeCocoa,
      vipBonusStar: vipBonusEarned,
      vipDoubleCoins: vipBonusEarned,
      comboMultiplier: 1,
      feverActive: false,
      goldenCrustBonus: this.goldenCrustEarned,
      goldenCrustCoins,
      ovenFeedbackLabel:
        this.ovenPullFeedback === 'golden_crust'
          ? 'Golden Crust!'
          : this.ovenPullFeedback === 'slightly_raw'
          ? 'Slightly Raw'
          : this.ovenPullFeedback === 'slightly_burnt'
          ? 'Slightly Charred'
          : undefined,
      grabBonusCoins,
      rushHourBonusCoins,
      oopsRecoveryCoins,
      secretRecipeDiscovered: matchedSecret
        ? {
            id: matchedSecret.id,
            title: matchedSecret.title,
            bonusCoins: matchedSecret.bonusCoins,
            isFirstDiscovery: !(this.save.discoveredSecretRecipes ?? []).includes(matchedSecret.id),
          }
        : null,
    };
  }

  private getHintText(): string {
    if (this.customHint) return this.customHint;
    const recipe = this.getCurrentRecipe();
    const noun = getPastryShortNoun(recipe).toLowerCase();
    switch (this.phase) {
      case 'PREP_MIX': {
        const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
        if (!allAdded) {
          return 'Drag each glowing ingredient over the ceramic bowl to add it.';
        }
        if (this.smoothness < 100) {
          return 'Grab the Electric Mixer and swirl inside the bowl until silky smooth!';
        }
        return `Batter is silky smooth! Tap Pour Into ${recipe.moldLabel} to continue.`;
      }
      case 'POUR':
        return this.pourProgress >= 95
          ? `${recipe.moldLabel} is filled nicely! Ready for the oven.`
          : `Drag the mixing bowl over the ${recipe.moldLabel.toLowerCase()} and hold to fill.`;
      case 'BAKE':
        if (this.bakeFinished) {
          return `Baked (${this.getBakeStatus()})! Move to Decorate ${getPastryShortNoun(recipe)}, or tap Bake More.`;
        }
        if (!this.panInOven) {
          return `Drag the ${recipe.moldLabel.toLowerCase()} onto the oven wire rack.`;
        }
        if (!this.ovenDoorClosed) {
          return 'Close the oven door first — the oven will not start until the door is closed!';
        }
        if (this.ovenTemp === 0) {
          const target = this.order?.targetTemp ?? recipe.targetTemp;
          return `Door closed! Set the temperature dial to ${target}°C to start baking!`;
        }
        return `Watch the ${noun} bake and pull out the moment it enters the green PERFECT zone!`;
      case 'DECORATE':
        return this.order?.requestedInscription
          ? `Frost the ${noun}, add toppings, and use Write to pipe "${this.order.requestedInscription}"!`
          : `Pipe icing onto the ${noun} and garnish with the requested toppings!`;
      default:
        return '';
    }
  }

  private emitSnapshot(immediate: boolean): void {
    if (!immediate) {
      this.lastEmitTime = this.time;
    }
    this.forceEmit = false;
    const recipe = this.getCurrentRecipe();
    const allIngredientsAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
    const { coveragePct } = this.computeFrostingCoverage();

    const comboMultiplier = this.comboStreak >= 5 ? 3 : this.comboStreak >= 3 ? 2 : 1;

    this.onSnapshot({
      phase: this.phase,
      activeHubZone: this.activeHubZone,
      gameMode: this.gameMode,
      isPaused: this.isPaused,
      order: this.order,
      selectedRecipeId: this.selectedRecipeId,
      selectedStageLevel: this.selectedStageLevel,
      rushTimeLeftSec: this.rushTimeLeftSec !== null ? Math.ceil(this.rushTimeLeftSec) : null,
      rushTimerTotalSec: this.order?.rushTimerSec ?? null,
      comboStreak: this.comboStreak,
      comboMultiplier,
      feverActive: this.comboStreak >= 5,
      endlessHearts: this.endlessHearts,
      endlessScore: this.endlessScore,
      endlessOrdersServed: this.endlessOrdersServed,
      themeId: this.save.themeId,
      venueId: this.save.venueId,
      festivalId: this.save.festivalId,
      wallpaperId: this.save.wallpaperId,
      moodTime: this.save.moodTime ?? 'sunny_morning',
      counterStyleId: this.save.counterStyleId ?? 'warm_oak',
      lightingAccentId: this.save.lightingAccentId ?? 'none',
      waitingCustomersCount: this.waitingCustomers.length,
      urgentWaitingCount: this.waitingCustomers.filter((w) => w.waitSec >= 42).length,
      vipWaitingCount: this.waitingCustomers.filter((w) => Boolean(w.isVip)).length,
      nextCustomerIsVip: Boolean(this.waitingCustomers[0]?.isVip),
      nextCustomerUrgent: Boolean(this.waitingCustomers[0] && this.waitingCustomers[0].waitSec >= 42),
      nextCustomerName: this.waitingCustomers[0]?.customer.name ?? null,
      activeDialogue: this.activeDialogue,
      incomingCall: this.incomingCall ? { ...this.incomingCall } : null,
      snoozedCall: this.snoozedCall
        ? {
            id: this.snoozedCall.id,
            customerName: this.snoozedCall.customer.name,
            recipeId: this.snoozedCall.recipeId,
            secondsLeft: Math.max(0, Math.ceil(this.phoneSnoozeTimer)),
            rewardCoins: this.snoozedCall.rewardCoins,
            bonusCoins: this.snoozedCall.bonusCoins,
          }
        : null,
      phoneCallCooldownSec: Math.max(0, Math.ceil(this.phoneCallCooldownSec)),
      callGraceBufferSec: Math.max(0, Math.ceil(this.callGraceBufferSec)),
      loungePatienceRate: this.getLoungePatienceRate(),
      grabMiniGamePending: this.grabMiniGamePending,
      shiftEvent: this.shiftEvent,
      activeOops: this.activeOops,
      ingredientsAdded: [...this.ingredientsAdded],
      allIngredientsAdded,
      whiskActive: this.isWhiskPowering(),
      smoothness: Math.round(this.smoothness),
      prepGlutenFree: this.prepGlutenFree,
      prepDairyFree: this.prepDairyFree,
      cleanPanVerified: this.cleanPanVerified,
      prepSafeFlour: this.prepSafeFlour,
      prepDairyFreeBase: this.prepDairyFreeBase,
      prepChocolateOption: this.prepChocolateOption,
      pourProgress: Math.round(this.pourProgress),
      panInOven: this.panInOven,
      ovenDoorClosed: this.ovenDoorClosed,
      ovenTemp: this.ovenTemp,
      bakeProgress: this.bakeProgress,
      bakingActive: this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished,
      bakeFinished: this.bakeFinished,
      bakeStatus: this.getBakeStatus(),
      bakeTimerSec: this.bakeTimerSec,
      ovenMeterPos: this.ovenMeterPos,
      ovenMeterSweetMin: 0.5 - this.getOvenSweetHalfWidth(),
      ovenMeterSweetMax: 0.5 + this.getOvenSweetHalfWidth(),
      goldenCrustEarned: this.goldenCrustEarned,
      ovenPullFeedback: this.ovenPullFeedback,
      activeTool: this.activeTool,
      selectedFrosting: this.selectedFrosting,
      selectedTopping: this.selectedTopping,
      pipeBrushSize: this.pipeBrushSize,
      turntableSpinning: this.turntableSpinning,
      turntableSpeed: this.turntableSpeed,
      frostingCoverage: coveragePct,
      placedToppingsCount: this.getPlacedToppingsCounts(),
      inscription: this.inscription ? { ...this.inscription } : null,
      selectedInkId: this.selectedInkId,
      canUndoDecor: this.decorUndoStack.length > 0,
      canUndoTopping: this.placedToppings.length > 0,
      petOrders: this.getActivePetOrders().map((p) => ({ ...p })),
      chefStation:
        this.kitchenActors.find((a) => a.id === 'head_chef')?.station ?? 'bakery',
      chefMovingToPets: Boolean(
        this.kitchenActors.find((a) => a.id === 'head_chef')?.station === 'pet_counter'
      ),
      staffTipNotice: this.staffTipNotice,
      activeStaffCount: this.getActiveStaffRoles().length,
      staffAssistCooldownSec: Math.ceil(this.staffAssistCooldownSec),
      score: this.score,
      hintText: this.getHintText(),
    });
  }

  // ===========================================================================
  // PARTICLE SPAWNERS
  // ===========================================================================
  private spawnDustCloud(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 65,
        y: y + (Math.random() - 0.5) * 28,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 55,
        size: 6 + Math.random() * 9,
        color,
        alpha: 0.78,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
        gravity: 35,
        shape: 'smoke',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnSplash(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 120;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y,
        vx: Math.cos(a) * spd,
        vy: -90 - Math.random() * 95,
        size: 4 + Math.random() * 4,
        color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.48,
        gravity: 420,
        shape: 'circle',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private tryAcquirePropTap(): number {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // 120ms tap cooldown prevents rapid-tap spam & mobile frame drops
    if (now - this.lastPropTapAt < 120) return 0;
    if (now - this.lastPropTapAt < 1450) {
      this.propTapCombo = Math.min(8, this.propTapCombo + 1);
    } else {
      this.propTapCombo = 1;
    }
    this.lastPropTapAt = now;
    return this.propTapCombo;
  }

  private spawnSceneBubble(
    x: number,
    y: number,
    text: string,
    tone: SceneBubble['tone'],
    maxLife = 2.4
  ): void {
    // Replace any nearby existing bubble to avoid cluttered overlapping labels
    for (let i = this.sceneBubbles.length - 1; i >= 0; i--) {
      if (Math.hypot(this.sceneBubbles[i].x - x, this.sceneBubbles[i].y - y) < 75) {
        this.sceneBubbles.splice(i, 1);
      }
    }
    if (this.sceneBubbles.length >= 3) {
      this.sceneBubbles.shift();
    }
    this.sceneBubbles.push({
      id: this.bubbleIdCounter++,
      x,
      y,
      text,
      tone,
      life: 0,
      maxLife,
    });
  }

  private spawnSparkleBurst(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 60 + Math.random() * 130;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 6 + Math.random() * 6,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.25,
        gravity: 85,
        shape: 'sparkle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6,
      });
    }
  }

  private spawnSmoke(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y,
        vx: (Math.random() - 0.5) * 32,
        vy: -55 - Math.random() * 45,
        size: 10 + Math.random() * 10,
        color: 'rgba(65, 58, 55, 0.72)',
        alpha: 0.72,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.4,
        gravity: -18,
        shape: 'smoke',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnServeCelebration(): void {
    const colors = ['#F43F5E', '#F59E0B', '#10B981', '#F472B6', '#FCD34D'];
    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: 325 + (Math.random() - 0.5) * 260,
        y: 260 + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * 240,
        vy: -130 - Math.random() * 170,
        size: i % 4 === 0 ? 11 : 8,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.6,
        gravity: 210,
        shape: i % 4 === 0 ? 'heart' : 'confetti',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }
}
